import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const authorizationId = form.get("authorization_id");
  const decision = form.get("decision");

  if (typeof authorizationId !== "string" || authorizationId.length < 1 || authorizationId.length > 512) {
    return NextResponse.json({ error: "Invalid authorization request." }, { status: 400 });
  }
  if (decision !== "approve" && decision !== "deny") {
    return NextResponse.json({ error: "Invalid authorization decision." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) {
    return NextResponse.redirect(new URL("/login?redirect=" + encodeURIComponent("/oauth/consent?authorization_id=" + authorizationId), request.url));
  }

  if (decision === "approve") {
    const { data, error } = await supabase.auth.oauth.approveAuthorization(authorizationId);
    if (error || !data?.redirect_url) {
      return NextResponse.json({ error: error?.message ?? "Unable to approve authorization." }, { status: 400 });
    }
    return NextResponse.redirect(data.redirect_url);
  }

  const { data, error } = await supabase.auth.oauth.denyAuthorization(authorizationId);
  if (error || !data?.redirect_url) {
    return NextResponse.json({ error: error?.message ?? "Unable to deny authorization." }, { status: 400 });
  }
  return NextResponse.redirect(data.redirect_url);
}
