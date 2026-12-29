# OAuth setup checklist for Auracle MCP

This checklist is for the active Auracle Supabase project `vqtrfnkmblgdstchxnpz` and the production MCP resource `https://auracle-seven.vercel.app/api/mcp`.

## Implemented in the application branch

- OAuth consent UI at `/oauth/consent`.
- Consent decision handler at `/api/oauth/decision`.
- MCP protected-resource metadata at `/.well-known/oauth-protected-resource`.
- MCP initialization and tool listing are available without a token so clients can discover the protected tools.
- Protected tool descriptors advertise OAuth security metadata; missing credentials return the OpenAI `mcp/www_authenticate` tool-result metadata and invalid credentials receive an HTTP 401 Bearer challenge.
- Authenticated `get_profile` returns the stable opaque Auracle person ID for the connected account, with the display name only when available.
- OAuth access-token validation checks the Supabase issuer, expiry, exact MCP audience, authenticated role, user identity and an enabled client ID in `public.mcp_oauth_clients`.
- Personal Auracle bearer tokens remain supported for controlled development.

## Supabase database migrations

The following migrations have been applied and verified on project `vqtrfnkmblgdstchxnpz`:

- `add_mcp_agent_tokens`
- `add_mcp_oauth_client_allowlist`
- `harden_mcp_oauth_hook_search_path`

The token and OAuth-client tables have RLS enabled. No anon/authenticated read access is granted. The token hook is executable by `supabase_auth_admin` only and has an empty fixed `search_path`.

## Supabase dashboard configuration

The Auracle Supabase project has the OAuth Server enabled, with the authorization path set to `/oauth/consent` and dynamic client registration enabled. The Custom Access Token Hook is enabled and configured to use `public.mcp_oauth_access_token_hook`.

The live OIDC discovery document is:

`https://vqtrfnkmblgdstchxnpz.supabase.co/auth/v1/.well-known/openid-configuration`

It advertises authorization-code and refresh-token grants, PKCE S256, and the dynamic registration endpoint. The MCP protected-resource metadata has also been verified on the preview deployment and points to the production MCP resource and this Supabase authorization server.

## Register and allow the ChatGPT client

The ChatGPT/MCP client has not yet been registered or allowlisted. After the actual client registration flow provides a client ID, insert that exact ID into `public.mcp_oauth_clients` with a clear name and `enabled = true`. The database hook only changes the JWT audience for enabled clients; the MCP endpoint checks the same allowlist on every request.

Example SQL (replace both placeholders with the actual registered client ID and name):

```sql
insert into public.mcp_oauth_clients (client_id, name, enabled)
values ('<exact-client-id>', '<ChatGPT client name>', true)
on conflict (client_id) do update
set name = excluded.name, enabled = true, updated_at = now();
```

## Security notes

- Supabase's standard OAuth scopes (`openid`, `email`, `profile`, `phone`) do not provide custom per-tool permissions. The current Auracle server therefore exposes only read-only discovery and enforces its client allowlist and resource audience independently.
- The MCP tool-level challenge for an unconnected account advertises the protected-resource metadata without claiming that a credential has insufficient scope. Invalid or expired supplied credentials use the `invalid_token` challenge.
- Do not add messaging or negotiation permissions until a separate durable owner-approved workflow is implemented.
- Never use the Supabase service-role key to validate an end-user OAuth session.
- Do not remove the personal-token fallback until OAuth has been proven end-to-end in a preview deployment.
- Test issuer, audience, expiry, client allowlist, revocation, refresh behavior, anonymous initialize/tool listing, tool-level OAuth linking errors, and stable `get_profile` identity before public submission.

References:
- https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
- https://supabase.com/docs/guides/auth/oauth-server/token-security
- https://developers.openai.com/plugins/build/auth

## Release status

The OAuth Server and Custom Access Token Hook are enabled in the Auracle Supabase project. Preview protected-resource metadata and Supabase OIDC discovery have been verified. No ChatGPT OAuth client has yet been registered or allowlisted, and end-to-end OAuth remains unverified. The application PR remains unmerged; do not advertise OAuth as live until the production metadata route is deployed and the complete OAuth flow passes.
