import test from "node:test";
import assert from "node:assert/strict";
import { validateOAuthMcpClaims } from "../../lib/mcp/oauth-claims.ts";

const issuer = "https://project.supabase.co/auth/v1";
const resource = "https://auracle-seven.vercel.app/api/mcp";
const now = 1_800_000_000;

function claims(overrides: Record<string, unknown> = {}) {
  return {
    iss: issuer,
    sub: "user-123",
    client_id: "oauth-client-123",
    role: "authenticated",
    aud: resource,
    exp: now + 300,
    ...overrides,
  };
}

test("accepts a correctly scoped OAuth MCP token", () => {
  assert.ok(validateOAuthMcpClaims(claims(), issuer, resource, now));
});

test("accepts the MCP resource in a multi-audience claim", () => {
  assert.ok(validateOAuthMcpClaims(claims({ aud: ["authenticated", resource] }), issuer, resource, now));
});

test("rejects an unexpected issuer or audience", () => {
  assert.equal(validateOAuthMcpClaims(claims(), "https://attacker.example/auth/v1", resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ aud: "authenticated" }), issuer, resource, now), null);
});

test("rejects expired, not-yet-valid and malformed time claims", () => {
  assert.equal(validateOAuthMcpClaims(claims({ exp: now }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ nbf: now + 1 }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ nbf: "yesterday" }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ exp: "tomorrow" }), issuer, resource, now), null);
});

test("rejects non-authenticated roles and missing identity/client claims", () => {
  assert.equal(validateOAuthMcpClaims(claims({ role: "service_role" }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ sub: "" }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ sub: "   " }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ client_id: "" }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ client_id: "   " }), issuer, resource, now), null);
  assert.equal(validateOAuthMcpClaims(claims({ client_id: "x".repeat(513) }), issuer, resource, now), null);
});
