alter table public.person_public_profiles
  add column if not exists allow_message_requests boolean not null default true;
