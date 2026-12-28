-- Private person-to-person inbox threads created only after a request is accepted.
create table if not exists public.person_message_threads (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.message_requests(id) on delete restrict,
  opportunity_id uuid not null references public.opportunity_drafts(id) on delete restrict,
  participant_one_person_id uuid not null references public.people(id) on delete cascade,
  participant_two_person_id uuid not null references public.people(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint person_message_threads_distinct_participants check (participant_one_person_id <> participant_two_person_id)
);

create table if not exists public.person_thread_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.person_message_threads(id) on delete cascade,
  sender_person_id uuid not null references public.people(id) on delete cascade,
  source_request_id uuid unique references public.message_requests(id) on delete restrict,
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index if not exists person_message_threads_participant_one_idx
  on public.person_message_threads(participant_one_person_id, last_message_at desc);
create index if not exists person_message_threads_participant_two_idx
  on public.person_message_threads(participant_two_person_id, last_message_at desc);
create index if not exists person_thread_messages_thread_created_idx
  on public.person_thread_messages(thread_id, created_at asc);

alter table public.person_message_threads enable row level security;
alter table public.person_thread_messages enable row level security;

revoke all on public.person_message_threads from anon, authenticated;
revoke all on public.person_thread_messages from anon, authenticated;
grant all on public.person_message_threads to service_role;
grant all on public.person_thread_messages to service_role;

create or replace function public.rp_accept_person_message_request(
  p_request_id uuid,
  p_recipient_person_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.message_requests%rowtype;
  v_thread_id uuid;
begin
  select *
    into v_request
    from public.message_requests
   where id = p_request_id
     and recipient_person_id = p_recipient_person_id
   for update;

  if not found then
    raise exception 'Incoming message request not found';
  end if;

  if v_request.status = 'pending' then
    update public.message_requests
       set status = 'accepted',
           responded_at = now(),
           updated_at = now()
     where id = p_request_id;
  elsif v_request.status <> 'accepted' then
    raise exception 'This message request cannot be accepted';
  end if;

  insert into public.person_message_threads (
    request_id,
    opportunity_id,
    participant_one_person_id,
    participant_two_person_id
  )
  values (
    v_request.id,
    v_request.opportunity_id,
    v_request.sender_person_id,
    v_request.recipient_person_id
  )
  on conflict (request_id) do nothing;

  select id
    into v_thread_id
    from public.person_message_threads
   where request_id = p_request_id;

  insert into public.person_thread_messages (
    thread_id,
    sender_person_id,
    source_request_id,
    content,
    created_at
  )
  values (
    v_thread_id,
    v_request.sender_person_id,
    v_request.id,
    v_request.message,
    v_request.created_at
  )
  on conflict (source_request_id) do nothing;

  update public.person_message_threads
     set last_message_at = greatest(last_message_at, v_request.created_at),
         updated_at = now()
   where id = v_thread_id;

  return v_thread_id;
end;
$$;

revoke all on function public.rp_accept_person_message_request(uuid, uuid) from public, anon, authenticated;
grant execute on function public.rp_accept_person_message_request(uuid, uuid) to service_role;
