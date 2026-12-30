import { NextResponse } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { MCP_SCOPES } from "@/lib/mcp/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const { url } = getSupabasePublicEnv();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").replace(/\/$/, "");
  return NextResponse.json({ resource: siteUrl + "/api/mcp", authorization_servers: [url.replace(/\/$/, "") + "/auth/v1"], scopes_supported: [...MCP_SCOPES] }, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" },
  });
}