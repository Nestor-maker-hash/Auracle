import type {
  ConnectorResult,
  DiscoveredPerson,
  DiscoveryConnector,
  DiscoveryQuery,
  EvidenceItem,
  SourceAttribution,
} from "../contracts/person";

const TAVILY_SEARCH_API = "https://api.tavily.com/search";

type TavilySearchResponse = {
  results?: Array<{
    title?: string;
    url?: string;
    content?: string;
    published_date?: string;
  }>;
};

function searchPhrase(query: DiscoveryQuery): string {
  // Send only a short capability-derived query, never the full conversation.
  // Strip contact/financial/health details before calling the provider.
  const stopWords = new Set([
    "a", "an", "the", "i", "me", "my", "need", "want", "looking", "for",
    "find", "get", "someone", "somebody", "who", "that", "can", "could",
    "please", "to", "of", "in", "on", "with", "and", "or", "is", "are",
    "hire", "seeking", "person", "people", "professional", "profile",
  ]);
  const raw = (query.requestedCapabilities ?? [])
    .join(" ")
    .replace(/\b(?:email|phone|address|salary|compensation|password|medical|health)\b/gi, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, " ")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, " ")
    .replace(/[^a-z0-9+#. -]/gi, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 2 && !stopWords.has(term))
    .slice(0, 6)
    .join(" ")
    .trim()
    .slice(0, 120);

  if (!raw) return "";
  const location = query.location?.trim();
  const coarseLocation = location && location.length <= 40 && !/\d|\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|address|house|apartment|flat)\b/i.test(location)
    ? location.replace(/[^a-z0-9, -]/gi, " ").replace(/\s+/g, " ").trim()
    : "";
  return [raw, "professional profile portfolio personal website", coarseLocation]
    .filter(Boolean)
    .join(" ");
}

function safeHttpUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function attribution(url: string, searchedAt: string): SourceAttribution {
  return {
    source: "web_search",
    sourceUrl: url,
    discoveredAt: searchedAt,
    lastCheckedAt: searchedAt,
    freshness: "unknown",
  };
}

const EDITORIAL_TERMS = /\b(?:blog|article|guide|tips|how to|what is|why |best |top |examples?|templates?|checklist|career advice|resume|website builder|portfolio tips|services? page|directory|job board|course|tutorial|review)\b/i;

