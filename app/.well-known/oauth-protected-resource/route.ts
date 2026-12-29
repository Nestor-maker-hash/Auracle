import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const RESOURCE = "https://auracle-seven.vercel.app/api/mcp";
const AUTHORIZATION_SERVER = "https://vqtrfnkmblgdstchxnpz.supabase.co/auth/v1";

export async function GET() {
  return NextResponse.json({
    resource: RESOURCE,
    authorization_servers: [AUTHORIZATION_SERVER],
    resource_documentation: "https://auracle-seven.vercel.app/docs/CHATGPT-PUBLIC-PLUGIN",
    resource_policy_uri: "https://auracle-seven.vercel.app/privacy",
    resource_tos_uri: "https://auracle-seven.vercel.app/terms",
  }, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" },
  });
}