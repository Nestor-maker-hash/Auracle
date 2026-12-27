create table if not exists public.relationship_discovery_profiles (
  person_id uuid primary key references public.people(id) on delete cascade,
  discovery_enabled boolean not null default false,
  display_name text not null default '',
  about_me text not null default '',
  gender_identity text not null default '',
  relationship_intent text not null default '',
  height_cm integer,
  height_description text not null default '',
  appearance_description text not null default '',
  location_label text not null default '',
  seeking_gender_identities text[] not null default '{}',
  preferred_height_min_cm integer,
  preferred_height_max_cm integer,
  preferred_appearance_description text not null default '',
  preferred_location_label text not null default '',
  consent_version text,
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint relationship_height_range_check check (height_cm is null or height_cm between 100 and 250),
  constraint relationship_preferred_height_min_check check (preferred_height_min_cm is null or preferred_height_min_cm between 100 and 250),
  constraint relationship_preferred_height_max_check check (preferred_height_max_cm is null or preferred_height_max_cm between 100 and 250),
  constraint relationship_preferred_height_order_check check (preferred_height_min_cm is null or preferred_height_max_cm is null or preferred_height_min_cm <= preferred_height_max_cm),
  constraint relationship_intent_length_check check (char_length(relationship_intent) <= 120),
  constraint relationship_height_description_length_check check (char_length(height_description) <= 100),
  constraint relationship_appearance_length_check check (char_length(appearance_description) <= 500),
  constraint relationship_about_length_check check (char_length(about_me) <= 1200),
  constraint relationship_display_name_length_check check (char_length(display_name) <= 100),
  constraint relationship_location_length_check check (char_length(location_label) <= 120),
  constraint relationship_preferred_appearance_length_check check (char_length(preferred_appearance_description) <= 300),
  constraint relationship_preferred_location_length_check check (char_length(preferred_location_label) <= 120),
  constraint relationship_consent_state_check check (
    discovery_enabled = false or (consent_version is not null and consented_at is not null and char_length(trim(display_name)) > 0)
  )
);
create index if not exists relationship_discovery_enabled_idx on public.relationship_discovery_profiles (discovery_enabled, person_id) where discovery_enabled = true;
alter table public.relationship_discovery_profiles enable row level security;
drop policy if exists "members read own relationship discovery profile" on public.relationship_discovery_profiles;
create policy "members read own relationship discovery profile" on public.relationship_discovery_profiles for select to authenticated
using (exists (select 1 from public.person_accounts pa where pa.person_id = relationship_discovery_profiles.person_id and pa.auth_user_id = (select auth.uid())));
drop policy if exists "members insert own relationship discovery profile" on public.relationship_discovery_profiles;
create policy "members insert own relationship discovery profile" on public.relationship_discovery_profiles for insert to authenticated
with check (exists (select 1 from public.person_accounts pa where pa.person_id = relationship_discovery_profiles.person_id and pa.auth_user_id = (select auth.uid())));
drop policy if exists "members update own relationship discovery profile" on public.relationship_discovery_profiles;
create policy "members update own relationship discovery profile" on public.relationship_discovery_profiles for update to authenticated
using (exists (select 1 from public.person_accounts pa where pa.person_id = relationship_discovery_profiles.person_id and pa.auth_user_id = (select auth.uid())))
with check (exists (select 1 from public.person_accounts pa where pa.person_id = relationship_discovery_profiles.person_id and pa.auth_user_id = (select auth.uid())));
revoke all on table public.relationship_discovery_profiles from anon, authenticated;
grant select, insert, update on table public.relationship_discovery_profiles to authenticated;
