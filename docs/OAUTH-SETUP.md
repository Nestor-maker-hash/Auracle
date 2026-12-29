# OAuth setup checklist for Auracle MCP

This checklist is for the active Auracle Supabase project `vqtrfnkmblgdstchxnpz` and the production MCP resource `https://auracle-seven.vercel.app/api/mcp`.

## Implemented in the application branch

- OAuth consent UI at `/oauth/consent`.
- Consent decision handler at `/api/oauth/decision`.
- MCP protected-resource metadata at `/.well-known/oauth-protected-resource`.
- Existing personal bearer tokens remain supported for controlled development.

## Required Supabase dashboard configuration

Do not enable this on an unrelated Supabase project.

1. Open the Auracle project in Supabase.
2. Go to Authentication → OAuth Server.
3. Enable the OAuth 2.1 server.
4. Set Authorization Path to `/oauth/consent`.
5. Keep dynamic client registration disabled for the first controlled test unless OpenAI's chosen client registration mode requires it. If enabled later, require user approval and monitor/revoke registered clients.
6. Check the OAuth authorization-server discovery URL: `https://vqtrfnkmblgdstchxnpz.supabase.co/.well-known/oauth-authorization-server/auth/v1`.
7. Configure the exact production redirect URI shown by the ChatGPT plugin setup page when registering/connecting the app.

## Security gates before enabling OAuth on production

- Confirm the Supabase project uses asymmetric JWT signing (ES256 or RS256), especially if OIDC `openid` is requested.
- Configure a Custom Access Token Hook to bind the issued token to the MCP resource audience and grant only Auracle's read-only discovery capability.
- Verify issuer, audience, expiry, client identity and authorization scope on every MCP request.
- Confirm OAuth consent UI displays client name, requested permissions and deny option.
- Verify revocation and refresh-token behavior.
- Do not remove the existing bearer-token fallback until OAuth is proven end-to-end in a preview deployment.
- Never use the Supabase service-role key to validate or authorize an end-user OAuth session.

Supabase reference: https://supabase.com/docs/guides/auth/oauth-server/mcp-authentication
OpenAI reference: https://developers.openai.com/plugins/build/auth

## Current limitation

The metadata and consent UI do not, by themselves, complete OAuth. The MCP request handler still needs to validate Supabase-issued OAuth access tokens with strict issuer, audience and scope checks. This must be completed and tested before advertising OAuth as supported or submitting the public plugin.