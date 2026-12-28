alter table public.message_requests
  alter column match_result_id drop not null,
  alter column opportunity_id drop not null;

alter table public.person_message_threads
  alter column opportunity_id drop not null;

create unique index if not exists message_requests_direct_active_pair_key
  on public.message_requests (sender_person_id, recipient_person_id)
  where opportunity_id is null and status in ('pending', 'accepted');

comment on column public.message_requests.opportunity_id is
  'Null for a direct public-profile message request; populated for opportunity-based contact.';
comment on column public.message_requests.match_result_id is
  'Null for a direct public-profile message request; populated for opportunity-based contact.';
