-- Owner-approved, per-recipient opportunity disclosure snapshots.
create table if not exists public.person_opportunity_disclosures (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null unique references public.person_message_threads(id) on delete restrict,
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete restrict,
  owner_person_id uuid not null references public.people(id) on delete restrict,
  recipient_person_id uuid not null references public.people(id) on delete restrict,
  approved_payload jsonb not null,
  approved_at timestamptz not null default now(),
  constraint person_opportunity_disclosures_distinct_people check (owner_person_id <> recipient_person_id),
  constraint person_opportunity_disclosures_payload_object check (jsonb_typeof(approved_payload) = 'object')
);

create index if not exists person_opportunity_disclosures_recipient_idx
  on public.person_opportunity_disclosures(recipient_person_id, approved_at desc);

alter table public.person_opportunity_disclosures enable row level security;
revoke all on public.person_opportunity_disclosures from anon, authenticated;
grant all on public.person_opportunity_disclosures to service_role;

comment on table public.person_opportunity_disclosures is
  'Immutable owner-approved opportunity detail snapshots disclosed to one recipient in one private thread.';
