-- Run after migration_hardening.sql. Stores messages from the public contact form.
create table if not exists contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  topic text not null default 'General',
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);
alter table contact_messages enable row level security;
create policy contact_insert on contact_messages for insert to anon, authenticated with check (true);
-- No select policy: messages are read only from the Supabase dashboard or with the service role.
