export type DiscoverySource =
  | "auracle"
  | "public_website"
  | "portfolio"
  | "github"
  | "wikidata"
  | "web_search"
  | "public_directory"
  | "openai"
  | "anthropic";

export type FreshnessStatus =
  | "current"
  | "stale"
  | "unknown";

export type EvidenceKind =
  | "self_reported"
  | "public_profile"
  | "public_project"
  | "public_document"
  | "independently_verified";

export type PermissionStatus =
  | "allowed"
  | "not_allowed"
  | "unknown"
  | "revoked";

export type ContactChannel =
  | "email"
  | "phone"
  | "website"
  | "linkedin"
  | "github"
  | "portfolio"
  | "contact_form"
  | "other";

export interface SourceAttribution {
  source: DiscoverySource;
  sourceUrl: string;
  sourceRecordId?: string;
  discoveredAt: string;
  lastCheckedAt: string;
  freshness: FreshnessStatus;
}

export interface EvidenceItem {
  id: string;
  kind: EvidenceKind;
  claim: string;
  source: SourceAttribution;
  observedAt: string;
  epistemicStatus: "claimed" | "inferred" | "demonstrated" | "verified";
}

export interface ContactMethod {
  channel: ContactChannel;
  value: string;
  publicListing: PermissionStatus;
  contactPermission: PermissionStatus;
  source: SourceAttribution;
  verified: boolean;
}

export interface DiscoveredPerson {
  id: string;
  sourceIdentity: {
    externalId: string;
    username?: string;
    displayName?: string;
    profileUrl: string;
  };
  identity: {
    displayName?: string;
    biography?: string;
    location?: string;
    identityConfidence: "low" | "medium" | "high";
  };
  capabilities: Array<{
    name: string;
    description?: string;
    evidenceIds: string[];
  }>;
  interests?: string[];
  portfolioUrls: string[];
  contacts: ContactMethod[];
  evidence: EvidenceItem[];
  permissions: {
    sourceAccess: PermissionStatus;
    sourceTermsAllowDiscovery: PermissionStatus;
    subjectConsent: PermissionStatus;
    processing: PermissionStatus;
    removalRequested: boolean;
  };
  attribution: SourceAttribution;
}

export interface DiscoveryQuery {
  naturalLanguageRequest: string;
  requestedCapabilities?: string[];
  location?: string;
  limit?: number;
  includeSources?: DiscoverySource[];
}

export interface ConnectorResult {
  source: DiscoverySource;
  people: DiscoveredPerson[];
  searchedAt: string;
  hasMore: boolean;
  nextCursor?: string;
  warnings: string[];
}

export interface DiscoveryConnector {
  readonly source: DiscoverySource;
  search(query: DiscoveryQuery): Promise<ConnectorResult>;
}
