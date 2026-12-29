import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const MCP_SCOPES = ["discovery:read", "engagement:prepare", "engagement:message"] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export type McpPrincipal = {
  tokenId: string;
  personId: string;
  scopes: McpScope[];
  clientName: string;
};

export function hashMcpToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createMcpToken() {
  const secret = randomBytes(32).toString("base64url");
  return { token: "aur_mcp_" + secret, prefix: "aur_mcp_" + secret.slice(0, 8) };
}

export async function authenticateMcpToken(authorization: string | null): Promise<McpPrincipal | null> {
  if (!authorization || !/^Bearer aur_mcp_[A-Za-z0-9_-]{32,}$/.test(authorization.replace(/^Bearer\s+/i, ""))) {
    return null;
  }
  const token = authorization.replace(/^Bearer\s+/i, "");
  const admin = createAdminClient();
  const { data, error } = await admin.from("mcp_agent_tokens")
    .select("id,person_id,name,scopes,expires_at,revoked_at")
    .eq("token_hash", hashMcpToken(token))
    .maybeSingle();
  if (error || !data || data.revoked_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  const scopes = Array.isArray(data.scopes)
    ? data.scopes.filter((scope: string): scope is McpScope => MCP_SCOPES.includes(scope as McpScope))
    : [];
  if (!scopes.includes("discovery:read")) return null;
  await admin.from("mcp_agent_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { tokenId: data.id, personId: data.person_id, scopes, clientName: data.name };
}

export function hasMcpScope(principal: McpPrincipal, scope: McpScope) {
  return principal.scopes.includes(scope);
}
