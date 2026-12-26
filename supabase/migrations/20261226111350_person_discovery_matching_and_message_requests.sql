-- Discovery consent, match-run auditability, Fair Opportunity exposure accounting,
-- and owner-approved message requests. Private by default; discovery is explicit opt-in.

alter table public.person_fact_records
  add column if not exists discoverable boolean not null default false;

alter table public.person_fact_records
  add constraint person_fact_records_discoverable_check
  check (
    discoverable = false
    or (
      status = 'confirmed'
      and purpose = 'opportunity_matching'
      and epistemic_status in ('user_confirmed', 'independently_verified')
    )
  );

create table public.opportunity_match_runs (
  id uuid primary key default gen_random_uuid(),
  requester_person_id uuid not null references public.people(id) on delete cascade,
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete cascade,
  criteria_snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(criteria_snapshot) = 'object'),
  created_at timestamptz not null default now()
);
create index opportunity_match_runs_requester_created_idx
  on public.opportunity_match_runs(requester_person_id, created_at desc);
create index opportunity_match_runs_opportunity_created_idx
  on public.opportunity_match_runs(opportunity_id, created_at desc);

create table public.opportunity_match_results (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.opportunity_match_runs(id) on delete cascade,
  candidate_person_id uuid not null references public.people(id) on delete cascade,
  match_score integer not null check (match_score between 0 and 100),
  fairness_adjustment integer not null default 0 check (fairness_adjustment between -30 and 0),
  reasons jsonb not null default '[]'::jsonb check (jsonb_typeof(reasons) = 'array'),
  unknowns jsonb not null default '[]'::jsonb check (jsonb_typeof(unknowns) = 'array'),
  created_at timestamptz not null default now(),
  unique (run_id, candidate_person_id)
);
create index opportunity_match_results_candidate_idx
  on public.opportunity_match_results(candidate_person_id, created_at desc);

create table public.opportunity_match_exposures (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.opportunity_match_runs(id) on delete cascade,
  match_result_id uuid not null references public.opportunity_match_results(id) on delete cascade,
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete cascade,
  requester_person_id uuid not null references public.people(id) on delete cascade,
  candidate_person_id uuid not null references public.people(id) on delete cascade,
  exposure_type text not null check (exposure_type in ('shown', 'message_requested')),
  exposed_at timestamptz not null default now()
);
create index opportunity_match_exposures_candidate_window_idx
  on public.opportunity_match_exposures(candidate_person_id, exposed_at desc);
create index opportunity_match_exposures_request_dedupe_idx
  on public.opportunity_match_exposures(requester_person_id, opportunity_id, candidate_person_id, exposed_at desc);

create table public.message_requests (
  id uuid primary key default gen_random_uuid(),
  match_result_id uuid not null references public.opportunity_match_results(id) on delete restrict,
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete cascade,
  sender_person_id uuid not null references public.people(id) on delete cascade,
  recipient_person_id uuid not null references public.people(id) on delete cascade,
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (opportunity_id, sender_person_id, recipient_person_id),
  check (sender_person_id <> recipient_person_id)
);
create index message_requests_recipient_status_idx
  on public.message_requests(recipient_person_id, status, created_at desc);
create index message_requests_sender_created_idx
  on public.message_requests(sender_person_id, created_at desc);

alter table public.opportunity_match_runs enable row level security;
alter table public.opportunity_match_results enable row level security;
alter table public.opportunity_match_exposures enable row level security;
alter table public.message_requests enable row level security;

create policy "people read their own message requests"
on public.message_requests for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id in (message_requests.sender_person_id, message_requests.recipient_person_id)
      and pa.auth_user_id = (select auth.uid())
  )
);

grant select on public.message_requests to authenticated;
revoke insert, update, delete on public.message_requests from anon, authenticated;
revoke all on public.opportunity_match_runs, public.opportunity_match_results, public.opportunity_match_exposures from anon, authenticated;
grant select, insert, update, delete on public.opportunity_match_runs, public.opportunity_match_results, public.opportunity_match_exposures to service_role;
grant select, insert, update, delete on public.message_requests to service_role;
