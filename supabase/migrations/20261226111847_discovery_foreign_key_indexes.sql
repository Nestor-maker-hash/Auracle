-- Cover the new discovery foreign keys and existing provenance links with indexes.

create index if not exists person_fact_records_source_conversation_idx
  on public.person_fact_records(source_conversation_id);
create index if not exists person_fact_records_source_message_idx
  on public.person_fact_records(source_message_id);
create index if not exists person_fact_records_discovery_idx
  on public.person_fact_records(purpose, status, observed_at desc)
  where discoverable = true;

create index if not exists opportunity_conversation_links_conversation_idx
  on public.opportunity_conversation_links(conversation_id);

create index if not exists opportunity_match_exposures_run_idx
  on public.opportunity_match_exposures(run_id);
create index if not exists opportunity_match_exposures_match_result_idx
  on public.opportunity_match_exposures(match_result_id);
create index if not exists opportunity_match_exposures_opportunity_idx
  on public.opportunity_match_exposures(opportunity_id);

create index if not exists message_requests_match_result_idx
  on public.message_requests(match_result_id);
