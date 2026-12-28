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

function mapResult(
  item: NonNullable<TavilySearchResponse["results"]>[number],
  index: number,
  searchedAt: string,
  capabilities: string[],
): DiscoveredPerson | null {
  const url = safeHttpUrl(item.url);
  const title = item.title?.trim().slice(0, 180);
  if (!url || !title || !item.content?.trim()) return null;

  const source = attribution(url, searchedAt);
  const excerpt = item.content.trim().replace(/\s+/g, " ").slice(0, 700);
  const evidence: EvidenceItem[] = [{
    id: `web-search:${Buffer.from(url).toString("base64url").slice(0, 48)}:${index}`,
    kind: "public_profile",
    claim: `A public web search result associates this page with the requested capability. Search excerpt: ${excerpt}`,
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
          "These are possible people or professional pages found by a public search index, not verified identities. The publisher's terms and the person's consent are unknown. Review each source before relying on it; no contact details are extracted.",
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
