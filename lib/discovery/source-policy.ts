import type { DiscoverySource } from "./contracts/person";

/**
 * Explicit server-side allowlist for external discovery.
 *
 * Keep empty until each provider's current terms and Auracle's intended
 * discovery/processing purpose have been reviewed and approved. Never derive
 * this list from request data or a client-controlled environment variable.
 *
 * Wikidata structured data is CC0. Its public endpoint is queried narrowly,
 * with an identifiable User-Agent and contact email. GitHub remains excluded
 * pending review of its API terms for recruiting-related discovery.
 */
export const APPROVED_EXTERNAL_DISCOVERY_SOURCES: readonly DiscoverySource[] = ["wikidata"];
