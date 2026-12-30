alter table public.person_public_profiles
  add column if not exists avatar_url text not null default '',
  add column if not exists cover_image_url text not null default '',
  add column if not exists cover_palette text not null default 'emerald-glass'
    check (cover_palette in ('emerald-glass','forest-glass','midnight-glass','rose-glass','sand-glass'));
