# Testing the Auracle MCP server

This guide covers protocol smoke tests first, then the OAuth flow. It does not imply that OAuth is live: the Supabase OAuth Server, token hook and client allowlist must be configured before authenticated tests can pass.

## 1. Set the endpoint

Use the deployed preview URL for this branch, or your local Next.js server:

```bash
export AURACLE_MCP_URL="https://<your-preview-host>/api/mcp"
```

If the Vercel preview is behind Deployment Protection, use the authenticated Vercel CLI request path rather than disabling protection or sharing a bypass secret.

## 2. Test unauthenticated MCP initialization

The first request must work without an Authorization header:

```bash
curl -sS -X POST "$AURACLE_MCP_URL" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"auracle-smoke-test","version":"1.0.0"}}}'
```

Expected: a JSON-RPC result with protocol version, server info and tool capability.

## 3. Test tool discovery without a token

```bash
curl -sS -X POST "$AURACLE_MCP_URL" \
  -H 'Content-Type: application/json' \
  -H 'MCP-Protocol-Version: 2025-11-25' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
```

Expected: `auracle_discover` and `get_profile` are listed. Only `get_profile` advertises OAuth security metadata; public discovery does not. Listing tools must not disclose account or candidate data.

## 4. Test public discovery without a token

Call `auracle_discover` with a valid request and no Authorization header. Expected: a successful tool result containing only Auracle profiles with both `is_published = true` and `allow_matching = true`. No external-source search is performed and no external leads are returned. The caller is excluded from results when authenticated; unauthenticated callers have no caller identity to exclude.

Public member fields must stay within the fields displayed on the public profile page. Public visibility and matching opt-in do not grant permission to contact.

## 5. Test the tool-level OAuth challenge

```bash
curl -sS -X POST "$AURACLE_MCP_URL" \
  -H 'Content-Type: application/json' \
  -H 'MCP-Protocol-Version: 2025-11-25' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_profile","arguments":{}}}'
```

Expected: an error tool result with `_meta["mcp/www_authenticate"]` pointing to the protected-resource metadata document and containing an OAuth error plus an explanatory description. No placeholder profile ID or user data may be returned.

## 6. Complete OAuth and test authenticated tools

After the Supabase dashboard setup in [OAUTH-SETUP.md](./OAUTH-SETUP.md):

1. Connect with the MCP Inspector CLI. It will discover OAuth metadata and start the authorization-code + PKCE flow.
2. Sign in with a dedicated Auracle test account and approve the read-only connection.
3. Call `get_profile` with an empty argument object. Confirm the same stable person ID is returned on repeated calls and after token refresh.
4. Call `get_profile` without a token and confirm it remains protected. Call `auracle_discover` without a token and confirm public discovery succeeds. Then call discovery while authenticated and confirm the caller's own profile is excluded. Published profiles must require both owner publication and matching opt-in. The response contains no external leads.
5. Revoke the OAuth grant or disable the test client in `mcp_oauth_clients`. Confirm protected calls fail closed.

Example Inspector command:

```bash
npx @modelcontextprotocol/inspector --cli \
  --transport http \
  --server-url "$AURACLE_MCP_URL" \
  --method tools/call \
  --tool-name get_profile
```

For a discovery call, use `--tool-name auracle_discover --tool-arg request="Find a junior TypeScript developer"`.

Use a dedicated reviewer account and test profiles only. Do not use a real user's credentials as reviewer credentials. The Inspector CLI's OAuth flow uses a loopback browser callback; run it in an environment where that callback is reachable. See the [MCP Inspector documentation](https://modelcontextprotocol.io/docs/tools/inspector).

## 7. Security boundaries

- Never pass tokens in URL query parameters.
- Do not log access tokens, refresh tokens, client secrets or authorization codes.
- Public `auracle_discover` is read-only and unauthenticated; keep its result fields limited to the public profile page fields and profiles opted into matching.
- Do not treat public visibility as permission to contact.
- No messaging, negotiation, commitments or payments are exposed by this MCP endpoint.
- Do not apply migrations or change Supabase dashboard settings in production as part of a smoke test.
