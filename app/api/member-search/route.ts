import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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
  const { data, error } = await admin.from("person_public_profiles")
    .select("slug,display_name,headline,bio,location_label,experience_summary,skills,interests,services,products,is_published")
    .eq("is_published", true).neq("person_id", personId).limit(2000);
  if (error) return NextResponse.json({ error: "Unable to search published member profiles." }, { status: 500 });
  const nameNeedle = normalize(name), queryNeedles = normalize(query).split(" ").filter((part)=>part.length>1);
  const matches = (data ?? []).map((profile) => {
    const publicText = normalize([profile.display_name,profile.headline,profile.bio,profile.experience_summary,...(profile.skills??[]),...(profile.interests??[]),...(profile.services??[]),...(profile.products??[])].join(" "));
    const nameMatch = !nameNeedle || normalize(profile.display_name).includes(nameNeedle);
    const queryHits = queryNeedles.filter((part)=>publicText.includes(part));
    const queryMatch = !queryNeedles.length || queryHits.length>0;
    return {profile, nameMatch, queryMatch, relevance: queryHits.length};
  }).filter((item)=>item.nameMatch && item.queryMatch)
    .sort((a,b)=>b.relevance-a.relevance || a.profile.display_name.localeCompare(b.profile.display_name))
    .slice(0,20)
    .map(({profile,relevance})=>({
      displayName:profile.display_name, headline:profile.headline, bio:profile.bio,
      location:profile.location_label, skills:profile.skills, experience:profile.experience_summary,
      publicProfileUrl:"/p/"+profile.slug, relevance,
    }));
  return NextResponse.json({ results:matches, searchedPublishedProfiles:data?.length ?? 0, searchType:"published_profile_lookup" });
}
