import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";
import { createMcpToken, hashMcpToken, MCP_SCOPES } from "@/lib/mcp/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned." }, { status: 409 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("mcp_agent_tokens")
    .select("id,name,token_prefix,scopes,created_at,expires_at,last_used_at,revoked_at")
    .eq("person_id", personId)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load agent connections." }, { status: 500 });
  return NextResponse.json({ connections: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const input = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) : "";
  if (!name) return NextResponse.json({ error: "Give this agent connection a name." }, { status: 400 });

  const requestedScopes = Array.isArray(input.scopes) ? input.scopes : ["discovery:read"];
  const scopes = [...new Set(requestedScopes.filter((scope): scope is string =>
    typeof scope === "string" && MCP_SCOPES.includes(scope as typeof MCP_SCOPES[number])
  ))];
  if (!scopes.includes("discovery:read")) scopes.unshift("discovery:read");
  if (scopes.length > MCP_SCOPES.length) return NextResponse.json({ error: "Invalid scopes." }, { status: 400 });

  const admin = createAdminClient();
  const { count, error: countError } = await admin.from("mcp_agent_tokens")
    .select("id", { count: "exact", head: true })
    .eq("person_id", personId).is("revoked_at", null).gt("expires_at", new Date().toISOString());
  if (countError) return NextResponse.json({ error: "Unable to verify active connection limit." }, { status: 500 });
  if ((count ?? 0) >= 10) return NextResponse.json({ error: "You can have at most 10 active agent connections. Revoke one before creating another." }, { status: 409 });

  const { token, prefix } = createMcpToken();
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await admin.from("mcp_agent_tokens").insert({
    person_id: personId, name, token_prefix: prefix, token_hash: hashMcpToken(token), scopes, expires_at: expiresAt,
  }).select("id,name,token_prefix,scopes,created_at,expires_at").single();
  if (error || !data) return NextResponse.json({ error: "Unable to create agent connection." }, { status: 500 });
  return NextResponse.json({ connection: data, token, warning: "Copy this token now. It cannot be displayed again." }, { status: 201 });
}