function isLikelyPersonProfile(
  url: string,
  title: string,
  excerpt: string,
  capabilities: string[],
): boolean {
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const path = parsed.pathname.toLowerCase();
  const text = title + " " + excerpt;

  // Editorial and instructional pages are never people, even when they repeat
  // the requested profession many times.
  if (EDITORIAL_TERMS.test(title) || /\/(?:blog|articles?|guides?|news|resources?|topics?)\//i.test(path)) {
    return false;
  }

  // A profile-specific URL is a strong page-type signal, but the page must
  // still mention the requested role/capability.
  const profileUrl =
    (host === "linkedin.com" && /^\/in\//.test(path)) ||
    (host === "about.me" && path.length > 1) ||
    (host === "wellfound.com" && /^\/(?:u|people)\//.test(path)) ||
    (host === "crunchbase.com" && /^\/person\//.test(path));
  const roleTerms = capabilities.flatMap((capability) =>
    capability.toLowerCase().split(/[^a-z0-9+#]+/).filter((word) => word.length > 2)
  );
  const normalizedText = text.toLowerCase();
  const mentionsRole = roleTerms.length > 0 && roleTerms.some((term) => normalizedText.includes(term));
  if (profileUrl) return mentionsRole;

  // Personal websites need a plausible human-name title and first-person
  // evidence that the page describes that person's own work.
  const words = title.trim().split(/\s+/);
  const genericTitle = /\b(?:engineer|developer|plumber|software|web|portfolio|company|agency|platform|project|site|website|solutions|technology)\b/i;
  const nameLikeTitle = words.length >= 2 && words.length <= 4 &&
    !genericTitle.test(title) &&
    words.every((word) => /^[A-Z][a-z.'-]+$/.test(word));
  const firstPersonOrOwnership = /\b(?:i am|i'm|my experience|my work|my projects|worked as|years of experience|contact me|about me)\b/i.test(excerpt);
  return nameLikeTitle && mentionsRole && firstPersonOrOwnership;
}

function mapResult(
  item: NonNullable<TavilySearchResponse["results"]>[number],
  index: number,
  searchedAt: string,
  capabilities: string[],
): DiscoveredPerson | null {
  const url = safeHttpUrl(item.url);
  const title = item.title?.trim().slice(0, 180);
  if (!url || !title || !item.content?.trim()) return null;

  const excerpt = item.content.trim().replace(/\s+/g, " ").slice(0, 700);
  if (!isLikelyPersonProfile(url, title, excerpt, capabilities)) return null;

  const source = attribution(url, searchedAt);
  const evidence: EvidenceItem[] = [{
    id: `web-search:${Buffer.from(url).toString("base64url").slice(0, 48)}:${index}`,
    kind: "public_profile",
    claim: `A likely individual profile page mentions the requested capability. This is a search-index observation, not independent verification. Excerpt: ${excerpt}`,
    source,
    observedAt: searchedAt,
    epistemicStatus: "claimed",
  }];

  return {
    id: `web-search:${url}`,
    sourceIdentity: {
      externalId: url,
      displayName: title,
      profileUrl: url,
    },
    identity: {
      displayName: title,
      biography: excerpt,
      identityConfidence: "low",
    },
    capabilities: capabilities.map((name) => ({
      name,
      description: "Search relevance only; not independently verified.",
      evidenceIds: evidence.map((entry) => entry.id),
    })),
    portfolioUrls: [url],
    contacts: [],
    evidence,
    permissions: {
      sourceAccess: "allowed",
      // Search-provider terms permit customer-facing commercial use, but
      // the originating publisher's terms and subject's consent are unknown.
      sourceTermsAllowDiscovery: "unknown",
      subjectConsent: "unknown",
      processing: "allowed",
      removalRequested: false,
    },
    attribution: source,
  };
}

export const webSearchConnector: DiscoveryConnector = {
  source: "web_search",

  async search(query: DiscoveryQuery): Promise<ConnectorResult> {
    const searchedAt = new Date().toISOString();
    const apiKey = process.env.TAVILY_API_KEY?.trim();
    if (!apiKey) {
      return {
        source: "web_search",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: ["Set TAVILY_API_KEY to enable public web discovery."],
      };
    }

    const phrase = searchPhrase(query);
    if (!phrase) {
      return {
        source: "web_search",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: ["A capability or role is required for public web discovery. Personal details are not sent to the search provider."],
      };
    }

    try {
      const response = await fetch(TAVILY_SEARCH_API, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: phrase,
          search_depth: "basic",
          max_results: Math.min(20, Math.max(1, query.limit ?? 20)),
          include_answer: false,
          include_raw_content: false,
          include_images: false,
        }),
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Public web search returned HTTP ${response.status}.`);
      }

      const payload = await response.json() as TavilySearchResponse;
      const capabilities = (query.requestedCapabilities ?? []).slice(0, 4);
      const unique = new Map<string, DiscoveredPerson>();

      for (const [index, item] of (payload.results ?? []).entries()) {
        const person = mapResult(item, index, searchedAt, capabilities);
        if (person && !unique.has(person.id)) unique.set(person.id, person);
      }

      const people = [...unique.values()].slice(0, query.limit ?? 3);
      return {
        source: "web_search",
        people,
        searchedAt,
        hasMore: false,
        warnings: [
          "Only likely individual profile pages are returned. Articles, guides, generic portfolio pages and other editorial results are excluded. Identity, capability, availability, publisher terms and subject consent remain unverified; no contact details are extracted.",
        ],
      };
    } catch (error) {
      return {
        source: "web_search",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: [error instanceof Error ? error.message : "Public web discovery failed."],
      };
    }
  },
};
