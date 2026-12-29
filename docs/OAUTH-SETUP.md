# OAuth setup checklist for Auracle MCP

This checklist is for the active Auracle Supabase project `vqtrfnkmblgdstchxnpz` and the production MCP resource `https://auracle-seven.vercel.app/api/mcp`.

## Implemented in the application branch

- OAuth consent UI at `/oauth/consent`.
- Consent decision handler at `/api/oauth/decision`.
- MCP protected-resource metadata at `/.well-known/oauth-protected-resource`.
- MCP initialization and tool listing are available without a token so clients can discover the protected tools.
- Protected tool descriptors advertise per-tool OAuth security metadata; missing credentials return the OpenAI `mcp/www_authenticate` tool-result metadata and invalid credentials receive an HTTP 401 Bearer challenge.
- Authenticated `get_profile` returns the stable opaque `people.id` for the connected account, with the display name only when available.
- OAuth access-token validation checks the Supabase issuer, expiry, exact MCP audience, authenticated role, user identity and an enabled client ID in `public.mcp_oauth_clients`.
- Personal Auracle bearer tokens remain supported for controlled development.

## Supabase database migrations

The following migrations have been applied and verified on project `vqtrfnkmblgdstchxnpz`:

- `add_mcp_agent_tokens`
- `add_mcp_oauth_client_allowlist`
- `harden_mcp_oauth_hook_search_path`

The token and OAuth-client tables have RLS enabled. No anon/authenticated read access is granted. The token hook is executable by `supabase_auth_admin` only and has an empty fixed `search_path`.

## Required Supabase dashboard configuration

Do not enable this on an unrelated Supabase project.

1. Open the Auracle project in Supabase.
2. Go to Authentication → OAuth Server and enable the OAuth 2.1 server.
3. Set Authorization Path to `/oauth/consent`.
4. Enable dynamic client registration if the ChatGPT plugin flow uses DCR (Supabase currently documents DCR for MCP clients). Require user approval for every client, monitor registrations, and keep Auracle's separate `mcp_oauth_clients` allowlist as the final gate before any token receives the MCP audience.
5. Confirm the discovery endpoint responds with valid metadata: `https://vqtrfnkmblgdstchxnpz.supabase.co/.well-known/oauth-authorization-server/auth/v1`.
6. Configure the exact production redirect URI shown by the ChatGPT plugin setup page when registering/connecting the app.
7. In Authentication → Hooks, enable the Custom Access Token Hook and select `public.mcp_oauth_access_token_hook`.
8. Confirm the project uses asymmetric JWT signing (ES256 or RS256), as recommended for OAuth/OIDC.

## Register and allow the ChatGPT client

After OpenAI's plugin connection flow provides the OAuth client ID, insert that exact ID into `public.mcp_oauth_clients` with a clear name and `enabled = true`. The database hook only changes the JWT audience for enabled clients; the MCP endpoint checks the same allowlist on every request. To revoke access, set `enabled = false` and revoke the client's OAuth grant/session in Supabase.

Example SQL (replace both placeholders with the actual registered client ID and name):

```sql
insert into public.mcp_oauth_clients (client_id, name, enabled)
values ('<exact-client-id>', '<ChatGPT client name>', true)
on conflict (client_id) do update
set name = excluded.name, enabled = true, updated_at = now();
```

## Security notes

- Supabase's standard OAuth scopes (`openid`, `email`, `profile`, `phone`) do not provide custom per-tool permissions. The current Auracle server therefore exposes only read-only discovery and enforces its client allowlist and resource audience independently.
- Do not add messaging or negotiation scopes until a separate durable owner-approved workflow is implemented.
- Never use the Supabase service-role key to validate an end-user OAuth session.
- Do not remove the personal-token fallback until OAuth has been proven end-to-end in a preview deployment.
- Test issuer, audience, expiry, client allowlist, revocation, refresh behavior, anonymous initialize/tool listing, tool-level OAuth linking errors, and stable `get_profile` identity before public submission.

References:
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
- https://supabase.com/docs/guides/auth/oauth-server/token-security
- https://developers.openai.com/plugins/build/auth

## Release status

OAuth UI, application-side token validation and all three database migrations are implemented. The migrations are applied to `vqtrfnkmblgdstchxnpz`. The OAuth Server and Custom Access Token Hook are not yet enabled, no ChatGPT OAuth client has been registered/allowlisted, and end-to-end OAuth is not yet verified. Do not advertise OAuth as live until those steps pass.