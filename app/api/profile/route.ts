import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ARRAY_FIELDS = ["skills", "interests", "languages", "services", "products", "work_preferences"] as const;
const TEXT_LIMITS = {
  display_name: 100, headline: 160, bio: 3000, location_label: 120, cover_image_url: 1000, cover_palette: 40,
  experience_summary: 2000, experience_level: 120, availability: 200, portfolio_url: 500, website_url: 500,
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48).replace(/-$/g, "");
}
function cleanArray(value: unknown, maxItems: number): string[] | null {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const items = value.map((item) => typeof item === "string" ? item.trim().slice(0, 100) : "");
  if (items.some((item) => !item)) return null;
  return [...new Set(items)];
}
function safeUrl(value: string) {
  if (!value) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export async function GET() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("person_public_profiles")
    .select("slug,display_name,headline,bio,location_label,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,is_published,allow_matching,allow_message_requests,published_at,updated_at,profile_field_evidence,private_draft")
    .eq("person_id", personId).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load your public profile." }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!isRecord(body)) return NextResponse.json({ error: "A profile object is required." }, { status: 400 });

  const admin = createAdminClient();
  const { data: existing } = await admin.from("person_public_profiles")
    .select("slug,is_published,published_at,display_name,private_draft,allow_matching")
    .eq("person_id", personId).maybeSingle();

  // Keep the legacy NOT NULL database column empty; profile photos are retired from the product.
  const row: Record<string, unknown> = { person_id: personId, avatar_url: "" };
  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    if (field in body) {
      if (typeof body[field] !== "string" || body[field].length > max) {
        return NextResponse.json({ error: `Invalid ${field.replaceAll("_", " ")}.` }, { status: 400 });
      }
      row[field] = (body[field] as string).trim();
    }
  }
  for (const field of ARRAY_FIELDS) {
    if (field in body) {
      const values = cleanArray(body[field], field === "skills" ? 40 : field === "interests" ? 30 : 20);
      if (!values) return NextResponse.json({ error: `Invalid ${field.replaceAll("_", " ")} list.` }, { status: 400 });
      row[field] = values;
    }
  }

  const displayName = typeof row.display_name === "string" ? row.display_name
    : typeof existing?.display_name === "string" ? existing.display_name : "";
  const requestedSlug = typeof body.slug === "string" ? slugify(body.slug) : "";
  const slug = requestedSlug || existing?.slug || slugify(displayName) || `member-${personId.slice(0, 8)}`;
  if (slug.length < 3) return NextResponse.json({ error: "Choose a profile name with at least three characters." }, { status: 400 });
  row.slug = slug;

  const cover = typeof row.cover_image_url === "string" ? row.cover_image_url : "";
  if (!safeUrl(cover)) return NextResponse.json({ error: "Cover photos must use HTTPS." }, { status: 400 });
  if ("cover_palette" in row && !["emerald-glass","forest-glass","midnight-glass","rose-glass","sand-glass"].includes(String(row.cover_palette))) return NextResponse.json({ error: "Choose a valid cover colour palette." }, { status: 400 });
  const portfolio = typeof row.portfolio_url === "string" ? row.portfolio_url : "";
  const website = typeof row.website_url === "string" ? row.website_url : "";
  if (!safeUrl(portfolio) || !safeUrl(website)) {
    return NextResponse.json({ error: "Profile links must use HTTPS." }, { status: 400 });
  }

  const isPublished = typeof body.is_published === "boolean" ? body.is_published : existing?.is_published ?? false;
  const allowMatching = typeof body.allow_matching === "boolean" ? body.allow_matching : existing?.allow_matching ?? false;
  if (isPublished && !displayName.trim()) {
    return NextResponse.json({ error: "Add a display name before publishing your profile." }, { status: 400 });
  }
  if (body.publish_private_draft === true) {
    if (!existing?.private_draft || !isPublished) {
      return NextResponse.json({ error: "A saved private draft is required before publishing this reviewed version." }, { status: 409 });
    }
    row.private_draft = null;
  }
  row.is_published = isPublished;
  row.allow_matching = allowMatching;
  if (typeof body.allow_message_requests === "boolean") row.allow_message_requests = body.allow_message_requests;
  row.published_at = isPublished ? existing?.published_at ?? new Date().toISOString() : null;

  const selectedFields = "slug,display_name,headline,bio,location_label,cover_image_url,cover_palette,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,is_published,allow_matching,allow_message_requests,published_at,updated_at";
  // Existing profiles must be updated with only supplied fields. Upserting a partial row
  // replaces omitted columns with database defaults and can erase the saved identity.
  const savedResult = existing
    ? await admin.from("person_public_profiles").update(row).eq("person_id", personId).select(selectedFields).single()
    : await admin.from("person_public_profiles").insert(row).select(selectedFields).single();
  const { data, error } = savedResult;
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "That public profile address is already in use. Choose another." }, { status: 409 });
    return NextResponse.json({ error: "Unable to save your public profile." }, { status: 500 });
  }
  return NextResponse.json({ profile: data });
}
