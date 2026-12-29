import test from "node:test";
import assert from "node:assert/strict";
import { buildMcpProfile } from "../../lib/mcp/profile.ts";

test("profile ID is the stable person identity, not display metadata", () => {
  const first = buildMcpProfile("person-uuid-123", "Nestor");
  const renamed = buildMcpProfile("person-uuid-123", "Nestor Onyeama");
  assert.equal(first?.id, "person-uuid-123");
  assert.equal(renamed?.id, first?.id);
  assert.equal(renamed?.name, "Nestor Onyeama");
});

test("different Auracle people receive different profile IDs", () => {
  assert.notEqual(
    buildMcpProfile("person-uuid-123")?.id,
    buildMcpProfile("person-uuid-456")?.id,
  );
});

test("profile omits unavailable display names and rejects blank identity", () => {
  assert.deepEqual(buildMcpProfile("person-uuid-123", "  "), { id: "person-uuid-123" });
  assert.equal(buildMcpProfile("   "), null);
});
