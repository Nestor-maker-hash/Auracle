-- Flexible presence sections and vendor-only product showcases.
alter table public.person_public_profiles
  add column if not exists vendor_enabled boolean not null default false;

create table if not exists public.person_presence_sections (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  section_type text not null default 'text' check (section_type in ('text','list','links','projects')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 5000),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists person_presence_sections_owner_order_idx
  on public.person_presence_sections(person_id, sort_order);
alter table public.person_presence_sections enable row level security;
revoke all on table public.person_presence_sections from public, anon, authenticated;
grant all on table public.person_presence_sections to service_role;

create table if not exists public.vendor_products (
  id uuid primary key default gen_random_uuid(),
  vendor_person_id uuid not null references public.people(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  description text not null default '' check (char_length(description) <= 4000),
  category text not null default '' check (char_length(category) <= 100),
  image_url text not null default '' check (char_length(image_url) <= 1000),
  price numeric(14,2),
  currency text not null default 'NGN' check (char_length(currency) = 3),
  availability text not null default 'available' check (availability in ('available','limited','out_of_stock','made_to_order','unknown')),
  delivery_details text not null default '' check (char_length(delivery_details) <= 1000),
  specifications jsonb not null default '{}'::jsonb check (jsonb_typeof(specifications) = 'object'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vendor_products_public_idx
  on public.vendor_products(is_published, category) where is_published = true;
create index if not exists vendor_products_owner_idx
  on public.vendor_products(vendor_person_id, updated_at desc);
alter table public.vendor_products enable row level security;
revoke all on table public.vendor_products from public, anon, authenticated;
grant all on table public.vendor_products to service_role;
