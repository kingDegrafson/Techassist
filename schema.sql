-- TechAssist multi-tenant schema for Supabase (PostgreSQL).
-- Run in the Supabase SQL editor. Every row belongs to an organisation,
-- and Row Level Security (RLS) enforces isolation between customers.

create type user_role      as enum ('employee', 'it', 'admin');
create type ticket_status  as enum ('open', 'in_progress', 'resolved', 'closed');
create type ticket_priority as enum ('low', 'medium', 'high');
create type plan_tier      as enum ('free', 'business', 'enterprise');

create table organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  plan       plan_tier not null default 'free',
  created_at timestamptz not null default now()
);

create table profiles (
  user_id    uuid primary key references auth.users on delete cascade,
  org_id     uuid not null references organizations on delete cascade,
  full_name  text not null default '',
  role       user_role not null default 'employee',
  department text,
  created_at timestamptz not null default now()
);

create table tickets (
  id           bigint generated always as identity primary key,
  org_id       uuid not null references organizations on delete cascade,
  requester_id uuid not null references profiles (user_id),
  assignee_id  uuid references profiles (user_id),
  title        text not null check (char_length(title) >= 5),
  description  text not null check (char_length(description) >= 15),
  category     text not null,
  priority     ticket_priority not null default 'medium',
  status       ticket_status not null default 'open',
  sla_due_at   timestamptz,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now()
);

create table ticket_comments (
  id         bigint generated always as identity primary key,
  ticket_id  bigint not null references tickets on delete cascade,
  author_id  uuid not null references profiles (user_id),
  body       text not null,
  created_at timestamptz not null default now()
);

create table attachments (
  id           bigint generated always as identity primary key,
  ticket_id    bigint not null references tickets on delete cascade,
  storage_path text not null,   -- path in a private Supabase Storage bucket
  file_name    text not null,
  created_at   timestamptz not null default now()
);

create table devices (
  id             bigint generated always as identity primary key,
  org_id         uuid not null references organizations on delete cascade,
  name           text not null,
  owner_id       uuid references profiles (user_id),
  warranty_ends  date,
  antivirus_ends date,
  next_service   date
);

create table notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references profiles (user_id) on delete cascade,
  message    text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

create table announcements (
  id         bigint generated always as identity primary key,
  org_id     uuid not null references organizations on delete cascade,
  author_id  uuid not null references profiles (user_id),
  body       text not null,
  created_at timestamptz not null default now()
);

create table audit_log (
  id         bigint generated always as identity primary key,
  org_id     uuid not null references organizations on delete cascade,
  actor_id   uuid references profiles (user_id),
  action     text not null,
  detail     jsonb,
  created_at timestamptz not null default now()
);

create index on tickets (org_id, status);
create index on tickets (requester_id);
create index on tickets (assignee_id);
create index on notifications (user_id, read);

-- Helper functions (security definer avoids recursive RLS lookups).
create function current_org() returns uuid
  language sql stable security definer set search_path = public
  as $$ select org_id from profiles where user_id = auth.uid() $$;

create function current_role_name() returns user_role
  language sql stable security definer set search_path = public
  as $$ select role from profiles where user_id = auth.uid() $$;

create function is_staff() returns boolean
  language sql stable security definer set search_path = public
  as $$ select coalesce(current_role_name() in ('it', 'admin'), false) $$;

-- First sign-up with an org_name creates the organisation and makes that user its admin.
-- (Inviting teammates into an existing org is the next feature to build.)
create function handle_new_user() returns trigger
  language plpgsql security definer set search_path = public as $$
declare new_org uuid;
begin
  insert into organizations (name)
    values (coalesce(new.raw_user_meta_data->>'org_name', 'My organisation'))
    returning id into new_org;
  insert into profiles (user_id, org_id, full_name, role)
    values (new.id, new_org, coalesce(new.raw_user_meta_data->>'full_name', ''), 'admin');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function handle_new_user();

-- SLA deadline by priority, and resolved timestamp.
create function ticket_defaults() returns trigger
  language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.sla_due_at := now() + case new.priority
      when 'high' then interval '4 hours'
      when 'medium' then interval '24 hours'
      else interval '72 hours' end;
  end if;
  if new.status = 'resolved' and old.status is distinct from 'resolved' then
    new.resolved_at := now();
  end if;
  return new;
end $$;

create trigger tickets_defaults
  before insert or update on tickets for each row execute function ticket_defaults();

-- Row Level Security
alter table organizations    enable row level security;
alter table profiles         enable row level security;
alter table tickets          enable row level security;
alter table ticket_comments  enable row level security;
alter table attachments      enable row level security;
alter table devices          enable row level security;
alter table notifications    enable row level security;
alter table announcements    enable row level security;
alter table audit_log        enable row level security;

create policy org_read on organizations for select using (id = current_org());

create policy profiles_read on profiles for select using (org_id = current_org());
create policy profiles_self_update on profiles for update
  using (user_id = auth.uid())
  with check (org_id = current_org() and role = current_role_name());   -- cannot self-promote
create policy profiles_admin_update on profiles for update
  using (org_id = current_org() and current_role_name() = 'admin')
  with check (org_id = current_org());

-- Employees see only their own tickets; IT and admins see the whole organisation.
create policy tickets_read on tickets for select
  using (org_id = current_org() and (requester_id = auth.uid() or is_staff()));
create policy tickets_insert on tickets for insert
  with check (org_id = current_org() and requester_id = auth.uid());
create policy tickets_update on tickets for update
  using (org_id = current_org() and is_staff())
  with check (org_id = current_org());

-- Comments and attachments inherit access from the ticket (its own RLS applies).
create policy comments_read on ticket_comments for select
  using (exists (select 1 from tickets t where t.id = ticket_id));
create policy comments_insert on ticket_comments for insert
  with check (author_id = auth.uid() and exists (select 1 from tickets t where t.id = ticket_id));
create policy attachments_read on attachments for select
  using (exists (select 1 from tickets t where t.id = ticket_id));
create policy attachments_insert on attachments for insert
  with check (exists (select 1 from tickets t where t.id = ticket_id));

create policy devices_all on devices for all
  using (org_id = current_org() and is_staff())
  with check (org_id = current_org());

create policy notes_own on notifications for select using (user_id = auth.uid());
create policy notes_mark_read on notifications for update using (user_id = auth.uid());

create policy ann_read on announcements for select using (org_id = current_org());
create policy ann_write on announcements for insert
  with check (org_id = current_org() and current_role_name() = 'admin' and author_id = auth.uid());

create policy audit_read on audit_log for select
  using (org_id = current_org() and current_role_name() = 'admin');
