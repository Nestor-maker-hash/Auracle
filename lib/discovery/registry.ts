import type {
  ConnectorResult,
  DiscoveryConnector,
  DiscoveryQuery,
  DiscoverySource,
} from "./contracts/person";
import { githubConnector } from "./connectors/github";
import { wikidataConnector } from "./connectors/wikidata";
import { webSearchConnector } from "./connectors/web-search";

export interface DiscoverySourcePolicy {
  /**
   * Sources approved by a server-controlled policy after reviewing the
   * source's terms, permitted purposes, privacy requirements and retention
   * obligations. Never populate this from client input.
   */
  approvedSources: readonly DiscoverySource[];
}

export interface SkippedDiscoverySource {
  source: DiscoverySource;
  reason: "not_requested" | "not_approved" | "connector_unavailable";
}

export interface DiscoveryRegistryResult {
  results: ConnectorResult[];
  skippedSources: SkippedDiscoverySource[];
}

/**
 * Registration makes an adapter available to the application; it does NOT
 * authorize searches. Execution requires both an explicit query selection
 * and server-side source approval.
 *
 * GitHub is intentionally registered but not approved by default. Review its
 * current terms and the exact intended use before adding it to an
 * approvedSources policy.
 */
const connectors = new Map<DiscoverySource, DiscoveryConnector>();

function register(connector: DiscoveryConnector): void {
  if (connectors.has(connector.source)) {
    throw new Error(`A discovery connector is already registered for "${connector.source}".`);
  }

  connectors.set(connector.source, connector);
}

register(githubConnector);
register(webSearchConnector);
register(wikidataConnector);

export function getDiscoveryConnector(
  source: DiscoverySource,
): DiscoveryConnector | undefined {
  return connectors.get(source);
}

export function getRegisteredDiscoverySources(): DiscoverySource[] {
  return [...connectors.keys()];
}

/**
 * Runs only explicitly requested sources that are also approved by trusted,
 * server-side policy. Missing includeSources or an empty approval list fails
 * closed and performs no external requests.
 */
export async function searchApprovedSources(
  query: DiscoveryQuery,
  policy: DiscoverySourcePolicy,
): Promise<DiscoveryRegistryResult> {
  const requestedSources = [...new Set(query.includeSources ?? [])];
  const approvedSources = new Set(policy.approvedSources);
  const skippedSources: SkippedDiscoverySource[] = [];
  const selected: DiscoveryConnector[] = [];

  for (const source of requestedSources) {
    if (!approvedSources.has(source)) {
      skippedSources.push({ source, reason: "not_approved" });
      continue;
    }

    const connector = connectors.get(source);
    if (!connector) {
      skippedSources.push({ source, reason: "connector_unavailable" });
      continue;
    }

    selected.push(connector);
  }

  const settled = await Promise.allSettled(
    selected.map((connector) =>
      connector.search({
        ...query,
        includeSources: [connector.source],
      }),
    ),
  );

  const results: ConnectorResult[] = [];

  settled.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") {
      results.push(outcome.value);
      return;
    }

    const source = selected[index].source;
    results.push({
      source,
      people: [],
      searchedAt: new Date().toISOString(),
      hasMore: false,
      warnings: [
        `The ${source} connector failed: ${outcome.reason instanceof Error ? outcome.reason.message : "unknown error"}`,
      ],
    });
  });

  return { results, skippedSources };
}
