import type { DiscoverySource } from "./contracts/person";

/**
 * Explicit server-side allowlist for external discovery.
 *
 * Wikidata structured data is CC0 and supports commercial reuse. The connector
 * performs narrow, rate-conscious queries and identifies itself with a
 * contactable User-Agent. Public data can still implicate privacy/personality
 * rights, so Auracle exposes attribution and correction/removal handling must
 * be provided before production rollout.
 *
 * Never derive this list from request data or a client-controlled setting.
 * GitHub remains excluded pending review of its API terms for recruiting use.
 */
export const APPROVED_EXTERNAL_DISCOVERY_SOURCES: readonly DiscoverySource[] = ["wikidata"];
