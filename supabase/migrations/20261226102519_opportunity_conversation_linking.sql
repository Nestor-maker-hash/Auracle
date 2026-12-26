alter table public.opportunity_drafts
  add column if not exists compensation_model text
  check (compensation_model is null or compensation_model in ('salary','hourly','fixed_fee','equity','unpaid','negotiable','undecided'));

create table if not exists public.opportunity_conversation_links (
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  relationship text not null default 'source' check (relationship in ('source','follow_up','clarification','evidence')),
  created_at timestamptz not null default now(),
  primary key (opportunity_id, conversation_id),
  constraint opportunity_conversation_links_person_conversation_unique
    unique (person_id, conversation_id, opportunity_id)
);

create index if not exists opportunity_conversation_links_conversation_idx
  on public.opportunity_conversation_links(person_id, conversation_id);

alter table public.opportunity_conversation_links enable row level security;
revoke all on table public.opportunity_conversation_links from public, anon, authenticated;
grant select on table public.opportunity_conversation_links to authenticated;
grant all on table public.opportunity_conversation_links to service_role;

create policy "person reads own opportunity conversation links"
on public.opportunity_conversation_links for select to authenticated
using (
  exists (
    select 1 from public.person_accounts pa
    where pa.person_id = opportunity_conversation_links.person_id
      and pa.auth_user_id = (select auth.uid())
  )
);

update public.opportunity_drafts
set
  intent_type = 'find_person',
  summary = 'Recruit a beginner programmer with zero professional experience to contribute to AURACLE, an AI-first platform built with Next.js, TypeScript, Supabase and AI integrations. The arrangement is part-time (10 hours per week), remote worldwide, with mentorship and practical learning. Salary is the preferred compensation model, but the amount is intentionally undecided until candidates are assessed. Start date, duration and exact relationship type remain undecided.',
  requirements = coalesce(requirements, '{}'::jsonb) || '{
    "remote": true,
    "remote_scope": "worldwide",
    "project_stack": ["Next.js", "TypeScript", "Supabase", "AI integrations"],
    "weekly_hours": 10,
    "experience_level": "zero",
    "mentorship_provided": true,
    "compensation_model": "salary",
    "compensation_amount": "intentionally undecided pending candidate assessment"
  }'::jsonb,
  unknowns = '["start_date","duration","exact_relationship_type","compensation_amount"]'::jsonb,
  compensation_model = 'salary',
  compensation_status = 'undecided',
  location_mode = 'remote',
  weekly_hours = 10,
  relationship_type = 'undecided',
  updated_at = now()
where id = 'f58edbbc-3622-49b7-9a09-a383ca83ee83'::uuid;
