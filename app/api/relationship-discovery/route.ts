import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CONSENT_VERSION = "relationship-discovery-v1";
const MAX_TEXT = 500;

type RelationshipProfile = {
  person_id: string;
  discovery_enabled: boolean;
  display_name: string;
  about_me: string;
  gender_identity: string;
  relationship_intent: string;
  height_cm: number | null;
  height_description: string;
  appearance_description: string;
  location_label: string;
  seeking_gender_identities: string[];
  preferred_height_min_cm: number | null;
  preferred_height_max_cm: number | null;
  preferred_appearance_description: string;
  preferred_location_label: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string" || value.length > max) return null;
  return value.trim();
}
function cleanList(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 12) return null;
  const items = value.map((item) => typeof item === "string" ? item.trim().slice(0, 80) : "");
  if (items.some((item) => !item)) return null;
  return [...new Set(items)];
}
function normalize(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
}
function tokens(value: string) {
  return [...new Set(normalize(value).split(" ").filter((part) => part.length > 1))];
}
function criterionMatch(candidateValue: string, requestedValue: string) {
  const candidate = normalize(candidateValue);
  const requested = tokens(requestedValue);
  return requested.length > 0 && requested.some((part) => candidate.includes(part));
}
function genderMatches(candidateValue: string, requestedValue: string) {
  const aliases = [
    ["woman", "women", "female", "girl", "girls"],
    ["man", "men", "male", "boy", "boys"],
    ["nonbinary", "non binary", "non-binary"],
  ];
  const candidate = normalize(candidateValue);
  const requested = normalize(requestedValue);
  const group = aliases.find((items) => items.some((item) => normalize(item) === requested || candidate.includes(normalize(item))));
  return group ? group.some((item) => candidate.includes(normalize(item))) : criterionMatch(candidateValue, requestedValue);
}
function tieBreak(personId: string) {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(day + ":" + personId).digest("hex").slice(0, 12);
}

