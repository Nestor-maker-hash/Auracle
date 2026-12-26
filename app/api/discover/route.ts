import { NextResponse, type NextRequest } from "next/server";
import { randomInt } from "node:crypto";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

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
  experience_level: string; experience_summary: string; availability: string; bio: string;
};

function textValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(textValue).join(" ");
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(textValue).join(" ");
  return "";
}

function terms(value: unknown): string[] {
  return textValue(value).toLowerCase().match(/[a-z0-9+#.]{2,}/g) ?? [];
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((needle) => haystack.includes(needle));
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
      .select("person_id,skills,interests,languages,services,products,work_preferences,experience_level,experience_summary,availability,bio")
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
  const requiredSkills = terms(requirements.candidate_skills ?? requirements.required_skills ?? requirements.skills_required);
  const wantsBeginner = /beginner|zero professional experience|entry.level/i.test(textValue(requirements.experience_level));
  const wantsRemote = opportunity.location_mode === "remote" || requirements.remote === true;
  const weeklyHours = opportunity.weekly_hours ?? (typeof requirements.weekly_hours === "number" ? requirements.weekly_hours : null);

  const scored: Array<{ personId: string; score: number; reasons: string[]; unknowns: string[] }> = [];
  for (const [candidateId, candidateFacts] of grouped) {
    const skills = candidateFacts.get("skills") ?? "";
    const experience = candidateFacts.get("experience_level") ?? "";
    const availability = candidateFacts.get("availability") ?? "";
    const preferences = [candidateFacts.get("work_preferences") ?? "", candidateFacts.get("location_preference") ?? ""].join(" ");
    const learning = candidateFacts.get("learning_goals") ?? "";
    const reasons: string[] = [];
    const unknowns: string[] = [];
    let score = 0;

    if (requiredSkills.length) {
      if (!skills) unknowns.push("Skills have not been disclosed.");
      else {
        const matched = requiredSkills.filter((skill) => skills.toLowerCase().includes(skill));
        score += Math.round(45 * matched.length / requiredSkills.length);
        if (matched.length) reasons.push("Disclosed skills overlap with the requested skills.");
      }
    } else {
      unknowns.push("Specific candidate skills were not defined in the opportunity.");
    }

    if (wantsBeginner) {
      if (!experience) unknowns.push("Experience level has not been disclosed.");
      else if (includesAny(experience.toLowerCase(), ["senior", "mid-level", "experienced professional"])) continue;
      else if (includesAny(experience.toLowerCase(), ["beginner", "entry", "junior", "no professional experience", "zero experience"])) {
        score += 25;
        reasons.push("Disclosed experience level is consistent with a beginner opportunity.");
      } else unknowns.push("Experience level needs human review.");
    }

    if (weeklyHours) {
      if (!availability) unknowns.push("Availability has not been disclosed.");
      else if (availability.toLowerCase().includes(String(weeklyHours))) {
        score += 15;
        reasons.push("Availability mentions the requested weekly time commitment.");
      } else unknowns.push("Availability needs confirmation against the requested hours.");
    }

    if (wantsRemote) {
      if (!preferences) unknowns.push("Work-location preference has not been disclosed.");
      else if (includesAny(preferences.toLowerCase(), ["remote", "anywhere", "worldwide", "work from home"])) {
        score += 10;
        reasons.push("Disclosed work preference is compatible with remote work.");
      } else if (includesAny(preferences.toLowerCase(), ["on-site only", "onsite only", "office only"])) continue;
      else unknowns.push("Remote-work preference needs confirmation.");
    }

    if (requirements.willing_to_learn_ai_integrations === true) {
      if (!learning) unknowns.push("Learning goals have not been disclosed.");
      else if (includesAny(learning.toLowerCase(), ["ai", "artificial intelligence", "integration"])) {
        score += 5;
        reasons.push("Learning goals mention AI or integration-related topics.");
      } else unknowns.push("Interest in learning AI integrations needs confirmation.");
    }

    if (score >= 15 && reasons.length) scored.push({ personId: candidateId, score: Math.min(100, score), reasons, unknowns });
  }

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
  });
}
