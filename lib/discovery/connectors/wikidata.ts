import type {
  ConnectorResult,
  DiscoveredPerson,
  DiscoveryConnector,
  DiscoveryQuery,
  EvidenceItem,
  SourceAttribution,
} from "../contracts/person";

const WIKIDATA_SEARCH_API = "https://www.wikidata.org/w/api.php";
const WIKIDATA_SPARQL_API = "https://query-next.wikidata.org/sparql";

type EntitySearchResponse = {
  search?: Array<{
    id: string;
    label: string;
    description?: string;
  }>;
};

type SparqlBinding = {
  person: { value: string };
  personLabel?: { value: string };
  description?: { value: string };
  occupationLabel?: { value: string };
  website?: { value: string };
};

type SparqlResponse = {
  results?: { bindings?: SparqlBinding[] };
};

function userAgent(): string | null {
  const contact = process.env.AURACLE_CONTACT_EMAIL?.trim();
  return contact ? `Auracle/0.1 (mailto:${contact})` : null;
}

function searchPhrase(query: DiscoveryQuery): string {
  // Search Wikidata for one occupation at a time. Combining the full request
  // with skills, hours and location produces noisy entity-search queries.
  const explicitRole = query.requestedCapabilities?.find((value) => value.trim());
  const summaryRole = query.naturalLanguageRequest.match(
    /(?:looking for|need|seeking|find(?: me)?|hire(?: me)?)\s+(?:a|an)\s+(.+?)(?=\s+(?:who|with|to|for)\b|[,.;]|$)/i,
  )?.[1];
  const raw = (explicitRole ?? summaryRole ?? "")
    .replace(/^[a-z_]+\s*:\s*/i, "")
    .replace(/^(?:beginner|entry[- ]level|junior|senior|experienced)\s+/i, "")
    .replace(/\s+(?:part[- ]time|full[- ]time|remote|worldwide).*$/i, "")
    .trim();

  const stopWords = new Set(["a", "an", "the", "person", "people", "someone"]);
  return [...new Set(
    raw.normalize("NFKD")
      .replace(/[^a-z0-9+#. -]/gi, " ")
      .toLowerCase()
      .split(/\s+/)
      .filter((term) => term.length > 1 && !stopWords.has(term)),
  )].join(" ").slice(0, 80);
}

async function searchEntities(
  phrase: string,
  agent: string,
): Promise<EntitySearchResponse> {
  const params = new URLSearchParams({
    action: "wbsearchentities",
    search: phrase,
    language: "en",
    uselang: "en",
    type: "item",
    limit: "8",
    format: "json",
  });

  const response = await fetch(`${WIKIDATA_SEARCH_API}?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": agent,
    },
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Wikidata entity search returned HTTP ${response.status}.`);
  }

  return response.json() as Promise<EntitySearchResponse>;
}

async function searchPeople(
  occupationIds: string[],
  limit: number,
  agent: string,
): Promise<SparqlResponse> {
  const safeIds = occupationIds.filter((id) => /^Q\d+$/.test(id));
  if (!safeIds.length) return { results: { bindings: [] } };

  const values = safeIds.map((id) => `wd:${id}`).join(" ");
  const sparql = `
    SELECT ?person ?personLabel ?description ?occupationLabel ?website WHERE {
      VALUES ?occupation { ${values} }
      ?person wdt:P31 wd:Q5 ;
              wdt:P106 ?occupation .
      OPTIONAL {
        ?person schema:description ?description .
        FILTER(LANG(?description) = "en")
      }
      OPTIONAL { ?person wdt:P856 ?website . }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    LIMIT ${Math.min(20, Math.max(1, limit))}
  `;

  const response = await fetch(WIKIDATA_SPARQL_API, {
    method: "POST",
    headers: {
      Accept: "application/sparql-results+json",
      "Content-Type": "application/sparql-query",
      "User-Agent": agent,
    },
    body: sparql,
    signal: AbortSignal.timeout(18000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Wikidata Query Service returned HTTP ${response.status}.`);
  }

  return response.json() as Promise<SparqlResponse>;
}

function sourceAttribution(
  itemUrl: string,
  recordId: string,
  searchedAt: string,
): SourceAttribution {
  return {
    source: "wikidata",
    sourceUrl: itemUrl,
    sourceRecordId: recordId,
    discoveredAt: searchedAt,
    lastCheckedAt: searchedAt,
    freshness: "unknown",
  };
}

function mapPerson(
  binding: SparqlBinding,
  searchedAt: string,
): DiscoveredPerson | null {
  const recordId = binding.person.value.split("/").pop() ?? "";
  const displayName = binding.personLabel?.value?.trim();
  const occupation = binding.occupationLabel?.value?.trim();
  // A Wikidata item identifier is not a usable person match. Require a named
  // human record and an explicit occupation label before exposing the result.
  if (!/^Q\d+$/.test(recordId) || !displayName || /^Q\d+$/i.test(displayName) || !occupation) return null;

  const profileUrl = `https://www.wikidata.org/wiki/${recordId}`;
  const attribution = sourceAttribution(profileUrl, recordId, searchedAt);
  const evidence: EvidenceItem[] = occupation ? [{
    id: `wikidata:${recordId}:occupation:${occupation.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    kind: "public_document",
    claim: `Wikidata lists this person with the occupation: ${occupation}.`,
    source: attribution,
    observedAt: searchedAt,
    epistemicStatus: "claimed",
  }] : [];

  const website = binding.website?.value;
  const safeWebsite = (() => {
    if (!website) return undefined;
    try {
      const parsed = new URL(website);
      return parsed.protocol === "https:" || parsed.protocol === "http:"
        ? parsed.toString()
        : undefined;
    } catch {
      return undefined;
    }
  })();

  return {
    id: `wikidata:${recordId}`,
    sourceIdentity: {
      externalId: recordId,
      displayName,
      profileUrl,
    },
    identity: {
      displayName,
      biography: binding.description?.value,
      identityConfidence: "low",
    },
    capabilities: occupation ? [{
      name: occupation,
      description: "Occupation recorded in the public Wikidata item.",
      evidenceIds: evidence.map((item) => item.id),
    }] : [],
    portfolioUrls: safeWebsite ? [safeWebsite] : [],
    contacts: safeWebsite ? [{
      channel: "website",
      value: safeWebsite,
      publicListing: "allowed",
      contactPermission: "unknown",
      source: attribution,
      verified: false,
    }] : [],
    evidence,
    permissions: {
      sourceAccess: "allowed",
      sourceTermsAllowDiscovery: "allowed",
      subjectConsent: "unknown",
      processing: "allowed",
      removalRequested: false,
    },
    attribution,
  };
}

export const wikidataConnector: DiscoveryConnector = {
  source: "wikidata",

  async search(query: DiscoveryQuery): Promise<ConnectorResult> {
    const searchedAt = new Date().toISOString();
    const agent = userAgent();

    if (!agent) {
      return {
        source: "wikidata",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: [
          "Set AURACLE_CONTACT_EMAIL so Wikidata requests identify the application and provide a contact route.",
        ],
      };
    }

    const phrase = searchPhrase(query);
    if (!phrase) {
      return {
        source: "wikidata",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: ["A meaningful occupation or capability is required for Wikidata discovery."],
      };
    }

    try {
      const entities = await searchEntities(phrase, agent);
      const occupations = (entities.search ?? [])
        .filter((item) => /^Q\d+$/.test(item.id))
        .slice(0, 5);

      if (!occupations.length) {
        return {
          source: "wikidata",
          people: [],
          searchedAt,
          hasMore: false,
          warnings: ["Wikidata did not identify a matching occupation or capability item."],
        };
      }

      const peopleResponse = await searchPeople(
        occupations.map((item) => item.id),
        Math.min(20, Math.max(10, (query.limit ?? 20) * 2)),
        agent,
      );
      const uniquePeople = new Map<string, DiscoveredPerson>();
      for (const binding of peopleResponse.results?.bindings ?? []) {
        const person = mapPerson(binding, searchedAt);
        if (person && !uniquePeople.has(person.id)) uniquePeople.set(person.id, person);
      }
      const people = [...uniquePeople.values()].slice(0, query.limit ?? 20);

      return {
        source: "wikidata",
        people,
        searchedAt,
        hasMore: false,
        warnings: people.length
          ? ["Wikidata contains structured public knowledge, not a complete professional directory. Results may be sparse and should be independently checked."]
          : ["No matching public person records were found in Wikidata."],
      };
    } catch (error) {
      return {
        source: "wikidata",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: [
          error instanceof Error ? error.message : "Wikidata discovery failed.",
        ],
      };
    }
  },
};
