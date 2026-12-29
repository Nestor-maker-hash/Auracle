-- External MCP agent credentials. Tokens are shown once and stored only as SHA-256 hashes.
create table if not exists public.mcp_agent_tokens (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.person_accounts(person_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  token_prefix text not null unique,
  token_hash text not null unique,
  scopes text[] not null default array['discovery:read']::text[],
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  constraint mcp_agent_tokens_expiry_check check (expires_at > created_at)
);

create index if not exists mcp_agent_tokens_person_active_idx
  on public.mcp_agent_tokens(person_id, created_at desc)
  where revoked_at is null;

alter table public.mcp_agent_tokens enable row level security;
revoke all on public.mcp_agent_tokens from anon, authenticated;
grant all on public.mcp_agent_tokens to service_role;

comment on table public.mcp_agent_tokens is
  'Hashed credentials for third-party MCP clients. Never expose token_hash or raw tokens.';
