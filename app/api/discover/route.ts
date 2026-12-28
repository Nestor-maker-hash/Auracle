import { NextResponse, type NextRequest } from "next/server";
import { randomInt } from "node:crypto";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";
import { scoreCandidateMatch } from "@/lib/matching/score-candidate";
import { searchApprovedSources, getRegisteredDiscoverySources } from "@/lib/discovery/registry";
import { APPROVED_EXTERNAL_DISCOVERY_SOURCES } from "@/lib/discovery/source-policy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type FactRow = {
  person_id: string;
  fact_key: string;
  fact_value: unknown;
  observed_at: string;
  expires_at: string | null;
};
type PublicProfileRow = {
  person_id: string;
  skills: string[]; interests: string[]; languages: string[];
  services: string[]; products: string[]; work_preferences: string[];
  experience_level: string; experience_summary: string; availability: string; bio: string; headline: string;
};

function textValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(textValue).join(" ");
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(textValue).join(" ");
  return "";
}

export async function POST(request: NextRequest) {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const opportunityId = typeof body === "object" && body !== null && "opportunityId" in body
    ? String((body as { opportunityId: unknown }).opportunityId) : "";
  if (!/^[0-9a-f-]{36}$/i.test(opportunityId)) {
    return NextResponse.json({ error: "A valid opportunity is required." }, { status: 400 });
  }

  const { data: opportunity } = await supabase.from("opportunity_drafts")
    .select("id,intent_type,summary,requirements,unknowns,status,location_mode,weekly_hours")
    .eq("id", opportunityId)
    .eq("person_id", personId)
    .maybeSingle();
  if (!opportunity) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
  if (!["draft_ready", "owner_confirmed"].includes(opportunity.status)) {
    return NextResponse.json({
      error: "Review and confirm this opportunity draft before searching for people.",
      code: "OPPORTUNITY_NOT_READY",
    }, { status: 409 });
  }

  const admin = createAdminClient();
  const [factsResult, profilesResult] = await Promise.all([
    admin.from("person_fact_records")
      .select("person_id,fact_key,fact_value,observed_at,expires_at")
      .eq("discoverable", true)
      .eq("status", "confirmed")
      .eq("purpose", "opportunity_matching")
      .neq("person_id", personId)
      .in("epistemic_status", ["user_confirmed", "independently_verified"])
      .order("observed_at", { ascending: false })
      .limit(3000),
    admin.from("person_public_profiles")
      .select("person_id,skills,interests,languages,services,products,work_preferences,experience_level,experience_summary,availability,bio,headline")
      .eq("is_published", true)
      .eq("allow_matching", true)
      .neq("person_id", personId)
      .limit(3000),
  ]);
  if (factsResult.error || profilesResult.error) {
    return NextResponse.json({ error: "Unable to search eligible person intelligence." }, { status: 500 });
  }

  const now = Date.now();
  const grouped = new Map<string, Map<string, string>>();
  for (const row of (factsResult.data ?? []) as FactRow[]) {
    if (row.expires_at && new Date(row.expires_at).getTime() <= now) continue;
    if (!grouped.has(row.person_id)) grouped.set(row.person_id, new Map());
    const candidateFacts = grouped.get(row.person_id)!;
    if (!candidateFacts.has(row.fact_key)) candidateFacts.set(row.fact_key, textValue(row.fact_value).slice(0, 2000));
  }

  // Public profile details are usable only when the owner has published the profile
  // AND separately opted into AURACLE matching. Confirmed private intelligence wins.
  for (const profile of (profilesResult.data ?? []) as PublicProfileRow[]) {
    if (!grouped.has(profile.person_id)) grouped.set(profile.person_id, new Map());
    const candidateFacts = grouped.get(profile.person_id)!;
    const profileValues: Record<string, unknown> = {
      skills: profile.skills, interests: profile.interests, languages: profile.languages,
      services_offered: profile.services, product_categories: profile.products,
      work_preferences: profile.work_preferences, experience_level: profile.experience_level,
      availability: profile.availability, professional_summary: profile.experience_summary || profile.bio,
    };
    for (const [key, value] of Object.entries(profileValues)) {
      if (!candidateFacts.has(key) && textValue(value).trim()) {
        candidateFacts.set(key, textValue(value).slice(0, 2000));
      }
    }
  }

  const requirements = opportunity.requirements && typeof opportunity.requirements === "object"
    ? opportunity.requirements as Record<string, unknown> : {};
  const scored: Array<{ personId: string; score: number; reasons: string[]; unknowns: string[]; breakdown: Array<{key:string;label:string;weight:number;status:"match"|"unknown"|"conflict";explanation:string}> }> = [];
  for (const [candidateId, candidateFacts] of grouped) {
    const result = scoreCandidateMatch(
      requirements,
      opportunity.summary,
      candidateFacts,
      opportunity.weekly_hours,
      opportunity.location_mode,
    );
    // Keep candidates with at least one supported match. Unknown criteria remain
    // visible as partial evidence rather than being treated as a hard mismatch.
    if (result.score > 0 && result.reasons.length) {
      scored.push({ personId: candidateId, ...result });
    }
  }

  // External discovery uses the same opportunity request and scoring engine,
  // but remains separate from member records: external identities do not have
  // Auracle person IDs and must not be written into member-only match tables.
  // External occupation search must receive a concise role, not the entire
  // opportunity requirements blob (skills, hours and work mode confuse
  // Wikidata's occupation lookup).
  const roleFromRequirements = [
    "candidate_role", "required_role", "role", "occupation",
    "job_title", "profession", "target_role",
  ].map((key) => requirements[key])
    .find((value): value is string => typeof value === "string" && Boolean(value.trim()));
  const roleFromSummary = opportunity.summary.match(
    /(?:looking for|need|seeking|find(?: me)?|hire(?: me)?)\s+(?:a|an)\s+(.+?)(?=\s+(?:who|with|to|for)\b|[,.;]|$)/i,
  )?.[1]?.trim();
  const externalRole = (roleFromRequirements ?? roleFromSummary ?? "")
    .replace(/^(?:beginner|entry[- ]level|junior|senior|experienced)\s+/i, "")
    .replace(/\s+(?:part[- ]time|full[- ]time|remote|worldwide).*$/i, "")
    .trim();

  const externalDiscovery = await searchApprovedSources(
    {
      naturalLanguageRequest: opportunity.summary,
      requestedCapabilities: externalRole ? [externalRole] : [],
      location: typeof requirements.location === "string" ? requirements.location : undefined,
      limit: 20,
      includeSources: getRegisteredDiscoverySources(),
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
      .map((person) => {
        const externalFacts = new Map<string, string>();
        externalFacts.set(
          "skills",
          person.capabilities.map((capability) => capability.name).join(", "),
        );
        externalFacts.set("professional_summary", person.identity.biography ?? "");
        externalFacts.set("role", person.capabilities.map((capability) => capability.name).join(", "));
        externalFacts.set("location_preference", person.identity.location ?? "");
        const match = scoreCandidateMatch(
          requirements,
          opportunity.summary,
          externalFacts,
          opportunity.weekly_hours,
          opportunity.location_mode,
        );
        const permittedContacts = person.contacts
          .filter((contact) =>
            contact.publicListing === "allowed" &&
            contact.contactPermission === "allowed"
          )
          .map((contact) => ({
            channel: contact.channel,
            value: contact.value,
            sourceUrl: contact.source.sourceUrl,
          }));

        return {
          id: person.id,
          displayName: person.identity.displayName ?? person.sourceIdentity.displayName ?? "Public profile",
          profileUrl: person.sourceIdentity.profileUrl,
          source: person.attribution.source,
          sourceUrl: person.attribution.sourceUrl,
          lastCheckedAt: person.attribution.lastCheckedAt,
          freshness: person.attribution.freshness,
          identityConfidence: person.identity.identityConfidence,
          score: match.score,
          reasons: match.reasons,
          unknowns: match.unknowns,
          evidence: person.evidence.map((item) => ({
            claim: item.claim,
            kind: item.kind,
            epistemicStatus: item.epistemicStatus,
            sourceUrl: item.source.sourceUrl,
            observedAt: item.observedAt,
          })),
          contacts: permittedContacts,
          connectionAvailable: false,
        };
      })
      .filter((person) => person.score > 0 && person.reasons.length > 0)
  );

  const since = new Date(now - 90 * 24 * 60 * 60 * 1000).toISOString();
  const candidateIds = scored.map((item) => item.personId);
  const [exposureResult, priorRequestsResult] = candidateIds.length ? await Promise.all([
    admin.from("opportunity_match_exposures")
      .select("candidate_person_id,exposure_type")
      .in("candidate_person_id", candidateIds)
      .gte("exposed_at", since),
    admin.from("message_requests")
      .select("recipient_person_id,status")
      .eq("opportunity_id", opportunityId)
      .eq("sender_person_id", personId)
      .in("recipient_person_id", candidateIds),
  ]) : [{ data: [], error: null }, { data: [], error: null }];

  const exposureCounts = new Map<string, { shown: number; requested: number }>();
  for (const row of exposureResult.data ?? []) {
    const count = exposureCounts.get(row.candidate_person_id) ?? { shown: 0, requested: 0 };
    if (row.exposure_type === "shown") count.shown += 1;
    if (row.exposure_type === "message_requested") count.requested += 1;
    exposureCounts.set(row.candidate_person_id, count);
  }
  const priorRequests = priorRequestsResult.data ?? [];
  const contactStatusByPerson = new Map<string, string>();
  for (const row of priorRequests) {
    // Prefer the most consequential existing relationship when historical rows exist.
    const current = contactStatusByPerson.get(row.recipient_person_id);
    const priority: Record<string, number> = { accepted: 3, pending: 2, declined: 1 };
    if (!current || (priority[row.status] ?? 0) > (priority[current] ?? 0)) {
      contactStatusByPerson.set(row.recipient_person_id, row.status);
    }
  }
  const alreadyRequested = new Set(priorRequests.map((row) => row.recipient_person_id));
  const priorContactSummary = {
    previouslyContacted: alreadyRequested.size,
    acceptedContacts: priorRequests.filter((row) => row.status === "accepted").length,
    pendingContacts: priorRequests.filter((row) => row.status === "pending").length,
    declinedContacts: priorRequests.filter((row) => row.status === "declined").length,
  };
  // Contact history is metadata, not an eligibility exclusion. Keep every eligible
  // person in the ranked pool; the request API still prevents duplicate requests.
  const ranked = scored
    .map((item) => {
      const exposure = exposureCounts.get(item.personId) ?? { shown: 0, requested: 0 };
      const penalty = Math.min(30, exposure.shown * 3 + exposure.requested * 6);
      return {
        ...item,
        contactStatus: contactStatusByPerson.get(item.personId) ?? "not_contacted",
        fairnessAdjustment: -penalty,
        adjustedScore: Math.max(0, item.score - penalty),
      };
    })
    .sort((a, b) => b.adjustedScore - a.adjustedScore);

  // Randomise equal adjusted-score cohorts so the same profile is not always
  // first merely because of insertion order or a secondary score.
  for (let start = 0; start < ranked.length;) {
    let end = start + 1;
    while (end < ranked.length && ranked[end].adjustedScore === ranked[start].adjustedScore) end += 1;
    for (let i = end - 1; i > start; i -= 1) {
      const j = start + randomInt(i - start + 1);
      [ranked[i], ranked[j]] = [ranked[j], ranked[i]];
    }
    start = end;
  }
  const eligibleCount = ranked.length;
  // Return up to 20 eligible matches; keep the full ranked pool for fairness accounting.
  ranked.splice(20);

  const { data: run, error: runError } = await admin.from("opportunity_match_runs")
    .insert({
      requester_person_id: personId,
      opportunity_id: opportunityId,
      criteria_snapshot: {
        intent_type: opportunity.intent_type,
        requirements,
        location_mode: opportunity.location_mode,
        weekly_hours: opportunity.weekly_hours,
        fairness_window_days: 90,
      },
    })
    .select("id")
    .single();
  if (runError || !run) return NextResponse.json({ error: "Unable to record this discovery run." }, { status: 500 });

  const resultRows = ranked.map((item) => ({
    run_id: run.id,
    candidate_person_id: item.personId,
    match_score: item.score,
    fairness_adjustment: item.fairnessAdjustment,
    reasons: item.reasons,
    unknowns: item.unknowns,
  }));
  const { data: savedResults, error: resultError } = resultRows.length
    ? await admin.from("opportunity_match_results").insert(resultRows).select("id,candidate_person_id,match_score,fairness_adjustment,reasons,unknowns")
    : { data: [], error: null };
  if (resultError) return NextResponse.json({ error: "Unable to save match results." }, { status: 500 });

  const shownCandidateIds = (savedResults ?? []).map((result) => result.candidate_person_id);
  const { data: priorShown } = shownCandidateIds.length ? await admin.from("opportunity_match_exposures")
    .select("candidate_person_id")
    .eq("requester_person_id", personId)
    .eq("opportunity_id", opportunityId)
    .eq("exposure_type", "shown")
    .in("candidate_person_id", shownCandidateIds)
    .gte("exposed_at", since) : { data: [] };
  const alreadyShown = new Set((priorShown ?? []).map((item) => item.candidate_person_id));
  const exposures = (savedResults ?? [])
    .filter((result) => !alreadyShown.has(result.candidate_person_id))
    .map((result) => ({
      run_id: run.id,
      match_result_id: result.id,
      opportunity_id: opportunityId,
      requester_person_id: personId,
      candidate_person_id: result.candidate_person_id,
      exposure_type: "shown",
    }));
  if (exposures.length) {
    const { error: exposureError } = await admin.from("opportunity_match_exposures").insert(exposures);
    if (exposureError) return NextResponse.json({ error: "Matches were found but exposure accounting failed." }, { status: 500 });
  }

  return NextResponse.json({
    runId: run.id,
    results: (savedResults ?? []).map((result) => ({
      id: result.id,
      label: "AURACLE member",
      score: result.match_score,
      fairnessAdjustment: result.fairness_adjustment,
      adjustedScore: Math.max(0, result.match_score + result.fairness_adjustment),
      reasons: result.reasons,
      unknowns: result.unknowns,
      contactStatus: contactStatusByPerson.get(result.candidate_person_id) ?? "not_contacted",
    })),
    searchedPeople: grouped.size,
    eligibleMatches: eligibleCount,
    priorContactSummary,
    externalMatches,
    externalDiscovery: {
      searchedSources: externalDiscovery.results.map((item) => item.source),
      skippedSources: externalDiscovery.skippedSources,
      warnings: externalDiscovery.results.flatMap((item) => item.warnings),
      note: APPROVED_EXTERNAL_DISCOVERY_SOURCES.length
        ? "External profiles are shown separately and are not yet connected to Auracle member messaging."
        : "External discovery connectors are registered, but no external source is approved yet. No external profiles were queried.",
    },
  });
}
