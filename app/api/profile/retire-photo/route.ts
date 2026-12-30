import { NextResponse } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Retire only the signed-in owner's legacy avatar files. Cover and product
// objects share this bucket, so they are deliberately excluded.
export async function POST() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  const admin = createAdminClient();
  const bucket = admin.storage.from("auracle-presence-media");
  const { data: entries, error: listError } = await bucket.list(user.id, {
    limit: 100,
    search: "avatar_url-",
  });
  if (listError) return NextResponse.json({ error: "Unable to list legacy profile photos." }, { status: 500 });

  const paths = (entries ?? [])
    .filter((entry) => entry.name.startsWith("avatar_url-"))
    .map((entry) => `${user.id}/${entry.name}`);

  if (paths.length) {
    const { error: removeError } = await bucket.remove(paths);
    if (removeError) return NextResponse.json({ error: "Unable to delete legacy profile photos." }, { status: 500 });
  }

  const { error: profileError } = await admin
    .from("person_public_profiles")
    .update({ avatar_url: null })
    .eq("person_id", personId);
  if (profileError) return NextResponse.json({ error: "Photos were removed, but the retired profile-photo reference could not be cleared." }, { status: 500 });

  return NextResponse.json({ ok: true, removed: paths.length });
}
