-- TechAssist v2. Run AFTER schema.sql in the Supabase SQL editor.
create extension if not exists pg_cron;
create extension if not exists pg_net;

alter table profiles add column email text;
alter table organizations
  add column stripe_customer_id text, add column stripe_subscription_id text, add column webhook_url text,
  add column intake_token text not null default replace(gen_random_uuid()::text, '-', '');
alter table tickets add column channel text not null default 'web', add column escalated boolean not null default false;
alter table devices add column os text, add column disk_free_gb numeric, add column antivirus_ok boolean,
  add column last_seen timestamptz, add unique (org_id, name);

-- Keep secrets and billing columns away from the browser; plan changes only via the Stripe webhook.
revoke select, update on organizations from authenticated, anon;
grant select (id, name, plan, created_at, webhook_url) on organizations to authenticated;
grant update (name, webhook_url) on organizations to authenticated;
create policy org_admin_update on organizations for update
  using (id = current_org() and current_role_name() = 'admin') with check (id = current_org());
create function get_intake_token() returns text language sql stable security definer set search_path = public
  as $$ select intake_token from organizations where id = current_org() and current_role_name() = 'admin' $$;

-- Team invites: a new sign-up with an invited email joins that organisation instead of creating one.
create table invites (
  id bigint generated always as identity primary key,
  org_id uuid not null references organizations on delete cascade,
  email text not null, role user_role not null default 'employee',
  accepted boolean not null default false, created_at timestamptz not null default now());
alter table invites enable row level security;
create policy invites_admin on invites for all
  using (org_id = current_org() and current_role_name() = 'admin') with check (org_id = current_org());

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare inv invites; new_org uuid;
begin
  select * into inv from invites where lower(email) = lower(new.email) and not accepted order by id desc limit 1;
  if found then
    insert into profiles (user_id, org_id, full_name, role, email)
      values (new.id, inv.org_id, coalesce(new.raw_user_meta_data->>'full_name', ''), inv.role, new.email);
    update invites set accepted = true where id = inv.id;
  else
    insert into organizations (name) values (coalesce(nullif(new.raw_user_meta_data->>'org_name', ''), 'My organisation'))
      returning id into new_org;
    insert into profiles (user_id, org_id, full_name, role, email)
      values (new.id, new_org, coalesce(new.raw_user_meta_data->>'full_name', ''), 'admin', new.email);
  end if;
  return new;
end $$;

-- Automation: routing rules assign tickets by category.
create table routing_rules (
  id bigint generated always as identity primary key,
  org_id uuid not null references organizations on delete cascade,
  category text not null, assignee_id uuid not null references profiles (user_id));
alter table routing_rules enable row level security;
create policy routing_admin on routing_rules for all
  using (org_id = current_org() and current_role_name() = 'admin') with check (org_id = current_org());
create function route_ticket() returns trigger language plpgsql as $$
begin
  if new.assignee_id is null then
    select assignee_id into new.assignee_id from routing_rules
      where org_id = new.org_id and lower(category) = lower(new.category) limit 1;
  end if;
  return new;
end $$;
create trigger tickets_route before insert on tickets for each row execute function route_ticket();

-- Notifications on new tickets, status changes and assignments.
create function notify_ticket_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into notifications (user_id, message)
      select user_id, 'New ticket #' || new.id || ': ' || new.title from profiles
      where org_id = new.org_id and role in ('it', 'admin') and user_id <> new.requester_id;
  else
    if new.status is distinct from old.status then
      insert into notifications (user_id, message)
        values (new.requester_id, 'Ticket #' || new.id || ' is now ' || replace(new.status::text, '_', ' '));
    end if;
    if new.assignee_id is distinct from old.assignee_id and new.assignee_id is not null then
      insert into notifications (user_id, message) values (new.assignee_id, 'Ticket #' || new.id || ' was assigned to you');
    end if;
  end if;
  return new;
end $$;
create trigger tickets_notify after insert or update on tickets for each row execute function notify_ticket_change();

-- SLA engine: escalate overdue tickets every 10 minutes; maintenance reminders daily.
create function escalate_overdue() returns void language plpgsql security definer set search_path = public as $$
begin
  with e as (
    update tickets set escalated = true, priority = 'high'
    where status in ('open', 'in_progress') and not escalated and sla_due_at < now()
    returning id, org_id, title)
  insert into notifications (user_id, message)
    select p.user_id, 'SLA breached: ticket #' || e.id || ' ' || e.title
    from e join profiles p on p.org_id = e.org_id and p.role = 'admin';
end $$;
create function maintenance_reminders() returns void language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, message)
    select owner_id, 'Antivirus expires within 14 days on ' || name from devices
    where owner_id is not null and antivirus_ends between current_date and current_date + 14;
  insert into notifications (user_id, message)
    select owner_id, 'Warranty ends within 30 days on ' || name from devices
    where owner_id is not null and warranty_ends between current_date and current_date + 30;
end $$;
select cron.schedule('sla-escalation', '*/10 * * * *', 'select escalate_overdue()');
select cron.schedule('maintenance-reminders', '0 7 * * *', 'select maintenance_reminders()');

-- Outbound webhook when a ticket is created.
create function ticket_webhook() returns trigger language plpgsql security definer set search_path = public as $$
declare u text;
begin
  select webhook_url into u from organizations where id = new.org_id;
  if u is not null and u <> '' then
    perform net.http_post(url := u, body := jsonb_build_object('event', 'ticket.created', 'id', new.id,
      'title', new.title, 'priority', new.priority, 'category', new.category));
  end if;
  return new;
end $$;
create trigger tickets_webhook after insert on tickets for each row execute function ticket_webhook();

-- Analytics (runs with the caller's permissions, so RLS still applies).
create view org_stats with (security_invoker = true) as
  select org_id,
    count(*) filter (where status = 'open') as open_count,
    round(avg(extract(epoch from resolved_at - created_at) / 3600)::numeric, 1) as avg_res_hours,
    count(*) filter (where (resolved_at is not null and resolved_at > sla_due_at)
                        or (resolved_at is null and now() > sla_due_at)) as sla_breaches
  from tickets group by org_id;

-- Marketplace data model (UI not built yet).
create table marketplace_listings (
  id bigint generated always as identity primary key,
  technician_id uuid references profiles (user_id), skill text not null,
  hourly_rate numeric not null, commission_pct numeric not null default 15, active boolean not null default true);
alter table marketplace_listings enable row level security;
create policy mk_read on marketplace_listings for select to authenticated using (active);
create policy mk_own on marketplace_listings for all using (technician_id = auth.uid()) with check (technician_id = auth.uid());

-- Private attachment storage, scoped to the organisation's folder.
insert into storage.buckets (id, name, public) values ('attachments', 'attachments', false) on conflict do nothing;
create policy att_rw on storage.objects for all to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = current_org()::text)
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = current_org()::text);

-- Live updates.
alter publication supabase_realtime add table tickets, notifications, announcements, profiles;
