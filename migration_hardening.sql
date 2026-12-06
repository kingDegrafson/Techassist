-- Tech Assist hardening patch. Run after schema.sql and schema_v2.sql.
-- Safe to re-run for the function/policy changes below.

-- The original trigger referenced OLD.status during INSERT. OLD is undefined on INSERT.
create or replace function ticket_defaults() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.sla_due_at := coalesce(new.sla_due_at, now() + case new.priority
      when 'high' then interval '4 hours'
      when 'medium' then interval '24 hours'
      else interval '72 hours' end);
    if new.status = 'resolved' then new.resolved_at := coalesce(new.resolved_at, now()); end if;
  elsif tg_op = 'UPDATE' then
    if new.status = 'resolved' and old.status is distinct from 'resolved' then
      new.resolved_at := now();
    elsif new.status <> 'resolved' then
      new.resolved_at := null;
    end if;
  end if;
  return new;
end;
$$;

-- Routing must be able to read the organisation's rules while a requester inserts a ticket.
create or replace function route_ticket() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.assignee_id is null then
    select rr.assignee_id into new.assignee_id
    from routing_rules rr
    where rr.org_id = new.org_id and lower(rr.category) = lower(new.category)
    order by rr.id
    limit 1;
  end if;
  return new;
end;
$$;

-- A regular member must not be able to promote themselves by updating their profile.
drop policy if exists profiles_self_update on profiles;
drop policy if exists profiles_self_update_safe on profiles;

-- Explicitly limit profile changes through the API. Admins can change roles of other members only.
revoke update on profiles from authenticated;
grant update (role) on profiles to authenticated;

-- Ensure ticket comments and attachment metadata can only be accessed via a ticket
-- visible to the signed-in user. The ticket table's RLS remains the source of truth.
drop policy if exists comments_read on ticket_comments;
create policy comments_read on ticket_comments for select to authenticated
  using (exists (select 1 from tickets t where t.id = ticket_id));
drop policy if exists comments_insert on ticket_comments;
create policy comments_insert on ticket_comments for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from tickets t where t.id = ticket_id));
drop policy if exists attachments_read on attachments;
create policy attachments_read on attachments for select to authenticated
  using (exists (select 1 from tickets t where t.id = ticket_id));
drop policy if exists attachments_insert on attachments;
create policy attachments_insert on attachments for insert to authenticated
  with check (exists (select 1 from tickets t where t.id = ticket_id));

-- Invite rows are organisation-admin managed only; role is constrained by the enum.
drop policy if exists invites_admin on invites;
create policy invites_admin on invites for all to authenticated
  using (org_id = current_org() and current_role_name() = 'admin')
  with check (org_id = current_org() and current_role_name() = 'admin');

-- Keep role changes admin-only, including attempts to update another user's profile.
drop policy if exists profiles_admin_update on profiles;
create policy profiles_admin_update on profiles for update to authenticated
  using (org_id = current_org() and current_role_name() = 'admin' and user_id <> auth.uid())
  with check (org_id = current_org() and current_role_name() = 'admin' and user_id <> auth.uid());

-- Do not expose raw storage objects publicly. Downloads should use authenticated signed URLs.
update storage.buckets set public = false where id = 'attachments';
