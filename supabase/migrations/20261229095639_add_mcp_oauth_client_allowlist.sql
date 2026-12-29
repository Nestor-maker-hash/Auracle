-- Allowlisted Supabase OAuth clients for the Auracle MCP resource.
-- Only enabled client IDs receive the MCP audience claim; the MCP server checks the same table.

create table if not exists public.mcp_oauth_clients (
  client_id text primary key check (char_length(client_id) between 1 and 512),
  name text not null check (char_length(name) between 1 and 120),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.mcp_oauth_clients enable row level security;
revoke all on public.mcp_oauth_clients from anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant select on public.mcp_oauth_clients to supabase_auth_admin;
create policy "Supabase Auth can read MCP OAuth client allowlist"
  on public.mcp_oauth_clients for select to supabase_auth_admin using (true);

create or replace function public.mcp_oauth_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
as $$
declare
  claims jsonb := coalesce(event->'claims', '{}'::jsonb);
  oauth_client_id text := claims->>'client_id';
begin
  if oauth_client_id is not null and exists (
    select 1 from public.mcp_oauth_clients
    where client_id = oauth_client_id and enabled = true
  ) then
    claims := jsonb_set(
      claims,
      '{aud}',
      to_jsonb('https://auracle-seven.vercel.app/api/mcp'::text),
      true
    );
  end if;

  return jsonb_build_object('claims', claims);
end;
$$;

revoke all on function public.mcp_oauth_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.mcp_oauth_access_token_hook(jsonb) to supabase_auth_admin;

comment on table public.mcp_oauth_clients is
  'OAuth client IDs explicitly approved to receive read-only access to Auracle MCP.';
comment on function public.mcp_oauth_access_token_hook(jsonb) is
  'Sets the Auracle MCP audience only for explicitly enabled OAuth client IDs.';