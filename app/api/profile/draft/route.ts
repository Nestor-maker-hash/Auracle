import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TEXT_LIMITS: Record<string, number> = {
  display_name: 100, headline: 160, bio: 3000, location_label: 120,
  experience_summary: 2000, experience_level: 120, availability: 200,
  portfolio_url: 500, website_url: 500,
};
const ARRAY_LIMITS: Record<string, number> = {
  skills: 40, interests: 30, languages: 20, services: 20, products: 20, work_preferences: 20,
};

export async function PATCH(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !("profile" in body)) {
    return NextResponse.json({ error: "A profile draft is required." }, { status: 400 });
  }
  const input = (body as { profile: unknown }).profile;
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "Invalid profile draft." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existing, error: readError } = await admin.from("person_public_profiles")
    .select("private_draft").eq("person_id", personId).maybeSingle();
  if (readError) return NextResponse.json({ error: "Unable to load the saved private draft." }, { status: 500 });
  if (!existing?.private_draft || typeof existing.private_draft !== "object") {
    return NextResponse.json({ error: "There is no saved private profile draft to update." }, { status: 404 });
  }

  const source = input as Record<string, unknown>;
  const profile: Record<string, unknown> = {};
  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    if (field in source) {
      if (typeof source[field] !== "string" || source[field].length > max) {
        return NextResponse.json({ error: `Invalid ${field.replaceAll("_", " ")}.` }, { status: 400 });
      }
      profile[field] = (source[field] as string).trim();
    }
  }
  for (const [field, max] of Object.entries(ARRAY_LIMITS)) {
    if (field in source) {
      const value = source[field];
      if (!Array.isArray(value) || value.length > max || value.some((item) => typeof item !== "string" || !item.trim() || item.length > 100)) {
        return NextResponse.json({ error: `Invalid ${field.replaceAll("_", " ")} list.` }, { status: 400 });
      }
      profile[field] = [...new Set((value as string[]).map((item) => item.trim()))];
    }
  }

  const current = existing.private_draft as Record<string, unknown>;
  const currentProfile = current.profile && typeof current.profile === "object" && !Array.isArray(current.profile)
    ? current.profile as Record<string, unknown> : {};
  const privateDraft = {
    ...current,
    profile: { ...currentProfile, ...profile },
    edited_at: new Date().toISOString(),
  };
  const { error } = await admin.from("person_public_profiles")
    .update({ private_draft: privateDraft }).eq("person_id", personId);
  if (error) return NextResponse.json({ error: "Unable to save your private profile draft." }, { status: 500 });
  return NextResponse.json({ private_draft: privateDraft });
}
