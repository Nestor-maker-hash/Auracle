create or replace function public.auracle_replace_presence_sections(p_person_id uuid, p_sections jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if jsonb_typeof(p_sections) <> 'array' or jsonb_array_length(p_sections) > 50 then
    raise exception 'Invalid sections payload';
  end if;

  delete from public.person_presence_sections
  where person_id = p_person_id;

  insert into public.person_presence_sections
    (person_id, section_type, title, body, items, sort_order, is_public)
  select
    p_person_id,
    (entry->>'section_type')::text,
    left(btrim(entry->>'title'), 120),
    left(coalesce(entry->>'body', ''), 5000),
    coalesce(entry->'items', '[]'::jsonb),
    coalesce((entry->>'sort_order')::integer, ordinal - 1),
    coalesce((entry->>'is_public')::boolean, true)
  from jsonb_array_elements(p_sections) with ordinality as rows(entry, ordinal);

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'section_type', section_type, 'title', title, 'body', body,
    'items', items, 'sort_order', sort_order, 'is_public', is_public
  ) order by sort_order), '[]'::jsonb)
  into result
  from public.person_presence_sections
  where person_id = p_person_id;

  return result;
end;
$$;

revoke all on function public.auracle_replace_presence_sections(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.auracle_replace_presence_sections(uuid, jsonb) to service_role;
