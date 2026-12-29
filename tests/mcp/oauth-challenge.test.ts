import test from "node:test";
import assert from "node:assert/strict";
import { buildMcpAuthenticationRequiredResult, MCP_OAUTH_CHALLENGE, MCP_OAUTH_TOOL_CHALLENGE } from "../../lib/mcp/oauth-challenge.ts";

test("invalid-token HTTP challenge points to resource metadata", () => {
  assert.match(MCP_OAUTH_CHALLENGE, /resource_metadata="https:\/\/auracle-seven\.vercel\.app\/\.well-known\/oauth-protected-resource"/);
  assert.match(MCP_OAUTH_CHALLENGE, /error="invalid_token"/);
  assert.match(MCP_OAUTH_CHALLENGE, /error_description="[^"]+"/);
});

test("missing-token tool error advertises the resource without mislabeling the error as insufficient scope", () => {
  const result = buildMcpAuthenticationRequiredResult();
  assert.equal(result.isError, true);
  assert.match(MCP_OAUTH_TOOL_CHALLENGE, /resource_metadata="https:\/\/auracle-seven\.vercel\.app\/\.well-known\/oauth-protected-resource"/);
  assert.doesNotMatch(MCP_OAUTH_TOOL_CHALLENGE, /error=/);
  assert.deepEqual(result._meta["mcp/www_authenticate"], [MCP_OAUTH_TOOL_CHALLENGE]);
});