export async function GET() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("relationship_discovery_profiles")
    .select("discovery_enabled,display_name,about_me,gender_identity,relationship_intent,height_cm,height_description,appearance_description,location_label,seeking_gender_identities,preferred_height_min_cm,preferred_height_max_cm,preferred_appearance_description,preferred_location_label,consented_at")
    .eq("person_id", personId).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load relationship discovery settings." }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!isRecord(body)) return NextResponse.json({ error: "A relationship profile is required." }, { status: 400 });

  const enabled = body.discovery_enabled;
  if (typeof enabled !== "boolean") return NextResponse.json({ error: "Choose whether relationship discovery is enabled." }, { status: 400 });
  const displayName = cleanText(body.display_name, 100);
  const aboutMe = cleanText(body.about_me, 1200);
  const genderIdentity = cleanText(body.gender_identity, 100);
  const relationshipIntent = cleanText(body.relationship_intent, 120);
  const heightDescription = cleanText(body.height_description, 100);
  const appearance = cleanText(body.appearance_description, 500);
  const location = cleanText(body.location_label, 120);
  const preferredAppearance = cleanText(body.preferred_appearance_description, 300);
  const preferredLocation = cleanText(body.preferred_location_label, 120);
  const seekingGenderIdentities = cleanList(body.seeking_gender_identities);
  const height = body.height_cm === null || body.height_cm === "" || body.height_cm === undefined ? null : Number(body.height_cm);
  const preferredMin = body.preferred_height_min_cm === null || body.preferred_height_min_cm === "" || body.preferred_height_min_cm === undefined ? null : Number(body.preferred_height_min_cm);
  const preferredMax = body.preferred_height_max_cm === null || body.preferred_height_max_cm === "" || body.preferred_height_max_cm === undefined ? null : Number(body.preferred_height_max_cm);
  const validHeight = (value: number | null) => value === null || (Number.isInteger(value) && value >= 100 && value <= 250);

  if ([displayName, aboutMe, genderIdentity, relationshipIntent, heightDescription, appearance, location, preferredAppearance, preferredLocation].some((value) => value === null) ||
      !seekingGenderIdentities || !validHeight(height) || !validHeight(preferredMin) || !validHeight(preferredMax) ||
      (preferredMin !== null && preferredMax !== null && preferredMin > preferredMax)) {
    return NextResponse.json({ error: "Some relationship profile fields are invalid. Check the text lengths, lists and height ranges." }, { status: 400 });
  }
  if (enabled && !displayName.trim()) {
    return NextResponse.json({ error: "Add a display name before opting into relationship discovery." }, { status: 400 });
  }

  const admin = createAdminClient();
  const row = {
    person_id: personId,
    discovery_enabled: enabled,
    display_name,
    about_me: aboutMe,
    gender_identity: genderIdentity,
    relationship_intent: relationshipIntent,
    height_cm: height,
    height_description: heightDescription,
    appearance_description: appearance,
    location_label: location,
    seeking_gender_identities: seekingGenderIdentities,
    preferred_height_min_cm: preferredMin,
    preferred_height_max_cm: preferredMax,
    preferred_appearance_description: preferredAppearance,
    preferred_location_label: preferredLocation,
    consent_version: enabled ? CONSENT_VERSION : null,
    consented_at: enabled ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await admin.from("relationship_discovery_profiles")
    .upsert(row, { onConflict: "person_id" })
    .select("discovery_enabled,display_name,about_me,gender_identity,relationship_intent,height_cm,height_description,appearance_description,location_label,seeking_gender_identities,preferred_height_min_cm,preferred_height_max_cm,preferred_appearance_description,preferred_location_label,consented_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Unable to save relationship discovery settings." }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function POST(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!isRecord(body)) return NextResponse.json({ error: "A relationship search is required." }, { status: 400 });

  const genderIdentity = cleanText(body.genderIdentity ?? "", 100);
  const heightDescription = cleanText(body.heightDescription ?? "", 100);
  const appearance = cleanText(body.appearance ?? "", 200);
  const relationshipIntent = cleanText(body.relationshipIntent ?? "", 120);
  const location = cleanText(body.location ?? "", 120);
  const minHeight = body.minHeightCm === undefined || body.minHeightCm === null ? null : Number(body.minHeightCm);
  if ([genderIdentity, heightDescription, appearance, relationshipIntent, location].some((value) => value === null) ||
      (minHeight !== null && (!Number.isInteger(minHeight) || minHeight < 100 || minHeight > 250)) ||
      (![genderIdentity, heightDescription, appearance, relationshipIntent, location].some((value) => Boolean(value)) && minHeight === null)) {
    return NextResponse.json({ error: "Provide at least one valid relationship preference." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: requester } = await admin.from("relationship_discovery_profiles")
    .select("discovery_enabled,gender_identity,height_cm,appearance_description,location_label")
    .eq("person_id", personId).maybeSingle();
  if (!requester?.discovery_enabled) {
    return NextResponse.json({ error: "Enable Relationship Discovery in My Intelligence before searching. Both people must opt in." }, { status: 403 });
  }

  const candidates: RelationshipProfile[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin.from("relationship_discovery_profiles")
      .select("person_id,discovery_enabled,display_name,about_me,gender_identity,relationship_intent,height_cm,height_description,appearance_description,location_label,seeking_gender_identities,preferred_height_min_cm,preferred_height_max_cm,preferred_appearance_description,preferred_location_label")
      .eq("discovery_enabled", true)
      .neq("person_id", personId)
      .order("person_id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) return NextResponse.json({ error: "Unable to search opted-in relationship profiles." }, { status: 500 });
    const page = (data ?? []) as RelationshipProfile[];
    candidates.push(...page);
    if (page.length < pageSize) break;
  }

  const criteriaCount = [genderIdentity, heightDescription, appearance, relationshipIntent, location].filter(Boolean).length + (minHeight !== null ? 1 : 0);
  const matches: Array<{ candidate: RelationshipProfile; score: number; matched: string[]; unknown: string[]; conflicts: string[] }> = [];
  for (const candidate of candidates) {
    const matched: string[] = [];
    const unknown: string[] = [];
    const conflicts: string[] = [];
    const mutualConflicts: string[] = [];
    const evaluate = (label: string, value: string, requested: string) => {
      if (!value.trim()) unknown.push(label + " not provided");
      else if (criterionMatch(value, requested)) matched.push(label);
      else conflicts.push(label + " does not match the requested preference");
    };
    if (genderIdentity) {
      if (!candidate.gender_identity.trim()) unknown.push("Gender identity not provided");
      else if (genderMatches(candidate.gender_identity, genderIdentity)) matched.push("Gender identity");
      else conflicts.push("Gender identity does not match the requested preference");
    }
    if (heightDescription) evaluate("Height description", candidate.height_description, heightDescription);
    if (minHeight !== null) {
      if (candidate.height_cm === null || candidate.height_cm === undefined) unknown.push("Height not provided");
      else if (candidate.height_cm >= minHeight) matched.push("Height");
      else conflicts.push("Height is below the requested minimum");
    }
    if (appearance) evaluate("Appearance description", candidate.appearance_description, appearance);
    if (relationshipIntent) evaluate("Relationship intention", candidate.relationship_intent, relationshipIntent);
    if (location) evaluate("Location", candidate.location_label, location);

    const requesterGender = requester?.gender_identity ?? "";
    if (candidate.seeking_gender_identities?.length && requesterGender &&
        !candidate.seeking_gender_identities.some((item) => genderMatches(item, requesterGender))) {
      mutualConflicts.push("Their stated partner preference does not include your disclosed gender identity");
    }
    if (requester?.height_cm !== null && requester?.height_cm !== undefined) {
      if (candidate.preferred_height_min_cm !== null && requester.height_cm < candidate.preferred_height_min_cm) mutualConflicts.push("Your height is outside their stated preference");
      if (candidate.preferred_height_max_cm !== null && requester.height_cm > candidate.preferred_height_max_cm) conflicts.push("Your height is outside their stated preference");
    }
    const requesterAppearance = requester?.appearance_description ?? "";
    const requesterLocation = requester?.location_label ?? "";
    if (candidate.preferred_appearance_description && requesterAppearance &&
        !criterionMatch(candidate.preferred_appearance_description, requesterAppearance)) {
      mutualConflicts.push("Your self-described appearance does not match their stated preference");
    }
    if (candidate.preferred_location_label && requesterLocation &&
        !criterionMatch(candidate.preferred_location_label, requesterLocation)) {
      mutualConflicts.push("Your location does not match their stated preference");
    }
    if (mutualConflicts.length) continue;
    const score = Math.round((matched.length / criteriaCount) * 100);
    matches.push({ candidate, score, matched, unknown, conflicts });
  }

  matches.sort((a, b) => b.score - a.score || tieBreak(a.candidate.person_id).localeCompare(tieBreak(b.candidate.person_id)));
  const top = matches.slice(0, 20);
  const ids = top.map((item) => item.candidate.person_id);
  const { data: publicProfiles } = ids.length
    ? await admin.from("person_public_profiles").select("person_id,slug,headline,is_published").in("person_id", ids).eq("is_published", true)
    : { data: [] as Array<{ person_id: string; slug: string; headline: string; is_published: boolean }> };
  const publicByPerson = new Map((publicProfiles ?? []).map((profile) => [profile.person_id, profile]));

  return NextResponse.json({
    searchType: "relationship_discovery",
    searchedOptedInProfiles: candidates.length,
    matchingProfiles: matches.length,
    criteria: { genderIdentity, heightDescription, minHeightCm: minHeight, appearance, relationshipIntent, location },
    results: top.map(({ candidate, score, matched, unknown, conflicts }) => {
      const publicProfile = publicByPerson.get(candidate.person_id);
      return {
        displayName: candidate.display_name,
        aboutMe: candidate.about_me,
        genderIdentity: candidate.gender_identity,
        heightCm: candidate.height_cm,
        heightDescription: candidate.height_description,
        appearanceDescription: candidate.appearance_description,
        relationshipIntent: candidate.relationship_intent,
        location: candidate.location_label,
        headline: publicProfile?.headline ?? "",
        publicProfileUrl: publicProfile ? "/p/" + publicProfile.slug : null,
        score,
        matchedCriteria: matched,
        unknowns: unknown,
        conflicts,
      };
    }),
  });
}
