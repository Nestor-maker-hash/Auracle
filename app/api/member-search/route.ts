import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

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
function normalize(value: string) { return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g," ").trim(); }

export async function POST(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const input = body && typeof body === "object" ? body as Record<string,unknown> : {};
  const name = typeof input.name === "string" ? input.name.trim().slice(0,120) : "";
  const query = typeof input.query === "string" ? input.query.trim().slice(0,300) : "";
  if (!name && !query) return NextResponse.json({ error: "Provide a member name or public profile search phrase." }, { status: 400 });
  const admin = createAdminClient();
  const nameNeedle = normalize(name);
  const queryNeedles = [...new Set(normalize(query).split(" ").filter((part) => part.length > 1))];
  const ranked: Array<{ profile: PublicProfileSearchRow; relevance: number; matchedTerms: string[] }> = [];
  let scanned = 0;
  const pageSize = 1000;
  // Read every published profile in stable pages. Never silently stop at the
  // first 2,000 profiles: the directory is the full published-profile set.
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await admin.from("person_public_profiles")
      .select("person_id,slug,display_name,headline,bio,location_label,experience_summary,skills,interests,services,products,portfolio_url,website_url,is_published")
      .eq("is_published", true)
      .order("person_id", { ascending: true }).range(offset, offset + pageSize - 1);
    if (error) return NextResponse.json({ error: "Unable to search published member profiles." }, { status: 500 });
    const page = data ?? [];
    scanned += page.length;
    for (const profile of page) {
      const nameText = normalize(profile.display_name ?? "");
      if (nameNeedle && !nameText.includes(nameNeedle)) continue;
      const fields = [
        profile.display_name, profile.headline, profile.bio, profile.location_label,
        profile.experience_summary, ...(profile.skills ?? []), ...(profile.interests ?? []),
        ...(profile.services ?? []), ...(profile.products ?? []),
        profile.portfolio_url, profile.website_url,
      ];
      const publicText = normalize(fields.filter(Boolean).join(" "));
      const matchedTerms = queryNeedles.filter((term) => publicText.includes(term));
      const phraseHit = queryNeedles.length > 1 && publicText.includes(normalize(query));
      const queryMatch = !queryNeedles.length || phraseHit || matchedTerms.length > 0;
      if (!queryMatch) continue;
      const coverage = queryNeedles.length ? matchedTerms.length / queryNeedles.length : 1;
      const relevance = Math.round(coverage * 80 + (phraseHit ? 20 : 0) + (nameNeedle && nameText === nameNeedle ? 20 : 0));
      ranked.push({ profile, relevance, matchedTerms });
    }
    if (page.length < pageSize) break;
  }
  const results = ranked.sort((a, b) =>
    b.relevance - a.relevance || String(a.profile.display_name ?? "").localeCompare(String(b.profile.display_name ?? ""))
  ).slice(0, 20).map(({ profile, relevance, matchedTerms }) => ({
    displayName: profile.display_name, headline: profile.headline, bio: profile.bio,
    location: profile.location_label, skills: profile.skills, experience: profile.experience_summary,
    publicProfileUrl: "/p/" + profile.slug, relevance, matchedTerms,
  }));
  return NextResponse.json({
    results, searchedPublishedProfiles: scanned, matchingPublishedProfiles: ranked.length,
    searchType: "published_profile_lookup",
  });
}
