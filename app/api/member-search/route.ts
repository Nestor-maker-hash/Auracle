import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";
import { searchApprovedSources, getRegisteredDiscoverySources } from "@/lib/discovery/registry";
import { APPROVED_EXTERNAL_DISCOVERY_SOURCES } from "@/lib/discovery/source-policy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type PublicProfileSearchRow = {
  person_id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  location_label: string | null;
  experience_summary: string | null;
  skills: string[] | null;
  interests: string[] | null;
  services: string[] | null;
  products: string[] | null;
  portfolio_url: string | null;
  website_url: string | null;
};
type SearchCriterion = { label: string; terms: string[]; weight: number };
function tieBreak(personId: string) {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(day + ":" + personId).digest("hex").slice(0, 16);
}
function normalize(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9+#.]+/g, " ").trim();
}
function profileText(profile: PublicProfileSearchRow) {
  return normalize([
    profile.display_name, profile.headline, profile.bio, profile.location_label,
    profile.experience_summary, ...(profile.skills ?? []), ...(profile.interests ?? []),
    ...(profile.services ?? []), ...(profile.products ?? []),
    profile.portfolio_url, profile.website_url,
  ].filter(Boolean).join(" "));
}
function hasTerm(text: string, term: string) {
  const needle = normalize(term);
  return Boolean(needle) && (" " + text + " ").includes(" " + needle + " ");
}
function explicitlyUnavailable(text: string, terms: string[]) {
  return terms.some((term) => {
    const needle = normalize(term);
    if (!needle) return false;
    return [
      "do not provide " + needle, "does not provide " + needle, "not offering " + needle,
      "no " + needle + " service", "not a " + needle, "do not do " + needle,
    ].some((phrase) => text.includes(phrase));
  });
}

