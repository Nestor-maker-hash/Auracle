import test from "node:test";
import assert from "node:assert/strict";
import { matchesRole, matchesSkill } from "../../lib/matching/terms.ts";
import { scoreCandidateMatch } from "../../lib/matching/score-candidate.ts";

test("recognizes conservative software engineering role equivalents", () => {
  assert.equal(matchesRole("I work as a software developer.", "software engineer"), true);
  assert.equal(matchesRole("I am a software programmer.", "software engineer"), true);
});

test("recognizes web developer and website developer equivalents", () => {
  assert.equal(matchesRole("Website developer building business sites.", "web developer"), true);
});

test("does not match unrelated roles through short keyword overlap", () => {
  assert.equal(matchesRole("I am a digital artist.", "software engineer"), false);
  assert.equal(matchesRole("I am a graphic designer.", "plumber"), false);
});

test("requires the complete requested skill phrase", () => {
  assert.equal(matchesSkill("JavaScript and TypeScript developer", "TypeScript"), true);
  assert.equal(matchesSkill("I build software interfaces", "TypeScript"), false);
});

test("scores a role equivalent without treating unrelated token overlap as evidence", () => {
  const requirements = { role: "software engineer" };
  const facts = new Map([
    ["professional_summary", "I am a software developer building web applications."],
  ]);
  const result = scoreCandidateMatch(requirements, "Find a software engineer", facts, null, "flexible");
  assert.equal(result.score, 99);
  assert.match(result.reasons[0] ?? "", /conservative role equivalent/);
});

test("does not award a role match for an unrelated profile", () => {
  const requirements = { role: "software engineer" };
  const facts = new Map([
    ["professional_summary", "I am a digital artist and illustrator."],
  ]);
  const result = scoreCandidateMatch(requirements, "Find a software engineer", facts, null, "flexible");
  assert.equal(result.score, 0);
  assert.equal(result.reasons.length, 0);
});
