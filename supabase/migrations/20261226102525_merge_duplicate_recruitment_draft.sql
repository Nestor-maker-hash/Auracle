insert into public.opportunity_conversation_links (opportunity_id, conversation_id, person_id, relationship)
select 'f58edbbc-3622-49b7-9a09-a383ca83ee83'::uuid, '36968513-b904-4bcd-ac82-52fa98829187'::uuid, '248596c0-c22f-446f-920c-94eec9d57c3c'::uuid, 'source'
on conflict do nothing;

delete from public.opportunity_drafts
where id = '70f47dae-c6d0-40bd-929f-72d7ae65e2a2'::uuid
  and person_id = '248596c0-c22f-446f-920c-94eec9d57c3c'::uuid
  and conversation_id = '36968513-b904-4bcd-ac82-52fa98829187'::uuid
  and intent_type = 'find_person'
  and exists (
    select 1 from public.opportunity_drafts keep
    where keep.id = 'f58edbbc-3622-49b7-9a09-a383ca83ee83'::uuid
      and keep.person_id = '248596c0-c22f-446f-920c-94eec9d57c3c'::uuid
  );
