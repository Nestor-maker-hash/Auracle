const ROLE_GROUPS: string[][] = [
  ["software engineer", "software engineers", "software developer", "software developers", "software programmer", "software programmers"],
  ["web developer", "web developers", "website developer", "website developers", "web application developer", "web application developers"],
  ["frontend developer", "frontend developers", "front end developer", "front end developers"],
  ["backend developer", "backend developers", "back end developer", "back end developers"],
  ["plumber", "plumbing contractor"],
];

const QUERY_STOP_WORDS = new Set([
  "a", "an", "and", "are", "around", "be", "for", "find", "get", "i", "in",
  "is", "me", "of", "on", "or", "please", "someone", "that", "the", "there",
  "to", "who", "with", "looking", "willing", "learn", "seeking", "need",
  "want", "hours", "hour", "per", "week", "weeks", "part", "time",
]);

export function normalizeMatchText(value: string): string {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9+#]+/g, " ").trim().replace(/\s+/g, " ");
}

function containsPhrase(haystack: string, phrase: string): boolean {
  const text = " " + normalizeMatchText(haystack) + " ";
  const needle = " " + normalizeMatchText(phrase) + " ";
  return needle.length > 2 && text.includes(needle);
}

/** Returns only conservative, known role equivalents; never broad adjacent roles. */
export function roleEquivalents(role: string): string[] {
  const normalized = normalizeMatchText(role);
  const group = ROLE_GROUPS.find((items) => items.some((item) => normalizeMatchText(item) === normalized));
  return group ? [...group] : [role.trim()];
}

export function matchesRole(candidateText: string, requestedRole: string): boolean {
  return roleEquivalents(requestedRole).some((equivalent) => containsPhrase(candidateText, equivalent));
}

export function matchesSkill(candidateText: string, requestedSkill: string): boolean {
  return containsPhrase(candidateText, requestedSkill);
}

/**
 * Convert a natural-language discovery request into matchable concepts.
 * Known role phrases stay intact so conservative role equivalence can apply;
 * other meaningful words become individual terms instead of one impossible
 * full-sentence phrase match.
 */
export function extractDiscoveryTerms(request: string): string[] {
  const normalized = normalizeMatchText(request);
  const rolePhrases = ROLE_GROUPS.flat().sort((a, b) => b.length - a.length);
  const foundRoles = rolePhrases.filter((role) => containsPhrase(normalized, role));
  let remainder = normalized;
  for (const role of foundRoles) remainder = remainder.replaceAll(role, " ");
  const words = remainder.split(/\s+/).filter(Boolean);
  const terms = [
    ...foundRoles.filter((role, index) => !foundRoles.some((other, otherIndex) =>
      otherIndex !== index && other.length > role.length && containsPhrase(other, role)
    )).map((role) => role),
    ...words.filter((word) => !QUERY_STOP_WORDS.has(word) && !/^\d+$/.test(word)),
  ];
  return [...new Set(terms)].slice(0, 12);
}
