const EDITORIAL_TERMS = /\b(?:blog|article|guide|tips|how to|what is|why |best |top |examples?|templates?|checklist|career advice|resume|website builder|portfolio tips|services? page|directory|job board|course|tutorial|review)\b/i;

const PROFILE_HOSTS = new Map([
  ["linkedin.com", /^\/in\//],
  ["about.me", /^\/[^/]+\/?$/],
  ["wellfound.com", /^\/(?:u|people)\//],
  ["crunchbase.com", /^\/person\//],
]);

const GENERIC_TITLE_TERMS = /\b(?:engineer|developer|plumber|software|web|portfolio|company|agency|platform|project|site|website|solutions|technology)\b/i;
const OWNERSHIP_EVIDENCE = /\b(?:i am|i'm|my experience|my work|my projects|worked as|years of experience|contact me|about me|i provide|i specialize)\b/i;

/** Removes tracking parameters and fragments; this is not identity resolution. */
export function canonicalizeProfileUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return null;
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|fbclid|gclid|mc_cid|mc_eid|ref|source)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    url.pathname = url.pathname.replace(/\/{2,}/g, "/").replace(/\/$/, "") || "/";
    return url.toString();
  } catch {
    return null;
  }
}

/** Passing means likely individual profile page, never verified person/capability. */
export function isLikelyPersonProfile(
  value: string,
  title: string,
  excerpt: string,
  capabilities: string[],
): boolean {
  const canonicalUrl = canonicalizeProfileUrl(value);
  if (!canonicalUrl || !title.trim() || !excerpt.trim()) return false;
  const parsed = new URL(canonicalUrl);
  const host = parsed.hostname;
  const path = parsed.pathname.toLowerCase();
  const text = title + " " + excerpt;

  if (EDITORIAL_TERMS.test(title) || /\/(?:blog|articles?|guides?|news|resources?|topics?)\//i.test(path)) return false;

  const profilePattern = [...PROFILE_HOSTS.entries()].find(([domain]) =>
    host === domain || host.endsWith("." + domain),
  )?.[1];
  const roleTerms = capabilities.flatMap((capability) =>
    capability.toLowerCase().split(/[^a-z0-9+#]+/).filter((word) => word.length > 2),
  );
  const mentionsRole = roleTerms.length > 0 && roleTerms.some((term) => text.toLowerCase().includes(term));
  if (profilePattern?.test(path)) return mentionsRole;

  const words = title.trim().split(/\s+/);
  const nameLikeTitle = words.length >= 2 && words.length <= 4 &&
    !GENERIC_TITLE_TERMS.test(title) &&
    words.every((word) => /^[A-Z][a-z.'-]+$/.test(word));
  const ownershipEvidence = /\b(?:i am|i'm|my experience|my work|my projects|worked as|years of experience|contact me|about me|i provide|i specialize)\b/i.test(excerpt);
  return nameLikeTitle && mentionsRole && ownershipEvidence;
}
