-- Owner-controlled public member profiles.
-- Only explicitly published profile fields are served publicly. Matching use is a separate opt-in.

create table public.person_public_profiles (
  person_id uuid primary key references public.people(id) on delete cascade,
  slug text not null unique check (
    char_length(slug) between 3 and 48
    and slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  ),
  display_name text not null default '' check (char_length(display_name) <= 100),
  headline text not null default '' check (char_length(headline) <= 160),
  bio text not null default '' check (char_length(bio) <= 3000),
  location_label text not null default '' check (char_length(location_label) <= 120),
  experience_summary text not null default '' check (char_length(experience_summary) <= 2000),
  skills text[] not null default '{}' check (cardinality(skills) <= 40),
  interests text[] not null default '{}' check (cardinality(interests) <= 30),
  languages text[] not null default '{}' check (cardinality(languages) <= 20),
  services text[] not null default '{}' check (cardinality(services) <= 30),
  products text[] not null default '{}' check (cardinality(products) <= 30),
  work_preferences text[] not null default '{}' check (cardinality(work_preferences) <= 20),
  portfolio_url text not null default '' check (char_length(portfolio_url) <= 500),
  website_url text not null default '' check (char_length(website_url) <= 500),
  is_published boolean not null default false,
  allow_matching boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint person_public_profile_publish_check check (
    not is_published or char_length(trim(display_name)) > 0
  )
);

create index person_public_profiles_matching_idx
  on public.person_public_profiles (allow_matching, is_published)
  where is_published = true and allow_matching = true;

create trigger person_public_profiles_touch_updated_at
  before update on public.person_public_profiles
  for each row execute function private.touch_person_intelligence_updated_at();

alter table public.person_public_profiles enable row level security;
revoke all on table public.person_public_profiles from public, anon, authenticated;
grant all on table public.person_public_profiles to service_role;
