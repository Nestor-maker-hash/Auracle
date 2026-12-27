alter table public.person_public_profiles
  add column if not exists private_draft jsonb;
