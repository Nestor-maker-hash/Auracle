import test from "node:test";
import assert from "node:assert/strict";
import { buildMcpAuthenticationRequiredResult, MCP_OAUTH_CHALLENGE } from "../../lib/mcp/oauth-challenge.ts";

test("tool auth challenge points to resource metadata and explains the required login", () => {
  assert.match(MCP_OAUTH_CHALLENGE, /resource_metadata="https:\/\/auracle-seven\.vercel\.app\/\.well-known\/oauth-protected-resource"/);
  assert.match(MCP_OAUTH_CHALLENGE, /error="invalid_token"/);
  assert.match(MCP_OAUTH_CHALLENGE, /error_description="[^"]+"/);
});

test("tool auth error includes the OpenAI MCP authentication metadata", () => {
  const result = buildMcpAuthenticationRequiredResult();
  assert.equal(result.isError, true);
  assert.deepEqual(result._meta["mcp/www_authenticate"], [MCP_OAUTH_CHALLENGE]);
});
