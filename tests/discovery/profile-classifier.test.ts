import test from "node:test";
import assert from "node:assert/strict";
import { canonicalizeProfileUrl, isLikelyPersonProfile } from "../../lib/discovery/profile-classifier.ts";

test("accepts a role-relevant LinkedIn individual profile URL", () => {
  assert.equal(
    isLikelyPersonProfile(
      "https://www.linkedin.com/in/jane-doe/",
      "Jane Doe - Software Engineer",
      "Jane is a software engineer building web applications.",
      ["software engineer"],
    ),
    true,
  );
});

test("rejects an editorial article even when it repeats the requested role", () => {
  assert.equal(
    isLikelyPersonProfile(
      "https://example.com/blog/software-engineer-portfolio",
      "Personal Website for a Software Engineer: 7 Pages That Matter",
      "A guide to building a software engineer portfolio.",
      ["software engineer"],
    ),
    false,
  );
});

test("rejects a profile page that does not mention the requested capability", () => {
  assert.equal(
    isLikelyPersonProfile(
      "https://www.linkedin.com/in/jane-doe/",
      "Jane Doe - Graphic Designer",
      "Graphic designer focused on brand identity.",
      ["software engineer"],
    ),
    false,
  );
});

test("accepts a personal service-provider site with human-name and ownership signals", () => {
  assert.equal(
    isLikelyPersonProfile(
      "https://janedoe.example/",
      "Jane Doe",
      "I am a plumber with years of experience. I provide residential plumbing repairs.",
      ["plumber"],
    ),
    true,
  );
});

test("rejects generic portfolio, agency and project titles as individual identities", () => {
  for (const title of ["Engineer Portfolio", "Blink Software", "Web Development Agency"]) {
    assert.equal(
      isLikelyPersonProfile(
        "https://example.com/",
        title,
        "My work includes software development projects.",
        ["software developer"],
      ),
      false,
      title,
    );
  }
});

test("rejects unsafe URLs and pages without a capability", () => {
  assert.equal(isLikelyPersonProfile("javascript:alert(1)", "Jane Doe", "I am a plumber.", ["plumber"]), false);
  assert.equal(isLikelyPersonProfile("https://www.linkedin.com/in/jane-doe", "Jane Doe", "Professional profile.", []), false);
});

test("canonicalizes tracking variants to the same URL key", () => {
  const first = canonicalizeProfileUrl("https://www.example.com/jane-doe/?utm_source=search#about");
  const second = canonicalizeProfileUrl("https://example.com/jane-doe");
  assert.equal(first, second);
});

test("does not merge distinct profile paths just because names may match", () => {
  assert.notEqual(
    canonicalizeProfileUrl("https://example.com/jane-doe"),
    canonicalizeProfileUrl("https://example.com/jane-smith"),
  );
});
