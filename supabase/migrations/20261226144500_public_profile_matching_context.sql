-- Add explicit availability and experience fields for profile-based matching.
alter table public.person_public_profiles
  add column experience_level text not null default '' check (char_length(experience_level) <= 120),
  add column availability text not null default '' check (char_length(availability) <= 200);
