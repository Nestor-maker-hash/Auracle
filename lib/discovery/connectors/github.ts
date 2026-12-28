import type {
  ConnectorResult,
  ContactMethod,
  DiscoveredPerson,
  DiscoveryConnector,
  DiscoveryQuery,
  EvidenceItem,
  SourceAttribution,
} from "../contracts/person";

const API = "https://api.github.com";

type GitHubUser = {
  id: number;
  node_id: string;
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  html_url: string;
  blog: string | null;
  email: string | null;
  updated_at: string;
};

type GitHubRepo = {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  topics?: string[];
  fork: boolean;
  pushed_at: string | null;
};

type GitHubSearchResponse = {
  items: GitHubUser[];
  total_count: number;
};

async function githubFetch<T>(url: string): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`GitHub API returned ${response.status}`);
  }

  return response.json() as Promise<T>;
}

function cleanPublicUrl(value: string | null): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(
      value.startsWith("http") ? value : `https://${value}`,
    );

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function searchTerms(query: DiscoveryQuery): string {
  const stopWords = new Set([
    "find", "someone", "somebody", "looking", "need", "want",
    "with", "who", "can", "could", "please", "the", "for",
    "and", "that", "from", "their", "they", "person",
  ]);

  const input = [
    ...(query.requestedCapabilities ?? []),
    query.naturalLanguageRequest,
  ].join(" ");

  const terms = [...new Set(
    input.toLowerCase()
      .replace(/[^a-z0-9+#. ]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word)),
  )];

  return terms.join(" ").slice(0, 180);
}

function attribution(
  url: string,
  discoveredAt: string,
  updatedAt?: string,
): SourceAttribution {
  const checkedAt = new Date().toISOString();

  const updatedTime = updatedAt ? Date.parse(updatedAt) : NaN;
  const ageDays = Number.isFinite(updatedTime)
    ? (Date.now() - updatedTime) / 86400000
    : Infinity;

  return {
    source: "github",
    sourceUrl: url,
    discoveredAt,
    lastCheckedAt: checkedAt,
    freshness: ageDays <= 90 ? "current" : "stale",
  };
}

async function discoverUser(
  user: GitHubUser,
  discoveredAt: string,
): Promise<DiscoveredPerson> {
  const profile = await githubFetch<GitHubUser>(
    `${API}/users/${encodeURIComponent(user.login)}`,
  );

  const repos = await githubFetch<GitHubRepo[]>(
    `${API}/users/${encodeURIComponent(profile.login)}/repos?sort=updated&per_page=8`,
  );

  const evidence: EvidenceItem[] = [];
  const capabilities = new Map<string, string[]>();
  const portfolioUrls: string[] = [];

  if (profile.bio) {
    evidence.push({
      id: `github:${profile.node_id}:bio`,
      kind: "public_profile",
      claim: profile.bio,
      source: attribution(profile.html_url, discoveredAt, profile.updated_at),
      observedAt: discoveredAt,
      epistemicStatus: "claimed",
    });
  }

  for (const repo of repos) {
    if (repo.fork) continue;

    const source = attribution(
      repo.html_url,
      discoveredAt,
      repo.pushed_at ?? undefined,
    );

    const projectEvidence: EvidenceItem = {
      id: `github:${repo.id}:project`,
      kind: "public_project",
      claim: [
        repo.name,
        repo.description,
        repo.language,
        ...(repo.topics ?? []),
      ].filter(Boolean).join(" — "),
      source,
      observedAt: discoveredAt,
      epistemicStatus: "demonstrated",
    };

    evidence.push(projectEvidence);

    const labels = [
      repo.language,
      ...(repo.topics ?? []),
    ].filter((value): value is string => Boolean(value));

    for (const label of labels) {
      const ids = capabilities.get(label) ?? [];
      ids.push(projectEvidence.id);
      capabilities.set(label, ids);
    }

    if (portfolioUrls.length < 8) {
      portfolioUrls.push(repo.html_url);
    }
  }

  const contacts: ContactMethod[] = [];

  if (profile.email) {
    contacts.push({
      channel: "email",
      value: profile.email,
      publicListing: "allowed",
      contactPermission: "allowed",
      source: attribution(profile.html_url, discoveredAt, profile.updated_at),
      verified: false,
    });
  }

  const website = cleanPublicUrl(profile.blog);

  if (website) {
    contacts.push({
      channel: "website",
      value: website,
      publicListing: "allowed",
      contactPermission: "allowed",
      source: attribution(profile.html_url, discoveredAt, profile.updated_at),
      verified: false,
    });
    portfolioUrls.push(website);
  }

  contacts.push({
    channel: "github",
    value: profile.html_url,
    publicListing: "allowed",
    contactPermission: "allowed",
    source: attribution(profile.html_url, discoveredAt, profile.updated_at),
    verified: false,
  });

  return {
    id: `github:${profile.node_id}`,
    sourceIdentity: {
      externalId: profile.node_id,
      username: profile.login,
      displayName: profile.name ?? undefined,
      profileUrl: profile.html_url,
    },
    identity: {
      displayName: profile.name ?? profile.login,
      biography: profile.bio ?? undefined,
      location: profile.location ?? undefined,
      identityConfidence: "medium",
    },
    capabilities: [...capabilities.entries()].map(([name, evidenceIds]) => ({
      name,
      evidenceIds,
    })),
    portfolioUrls: [...new Set(portfolioUrls)],
    contacts,
    evidence,
    permissions: {
      sourceAccess: "allowed",
      sourceTermsAllowDiscovery: "unknown",
      subjectConsent: "unknown",
      processing: "unknown",
      removalRequested: false,
    },
    attribution: attribution(profile.html_url, discoveredAt, profile.updated_at),
  };
}

export const githubConnector: DiscoveryConnector = {
  source: "github",

  async search(query: DiscoveryQuery): Promise<ConnectorResult> {
    const searchedAt = new Date().toISOString();
    const terms = searchTerms(query);

    if (!terms) {
      return {
        source: "github",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: ["A meaningful search phrase or capability is required."],
      };
    }

    const githubQuery = `${terms} in:login,fullname,bio type:user`;

    const params = new URLSearchParams({
      q: githubQuery,
      per_page: String(Math.min(20, Math.max(1, query.limit ?? 10))),
      sort: "best-match",
    });

    try {
      const result = await githubFetch<GitHubSearchResponse>(
        `${API}/search/users?${params.toString()}`,
      );

      const discovered = await Promise.allSettled(
        result.items.map((user) => discoverUser(user, searchedAt)),
      );

      const people: DiscoveredPerson[] = [];
      const warnings: string[] = [];

      for (const item of discovered) {
        if (item.status === "fulfilled") {
          people.push(item.value);
        } else {
          warnings.push("Some public GitHub profiles could not be fully retrieved.");
        }
      }

      return {
        source: "github",
        people,
        searchedAt,
        hasMore: result.total_count > result.items.length,
        warnings: [...new Set(warnings)],
      };
    } catch (error) {
      return {
        source: "github",
        people: [],
        searchedAt,
        hasMore: false,
        warnings: [
          error instanceof Error
            ? error.message
            : "GitHub discovery failed.",
        ],
      };
    }
  },
};
