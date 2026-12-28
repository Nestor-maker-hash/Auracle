const ROLE_GROUPS: string[][] = [
  ["software engineer", "software developer", "software programmer"],
  ["web developer", "website developer", "web application developer"],
  ["frontend developer", "front end developer"],
  ["backend developer", "back end developer"],
  ["plumber", "plumbing contractor"],
];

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
