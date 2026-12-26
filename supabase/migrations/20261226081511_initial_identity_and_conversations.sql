-- AURACLE initial person identity and private assistant conversations.
-- Applied to project vqtrfnkmblgdstchxnpz as migration 20261226081511.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.people (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.person_accounts (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  person_id uuid not null unique references public.people(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) between 1 and 160),
  purpose text not null default 'assistant' check (purpose = 'assistant'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create index conversations_person_updated_idx
  on public.conversations (person_id, updated_at desc);

create table public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);

create index conversation_messages_order_idx
  on public.conversation_messages (conversation_id, created_at, id);

create or replace function private.create_person_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_person_id uuid;
begin
  insert into public.people default values returning id into new_person_id;
  insert into public.person_accounts (auth_user_id, person_id)
  values (new.id, new_person_id);
  return new;
end;
$$;

revoke all on function private.create_person_for_auth_user() from public, anon, authenticated;

create or replace function private.touch_conversation_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.touch_conversation_updated_at() from public, anon, authenticated;

create trigger on_auth_user_created_create_person
  after insert on auth.users
  for each row execute function private.create_person_for_auth_user();

create trigger conversations_touch_updated_at
  before update on public.conversations
  for each row execute function private.touch_conversation_updated_at();

alter table public.people enable row level security;
alter table public.person_accounts enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_messages enable row level security;

revoke all on table public.people from public, anon, authenticated;
revoke all on table public.person_accounts from public, anon, authenticated;
revoke all on table public.conversations from public, anon, authenticated;
revoke all on table public.conversation_messages from public, anon, authenticated;

grant select on public.people to authenticated;
grant select on public.person_accounts to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert on public.conversation_messages to authenticated;

create policy "people are visible only to their linked account"
on public.people for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = people.id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "account can read its own identity mapping"
on public.person_accounts for select to authenticated
using (auth_user_id = (select auth.uid()));

create policy "person reads own conversations"
on public.conversations for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = conversations.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person creates own conversations"
on public.conversations for insert to authenticated
with check (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = conversations.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person updates own conversations"
on public.conversations for update to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = conversations.person_id
      and pa.auth_user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = conversations.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person deletes own conversations"
on public.conversations for delete to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = conversations.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person reads own conversation messages"
on public.conversation_messages for select to authenticated
using (
  exists (
    select 1
    from public.conversations c
    join public.person_accounts pa on pa.person_id = c.person_id
    where c.id = conversation_messages.conversation_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person inserts only user messages into own conversations"
on public.conversation_messages for insert to authenticated
with check (
  role = 'user'
  and exists (
    select 1
    from public.conversations c
    join public.person_accounts pa on pa.person_id = c.person_id
    where c.id = conversation_messages.conversation_id
      and pa.auth_user_id = (select auth.uid())
  )
);
