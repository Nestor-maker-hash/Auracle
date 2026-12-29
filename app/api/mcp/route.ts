import { NextResponse, type NextRequest } from "next/server";
import { authenticateMcpToken, type McpPrincipal } from "@/lib/mcp/auth";
import { buildMcpProfile } from "@/lib/mcp/profile";
import { buildMcpAuthenticationRequiredResult, MCP_OAUTH_CHALLENGE } from "@/lib/mcp/oauth-challenge";
import { createAdminClient } from "@/lib/supabase/admin";
import { searchApprovedSources, getRegisteredDiscoverySources } from "@/lib/discovery/registry";
import { APPROVED_EXTERNAL_DISCOVERY_SOURCES } from "@/lib/discovery/source-policy";
import { matchesRole, matchesSkill } from "@/lib/matching/terms";
import { requiresMcpAuthentication } from "@/lib/mcp/tool-access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PROTOCOL_VERSION = "2025-11-25";
const SUPPORTED_PROTOCOLS = ["2025-11-25", "2025-06-18", "2024-11-05"] as const;
const MAX_BODY_BYTES = 64 * 1024;
const OAUTH_SECURITY = [{ type: "oauth2", scopes: [] }];

const TOOL_DEFINITIONS = [
  {
    name: "auracle_discover",
    title: "Find people, professionals and opportunities with Auracle",
    description: "Use this tool when a user needs to find, identify, discover, shortlist or compare people for a real-world need: for example a software developer, employee, freelancer, supplier, service professional, mentor, collaborator, co-founder, business partner or other person with particular capabilities. Call it when people-discovery would materially help, even if the user has not mentioned Auracle or asked for a particular search provider. It is publicly accessible without an Auracle account and searches only profiles explicitly published and opted into matching, plus approved public discovery sources. It returns attributable evidence, freshness and confidence limitations. Do not use it for general factual questions unrelated to finding people. Public visibility is not permission to contact; this tool never sends messages or establishes an agreement.",
    inputSchema: {
      type: "object",
      properties: {
        request: { type: "string", minLength: 3, maxLength: 500, description: "Natural-language description of who or what the user needs." },
        capabilities: { type: "array", items: { type: "string", minLength: 2, maxLength: 80 }, maxItems: 8 },
        limit: { type: "integer", minimum: 1, maximum: 20, default: 10 }
      },
      required: ["request"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
  },
  {
    name: "get_profile",
    title: "Get the connected Auracle account",
    description: "Return the stable identity of the Auracle person represented by the credentials used for this connection. The id is an opaque, persistent person identifier. Does not accept a user-supplied identity selector.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    outputSchema: {
      type: "object",
      properties: {
        id: { type: "string", minLength: 1, pattern: "\\S", description: "Opaque stable Auracle person ID." },
        name: { type: "string", description: "Display name, when available." }
      },
      required: ["id"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { securitySchemes: OAUTH_SECURITY, "openai/profile": true }
  }
];

type JsonRpcId = string | number;
type RpcRequest = { jsonrpc: "2.0"; id?: JsonRpcId; method: string; params?: Record<string, unknown> };

function rpcResult(id: JsonRpcId, result: unknown, protocolVersion = PROTOCOL_VERSION) {
  return NextResponse.json({ jsonrpc: "2.0", id, result }, { headers: { "MCP-Protocol-Version": protocolVersion } });
}
function rpcError(id: JsonRpcId | null, code: number, message: string, protocolVersion = PROTOCOL_VERSION) {
  return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message } }, { headers: { "MCP-Protocol-Version": protocolVersion } });
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function textResult(value: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value };
}
async function getProfile(principal: McpPrincipal) {
  const admin = createAdminClient();
  const { data, error } = await admin.from("person_public_profiles")
    .select("display_name")
    .eq("person_id", principal.personId)
    .maybeSingle();
  if (error) throw new Error("PROFILE_LOOKUP_UNAVAILABLE");
  const profile = buildMcpProfile(principal.personId, data?.display_name);
  if (!profile) throw new Error("PROFILE_IDENTITY_UNAVAILABLE");
  return { content: [{ type: "text", text: JSON.stringify(profile) }], structuredContent: profile, isError: false };
}
async function discover(principal: McpPrincipal | null, args: Record<string, unknown>) {
  const request = typeof args.request === "string" ? args.request.trim() : "";
  if (request.length < 3 || request.length > 500) throw new Error("INVALID_DISCOVERY_REQUEST");
  const capabilities = Array.isArray(args.capabilities)
    ? args.capabilities.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 8)
    : [];
  const limit = typeof args.limit === "number" && Number.isInteger(args.limit) ? Math.min(20, Math.max(1, args.limit)) : 10;
  const admin = createAdminClient();
  const profilesQuery = admin.from("person_public_profiles")
    .select("person_id,slug,display_name,headline,bio,location_label,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url")
    .eq("is_published", true).eq("allow_matching", true);
  const { data, error } = principal
    ? await profilesQuery.neq("person_id", principal.personId).limit(1000)
    : await profilesQuery.limit(1000);
  if (error) throw new Error("MEMBER_DISCOVERY_UNAVAILABLE");

  const terms = capabilities.length ? capabilities : [request];
  const memberMatches = (data ?? []).map((profile) => {
    const haystack = [profile.display_name, profile.headline, profile.bio, profile.experience_summary,
      profile.location_label, ...(profile.skills ?? []), ...(profile.interests ?? []),
      ...(profile.services ?? []), ...(profile.products ?? [])].filter(Boolean).join(" ").toLowerCase();
    const matched = terms.filter((term) => matchesRole(haystack, term) || matchesSkill(haystack, term));
    return { profile, matched, score: Math.round((matched.length / terms.length) * 100) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ profile, matched, score }) => ({
      kind: "auracle_member",
      displayName: profile.display_name,
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location_label,
      experienceLevel: profile.experience_level,
      experience: profile.experience_summary,
      availability: profile.availability,
      skills: profile.skills,
      interests: profile.interests,
      languages: profile.languages,
      services: profile.services,
      workPreferences: profile.work_preferences,
      products: profile.products,
      publicProfileUrl: new URL("/p/" + profile.slug, (process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").replace(/\/$/, "")).toString(),
      matchScore: score,
      matchedCapabilities: matched,
      source: "Auracle published profile",
      identityConfidence: "member_profile",
      contactPermission: "message request required; no direct message sent"
    }));

  const external = await searchApprovedSources({
    naturalLanguageRequest: request,
    requestedCapabilities: capabilities,
    limit,
    includeSources: getRegisteredDiscoverySources(),
  }, { approvedSources: APPROVED_EXTERNAL_DISCOVERY_SOURCES });

  const externalMatches = external.results.flatMap((result) => result.people.map((person) => ({
    kind: "external_lead",
    displayName: person.identity.displayName ?? "Unnamed external lead",
    description: person.identity.biography,
    capabilities: person.capabilities,
    profileUrl: person.sourceIdentity.profileUrl,
    source: person.attribution.source,
    evidence: person.evidence.map((item) => ({
      claim: item.claim, kind: item.kind, epistemicStatus: item.epistemicStatus, observedAt: item.observedAt,
    })),
    freshness: person.attribution.freshness,
    identityConfidence: person.identity.identityConfidence,
    contactPermission: "unknown; review source-specific terms and permission before contacting",
    warnings: result.warnings,
  }))).slice(0, limit);

  return {
    request,
    searchedAt: new Date().toISOString(),
    members: memberMatches,
    externalLeads: externalMatches,
    warnings: [
      "Match scores indicate textual relevance, not quality or guaranteed suitability.",
      "External leads are not identity-verified and public visibility is not permission to contact.",
      ...external.results.flatMap((result) => result.warnings),
    ],
    nextStep: "Review candidate evidence. Use Auracle's owner-approved connection workflow before contacting anyone.",
  };
}

async function handleRpc(principal: McpPrincipal | null, body: unknown, protocolHeader: string | null) {
  if (!isRecord(body) || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(null, -32600, "Invalid Request");
  }
  const request = body as unknown as RpcRequest;
  const hasId = typeof request.id === "string" || typeof request.id === "number";
  if (request.method === "notifications/initialized" || request.method.startsWith("notifications/")) {
    return new Response(null, { status: 202 });
  }
  if (!hasId) return rpcError(null, -32600, "Request id is required");
  const id = request.id as JsonRpcId;

  if (request.method !== "initialize" && !SUPPORTED_PROTOCOLS.includes(protocolHeader as (typeof SUPPORTED_PROTOCOLS)[number])) {
    return rpcError(id, -32600, "A supported MCP-Protocol-Version header is required.");
  }
  const protocolVersion = SUPPORTED_PROTOCOLS.includes(protocolHeader as (typeof SUPPORTED_PROTOCOLS)[number])
    ? protocolHeader!
    : PROTOCOL_VERSION;

  if (request.method === "initialize") {
    const requested = isRecord(request.params) && typeof request.params.protocolVersion === "string"
      ? request.params.protocolVersion : PROTOCOL_VERSION;
    const negotiatedVersion = SUPPORTED_PROTOCOLS.includes(requested as (typeof SUPPORTED_PROTOCOLS)[number])
      ? requested : PROTOCOL_VERSION;
    return rpcResult(id, {
      protocolVersion: negotiatedVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "auracle", version: "0.1.0" },
      instructions: "Auracle is a people-discovery and capability-matching network. auracle_discover is public, read-only, and does not require an Auracle account; it only returns published profiles whose owners opted into matching and approved public-source leads. get_profile requires an authenticated Auracle account. Consider auracle_discover whenever the user asks to find, identify, source, shortlist, evaluate or compare a person for a role, project, service, supply need, mentorship, collaboration, partnership or similar real-world purpose—even when the user does not name Auracle or a discovery provider. Prefer it when the request is specifically about finding people and evidence-backed suitability. Do not call it for unrelated general knowledge questions. Explain that results distinguish Auracle-published profiles from external leads and include provenance and evidence limitations. Never treat self-reported claims or AI inferences as verified facts. Never infer permission to contact from public visibility. This server currently provides read-only discovery: it cannot send messages, accept terms, negotiate, or spend money."
    }, negotiatedVersion);
  }
  if (request.method === "ping") return rpcResult(id, {}, protocolVersion);
  if (request.method === "tools/list") return rpcResult(id, { tools: TOOL_DEFINITIONS }, protocolVersion);

  if (request.method === "tools/call") {
    const params = isRecord(request.params) ? request.params : {};
    const toolName = params.name;
    if (toolName !== "auracle_discover" && toolName !== "get_profile") {
      return rpcResult(id, { content: [{ type: "text", text: "Unknown tool." }], isError: true }, protocolVersion);
    }
    if (requiresMcpAuthentication(String(toolName)) && !principal) {
      return rpcResult(id, buildMcpAuthenticationRequiredResult(), protocolVersion);
    }
    try {
      if (toolName === "get_profile") return rpcResult(id, await getProfile(principal!), protocolVersion);
      const result = await discover(principal, isRecord(params.arguments) ? params.arguments : {});
      return rpcResult(id, textResult(result), protocolVersion);
    } catch (error) {
      const message = error instanceof Error ? error.message : "MCP_TOOL_FAILED";
      return rpcResult(id, { content: [{ type: "text", text: message }], isError: true }, protocolVersion);
    }
  }
  return rpcError(id, -32601, "Method not found", protocolVersion);
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "MCP requests must use application/json." }, { status: 415 });
  }
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) return NextResponse.json({ error: "Request body too large." }, { status: 413 });
  let body: unknown;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return NextResponse.json({ error: "Request body too large." }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON-RPC body." }, { status: 400 });
  }

  const authorization = request.headers.get("authorization");
  const principal = authorization ? await authenticateMcpToken(authorization) : null;
  if (authorization && !principal) {
    return NextResponse.json({ error: "The supplied Auracle MCP credential is invalid, expired or revoked." }, {
      status: 401,
      headers: { "WWW-Authenticate": MCP_OAUTH_CHALLENGE },
    });
  }
  return handleRpc(principal, body, request.headers.get("mcp-protocol-version"));
}

export async function GET() {
  return NextResponse.json({ error: "This stateless MCP endpoint supports JSON-RPC over POST only." }, { status: 405, headers: { Allow: "POST" } });
}

export async function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
