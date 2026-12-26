alter table public.person_public_profiles
  add column if not exists profile_field_evidence jsonb not null default '[]'::jsonb;

comment on column public.person_public_profiles.profile_field_evidence is
  'Private provenance for AI-proposed profile fields; never exposed on public profile routes.';
