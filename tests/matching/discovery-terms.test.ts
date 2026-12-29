import test from "node:test";
import assert from "node:assert/strict";
import { extractDiscoveryTerms, matchesRole, matchesSkill } from "../../lib/matching/terms.ts";

test("extracts descriptive concepts from a natural-language social discovery request", () => {
  assert.deepEqual(
    extractDiscoveryTerms("Find me a Goth girl looking to mingle"),
    ["goth", "girl", "mingle"],
  );
});

test("preserves known role phrases for conservative role equivalence", () => {
  assert.deepEqual(
    extractDiscoveryTerms("Find me a software engineer"),
    ["software engineer"],
  );
  assert.equal(matchesRole("Software Developer", "software engineer"), true);
});

test("extracts role, skills and work preferences from a recruiting request", () => {
  const terms = extractDiscoveryTerms(
    "Find beginner-friendly software developers willing to learn Next.js and TypeScript. Remote, part-time, around 10 hours per week.",
  );
  assert.ok(terms.includes("software developers"));
  assert.equal(matchesRole("Software Developer", "software developers"), true);
  assert.ok(terms.includes("next"));
  assert.ok(terms.includes("js"));
  assert.ok(terms.includes("typescript"));
  assert.ok(terms.includes("remote"));
  assert.equal(matchesSkill("JavaScript TypeScript Next.js", "typescript"), true);
});
