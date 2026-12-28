import type { DiscoverySource } from "./contracts/person";

/**
 * Explicit server-side allowlist for external discovery.
 *
 * Wikidata structured data is CC0. Tavily's published terms permit
 * customer-facing commercial applications and retention of search outputs.
 * The web-search connector sends capability terms only, requests snippets
 * without raw page content, and does not infer contact permission. Publisher
 * terms and subject consent remain unknown and require per-result review.
 *
 * Never derive this list from request data or a client-controlled setting.
 * GitHub remains excluded pending review of its API terms for recruiting use.
 */
export const APPROVED_EXTERNAL_DISCOVERY_SOURCES: readonly DiscoverySource[] = [
  "wikidata",
  "web_search",
];
