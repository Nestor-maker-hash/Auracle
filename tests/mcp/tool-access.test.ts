import test from "node:test";
import assert from "node:assert/strict";
import { requiresMcpAuthentication } from "../../lib/mcp/tool-access.ts";

test("public discovery does not require an authenticated Auracle account", () => {
  assert.equal(requiresMcpAuthentication("auracle_discover"), false);
});

test("connected profile remains protected", () => {
  assert.equal(requiresMcpAuthentication("get_profile"), true);
});

test("unknown tools remain protected by default", () => {
  assert.equal(requiresMcpAuthentication("unknown_tool"), true);
});
