import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { validateOAuthMcpClaims } from "@/lib/mcp/oauth-claims";

export const MCP_SCOPES = ["discovery:read", "messages:read", "messages:send"] as const;
export type McpScope = (typeof MCP_SCOPES)[number];

export type McpPrincipal = { tokenId: string; personId: string; scopes: McpScope[]; clientName: string };

export function hashMcpToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createMcpToken() {
  const secret = randomBytes(32).toString("base64url");
  return { token: "aur_mcp_" + secret, prefix: "aur_mcp_" + secret.slice(0, 8) };
}

async function authenticatePersonalToken(token: string): Promise<McpPrincipal | null> {
  if (!/^aur_mcp_[A-Za-z0-9_-]{32,}$/.test(token)) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.from("mcp_agent_tokens").select("id,person_id,name,scopes,expires_at,revoked_at").eq("token_hash", hashMcpToken(token)).maybeSingle();
  if (error || !data || data.revoked_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  const scopes = Array.isArray(data.scopes) ? data.scopes.filter((scope: string): scope is McpScope => MCP_SCOPES.includes(scope as McpScope)) : [];
  if (!scopes.includes("discovery:read")) return null;
  await admin.from("mcp_agent_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { tokenId: data.id, personId: data.person_id, scopes, clientName: data.name };
}

async function authenticateOAuthToken(token: string): Promise<McpPrincipal | null> {
  const { url, publishableKey } = getSupabasePublicEnv();
  const authClient = createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
  const { data, error } = await authClient.auth.getClaims(token);
  if (error || !data?.claims) return null;
  const claims = data.claims as Record<string, unknown>;
  const issuer = url.replace(/\/$/, "") + "/auth/v1";
  const resource = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").replace(/\/$/, "") + "/api/mcp";
  const validatedClaims = validateOAuthMcpClaims(claims, issuer, resource);
  if (!validatedClaims) return null;
  const userId = validatedClaims.sub;
  const clientId = validatedClaims.client_id;
  const admin = createAdminClient();
  const { data: approvedClient, error: clientError } = await admin.from("mcp_oauth_clients").select("client_id").eq("client_id", clientId).eq("enabled", true).maybeSingle();
  if (clientError || !approvedClient) return null;
  const { data: account, error: accountError } = await admin.from("person_accounts").select("person_id").eq("auth_user_id", userId).maybeSingle();
  if (accountError || !account?.person_id) return null;
  const requestedScopes = typeof validatedClaims.scope === "string" ? validatedClaims.scope.split(/\s+/) : [];
  const scopes: McpScope[] = ["discovery:read"];
  if (requestedScopes.includes("messages:read")) scopes.push("messages:read");
  if (requestedScopes.includes("messages:send")) scopes.push("messages:send");
  return { tokenId: "oauth:" + clientId, personId: account.person_id, scopes, clientName: "Authorized OAuth client" };
}

export async function authenticateMcpToken(authorization: string | null): Promise<McpPrincipal | null> {
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) return null;
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (token.startsWith("aur_mcp_")) return authenticatePersonalToken(token);
  return authenticateOAuthToken(token);
}

export function hasMcpScope(principal: McpPrincipal, scope: McpScope) { return principal.scopes.includes(scope); }