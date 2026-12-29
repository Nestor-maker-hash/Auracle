import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function DELETE(request: NextRequest, context: { params: Promise<{ tokenId: string }> }) {
  const { tokenId } = await context.params;
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned." }, { status: 409 });
  if (!/^[0-9a-f-]{36}$/i.test(tokenId)) return NextResponse.json({ error: "Invalid connection ID." }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("mcp_agent_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", tokenId).eq("person_id", personId).is("revoked_at", null)
    .select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to revoke agent connection." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Connection not found or already revoked." }, { status: 404 });
  return NextResponse.json({ revoked: true });
}