export async function POST(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const input = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 120) : "";
  const query = typeof input.query === "string" ? input.query.trim().slice(0, 500) : "";
  const rawCriteria = Array.isArray(input.criteria) ? input.criteria : [];
  if (rawCriteria.length > 12) return NextResponse.json({ error: "Use no more than 12 matching criteria." }, { status: 400 });
  const criteria: SearchCriterion[] = [];
  for (const raw of rawCriteria) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const label = typeof item.label === "string" ? item.label.trim().slice(0, 100) : "";
    const terms = Array.isArray(item.terms)
      ? item.terms.filter((term): term is string => typeof term === "string").map((term) => term.trim().slice(0, 100)).filter(Boolean).slice(0, 8)
      : [];
    const weight = typeof item.weight === "number" && Number.isFinite(item.weight) ? Math.min(5, Math.max(0.1, item.weight)) : 1;
    if (label && terms.length) criteria.push({ label, terms, weight });
  }
  if (!name && !query && !criteria.length) {
    return NextResponse.json({ error: "Describe the person, service, product or capability you need." }, { status: 400 });
  }

  // When the AI has not supplied structured criteria, treat the phrase as one
  // broad request rather than inventing a category-specific search path.
  const stopWords = new Set(["a","an","the","i","me","my","need","want","looking","for","find","get","someone","somebody","who","that","can","could","please","to","of","in","on","with","and","or","is","are"]);
  const fallbackTerms = [...new Set(normalize(query).split(" ").filter((term) => term.length > 2 && !stopWords.has(term)))];
  const effectiveCriteria = criteria.length ? criteria : fallbackTerms.length ? [{
    // Keep an unstructured request together as one concept. Scoring its words
    // independently made long requests look artificially irrelevant.
    label: "Overall request relevance",
    terms: [fallbackTerms.join(" ")],
    weight: 1,
  }] : [];
  const admin = createAdminClient();
  const nameNeedle = normalize(name);
  const ranked: Array<{
    profile: PublicProfileSearchRow;
    score: number;
    matchedCriteria: string[];
    unknowns: string[];
    conflicts: string[];
  }> = [];
  let scanned = 0;
  const pageSize = 1000;

  // Scan the complete published directory in stable pages. No fixed directory
  // cap: public-profile search remains comprehensive as the network grows.
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin.from("person_public_profiles")
      .select("person_id,slug,display_name,headline,bio,location_label,experience_summary,skills,interests,services,products,portfolio_url,website_url,is_published")
      .eq("is_published", true)
      .eq("allow_matching", true)
      .order("person_id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) return NextResponse.json({ error: "Unable to search published member profiles." }, { status: 500 });
    const page = (data ?? []) as PublicProfileSearchRow[];
    scanned += page.length;

    for (const profile of page) {
      if (profile.person_id === personId) continue;
      const normalizedName = normalize(profile.display_name ?? "");
      if (nameNeedle && !normalizedName.includes(nameNeedle)) continue;
      const text = profileText(profile);
      const matchedCriteria: string[] = [];
      const unknowns: string[] = [];
      const conflicts: string[] = [];
      let matchedWeight = 0;
      let totalWeight = 0;

      for (const criterion of effectiveCriteria) {
        totalWeight += criterion.weight;
        const exactMatch = criterion.terms.some((term) => hasTerm(text, term));
        const profileTokens = new Set(text.split(/\s+/).filter(Boolean));
        const bestTokenCoverage = Math.max(0, ...criterion.terms.map((term) => {
          const tokens = [...new Set(normalize(term).split(/\s+/).filter((token) => token.length > 1))];
          return tokens.length ? tokens.filter((token) => profileTokens.has(token)).length / tokens.length : 0;
        }));
        // Exact phrase or a meaningful partial overlap can establish relevance.
        // Partial evidence contributes proportionally; it is not treated as full proof.
        const criterionCoverage = exactMatch ? 1 : bestTokenCoverage >= 0.5 ? bestTokenCoverage : 0;
        if (criterionCoverage > 0) {
          matchedCriteria.push(criterion.label);
          matchedWeight += criterion.weight * criterionCoverage;
        } else if (explicitlyUnavailable(text, criterion.terms)) {
          conflicts.push(criterion.label + " is explicitly stated as unavailable");
        } else {
          unknowns.push(criterion.label + " is not established by the published profile");
        }
      }
      if (effectiveCriteria.length && matchedCriteria.length === 0 && !nameNeedle) continue;
      const rawScore = totalWeight ? Math.round((matchedWeight / totalWeight) * 100) : 100;
      const score = rawScore >= 100 && effectiveCriteria.length ? 99 : rawScore;
      ranked.push({ profile, score, matchedCriteria, unknowns, conflicts });
    }
    if (page.length < pageSize) break;
  }

  ranked.sort((a, b) =>
    b.score - a.score ||
    a.unknowns.length - b.unknowns.length ||
    (effectiveCriteria.length
      ? tieBreak(a.profile.person_id).localeCompare(tieBreak(b.profile.person_id))
      : String(a.profile.display_name ?? "").localeCompare(String(b.profile.display_name ?? "")))
  );
  const results = ranked.slice(0, 3).map(({ profile, score, matchedCriteria, unknowns, conflicts }) => ({
    displayName: profile.display_name,
    headline: profile.headline,
    bio: profile.bio,
    location: profile.location_label,
    skills: profile.skills,
    services: profile.services,
    products: profile.products,
    experience: profile.experience_summary,
    publicProfileUrl: "/p/" + profile.slug,
    score,
    matchedCriteria,
    unknowns,
    conflicts,
  }));

  // Search AURACLE members first, then expand to approved public sources.
  // External records remain separately attributed and never become member accounts.
  const externalDiscovery = await searchApprovedSources(
    {
      naturalLanguageRequest: query || name,
      requestedCapabilities: effectiveCriteria.flatMap((criterion) => criterion.terms).slice(0, 5),
      limit: 3,
      includeSources: results.length < 3 ? getRegisteredDiscoverySources() : [],
    },
    { approvedSources: APPROVED_EXTERNAL_DISCOVERY_SOURCES },
  );
  const externalMatches = externalDiscovery.results.flatMap((sourceResult) =>
    sourceResult.people
      .filter((person) =>
        person.permissions.sourceAccess === "allowed" &&
        (person.permissions.sourceTermsAllowDiscovery === "allowed" ||
          (sourceResult.source === "web_search" && person.permissions.sourceTermsAllowDiscovery === "unknown")) &&
        person.permissions.processing === "allowed" &&
        !person.permissions.removalRequested
      )
      .map((person) => ({
        id: person.id,
        displayName: person.identity.displayName ?? person.sourceIdentity.displayName ?? "Public profile",
        profileUrl: person.sourceIdentity.profileUrl,
        source: person.attribution.source,
        sourceUrl: person.attribution.sourceUrl,
        lastCheckedAt: person.attribution.lastCheckedAt,
        freshness: person.attribution.freshness,
        identityConfidence: person.identity.identityConfidence,
        capabilities: person.capabilities.map((capability) => capability.name),
        biography: person.identity.biography ?? null,
        location: person.identity.location ?? null,
        evidence: person.evidence.map((item) => ({
          claim: item.claim,
          kind: item.kind,
          epistemicStatus: item.epistemicStatus,
          sourceUrl: item.source.sourceUrl,
          observedAt: item.observedAt,
        })),
        contacts: person.contacts
          .filter((contact) => contact.publicListing === "allowed" && contact.contactPermission === "allowed")
          .map((contact) => ({
            channel: contact.channel,
            value: contact.value,
            sourceUrl: contact.source.sourceUrl,
          })),
        connectionAvailable: false,
        label: sourceResult.source === "web_search" ? "Unverified public-web lead" : "External public source",
      }))
  ).slice(0, Math.max(0, 3 - results.length));

  return NextResponse.json({
    results,
    externalMatches,
    externalDiscovery: {
      searchedSources: externalDiscovery.results.map((item) => item.source),
      skippedSources: externalDiscovery.skippedSources,
      warnings: externalDiscovery.results.flatMap((item) => item.warnings),
    },
    searchedPublishedProfiles: scanned,
    matchingPublishedProfiles: ranked.length,
    searchType: "published_profile_request_match",
    criteria: effectiveCriteria,
  });
}
