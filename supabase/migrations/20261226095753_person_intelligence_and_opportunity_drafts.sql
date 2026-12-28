-- Private person intelligence and opportunity drafts.
-- Facts and opportunities remain owner-private until a later, explicit approval flow.

create table public.person_fact_records (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  fact_key text not null check (fact_key in (
    'skills', 'interests', 'experience_level', 'learning_goals',
    'languages', 'work_preferences', 'availability',
    'location_preference', 'professional_summary', 'portfolio_url',
    'product_categories', 'services_offered', 'supply_capabilities'
  )),
  fact_value jsonb not null check (
    jsonb_typeof(fact_value) in ('string', 'number', 'boolean', 'array', 'object')
    and pg_column_size(fact_value) <= 16384
  ),
  source_type text not null check (source_type in ('conversation', 'owner_input', 'imported_source')),
  source_conversation_id uuid references public.conversations(id) on delete set null,
  source_message_id uuid references public.conversation_messages(id) on delete set null,
  epistemic_status text not null check (epistemic_status in (
    'user_stated', 'inferred', 'user_confirmed', 'independently_verified'
  )),
  purpose text not null check (purpose in (
    'profile_building', 'opportunity_matching', 'supply_discovery'
  )),
  visibility text not null default 'private' check (visibility = 'private'),
  status text not null default 'proposed' check (status in (
    'proposed', 'confirmed', 'rejected', 'withdrawn', 'superseded'
  )),
  observed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  expires_at timestamptz,
  schema_version integer not null default 1 check (schema_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint person_fact_confirmed_state_check check (
    (status <> 'confirmed' and confirmed_at is null)
    or (status = 'confirmed' and confirmed_at is not null
        and epistemic_status in ('user_confirmed', 'independently_verified'))
  )
);

create index person_fact_records_owner_status_idx
  on public.person_fact_records (person_id, status, created_at desc);
create index person_fact_records_owner_key_idx
  on public.person_fact_records (person_id, fact_key, purpose);

create table public.opportunity_drafts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  intent_type text not null check (intent_type in (
    'find_person', 'offer_work', 'seek_work',
    'source_product_service', 'offer_product_service', 'partnership', 'other'
  )),
  domain text,
  relationship_type text check (relationship_type is null or relationship_type in (
    'employment', 'paid_contract', 'internship', 'apprenticeship',
    'mentorship', 'volunteering', 'partnership', 'undecided'
  )),
  summary text not null check (char_length(summary) between 1 and 4000),
  requirements jsonb not null default '{}'::jsonb check (
    jsonb_typeof(requirements) = 'object' and pg_column_size(requirements) <= 32768
  ),
  unknowns jsonb not null default '[]'::jsonb check (
    jsonb_typeof(unknowns) = 'array' and pg_column_size(unknowns) <= 8192
  ),
  status text not null default 'exploring' check (status in (
    'exploring', 'clarifying', 'draft_ready', 'owner_confirmed', 'withdrawn'
  )),
  compensation_status text not null default 'undecided' check (
    compensation_status in ('undecided', 'discussing', 'defined')
  ),
  location_mode text not null default 'unspecified' check (
    location_mode in ('unspecified', 'remote', 'hybrid', 'on_site')
  ),
  weekly_hours integer check (weekly_hours is null or weekly_hours between 1 and 80),
  start_at timestamptz,
  duration_text text check (duration_text is null or char_length(duration_text) <= 160),
  schema_version integer not null default 1 check (schema_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index opportunity_drafts_owner_status_idx
  on public.opportunity_drafts (person_id, status, updated_at desc);
create index opportunity_drafts_conversation_idx
  on public.opportunity_drafts (conversation_id);

create or replace function private.touch_person_intelligence_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.touch_person_intelligence_updated_at() from public, anon, authenticated;

create trigger person_fact_records_touch_updated_at
  before update on public.person_fact_records
  for each row execute function private.touch_person_intelligence_updated_at();

create trigger opportunity_drafts_touch_updated_at
  before update on public.opportunity_drafts
  for each row execute function private.touch_person_intelligence_updated_at();

alter table public.person_fact_records enable row level security;
alter table public.opportunity_drafts enable row level security;

revoke all on table public.person_fact_records from public, anon, authenticated;
revoke all on table public.opportunity_drafts from public, anon, authenticated;
grant select on table public.person_fact_records to authenticated;
grant select on table public.opportunity_drafts to authenticated;
grant all on table public.person_fact_records to service_role;
grant all on table public.opportunity_drafts to service_role;

create policy "person reads own private fact records"
on public.person_fact_records for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = person_fact_records.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

create policy "person reads own private opportunity drafts"
on public.opportunity_drafts for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = opportunity_drafts.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);
