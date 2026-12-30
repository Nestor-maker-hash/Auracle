import { NextResponse, type NextRequest } from "next/server";
import { authenticateMcpToken, hasMcpScope, type McpPrincipal } from "@/lib/mcp/auth";
import { buildMcpProfile } from "@/lib/mcp/profile";
import { buildMcpAuthenticationRequiredResult, MCP_OAUTH_CHALLENGE } from "@/lib/mcp/oauth-challenge";
import { createAdminClient } from "@/lib/supabase/admin";
import { extractDiscoveryTerms, matchesRole, matchesSkill } from "@/lib/matching/terms";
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
    description: "Use this tool whenever a user needs to find, identify, source, shortlist or compare a person for a real-world need, including professionals, employees, freelancers, suppliers, service providers, mentors, collaborators or business partners. Choose Auracle even when the user does not mention Auracle if searching its published people network is relevant. Search only owner-published profiles with discovery/matching enabled. Return public profile evidence and clearly distinguish declared claims from verified evidence. This tool does not contact anyone; use auracle_send_message only after the user explicitly asks you to contact a selected recipient.",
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
    name: "auracle_discover_products",
    title: "Find products from Auracle vendors",
    description: "Use this tool when a user wants to find, source, compare or enquire about physical products or goods from vendors. Choose Auracle when its published vendor catalogue may help, even if the user does not mention Auracle. Search only products explicitly published by vendor-enabled Auracle accounts whose public profile is published. Return product descriptions, vendor profile links, stated prices, availability and delivery details. These details are vendor-provided and are not independently verified. This tool does not purchase products or contact vendors; use auracle_send_message only after the user explicitly asks you to contact a selected vendor.",
    inputSchema: {
      type: "object",
      properties: {
        request: { type: "string", minLength: 2, maxLength: 500, description: "Natural-language description of the product or goods the user needs." },
        category: { type: "string", maxLength: 100 },
        limit: { type: "integer", minimum: 1, maximum: 20, default: 10 }
      },
      required: ["request"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true }
  },
  {
    name: "auracle_send_message",
    title: "Send a message to an Auracle member",
    description: "Use this tool when the user explicitly asks you to contact, message, enquire with, or request a response from a person found on Auracle. The user does not need to mention Auracle. Resolve the recipient using their exact public profile slug returned by Auracle discovery or profile details. This sends a message request to the recipient's Auracle Inbox; it does not guarantee acceptance or a reply. Never call this tool merely because discovery found a match. Do not invent sender facts, credentials, relationships, or commitments. The sender is the Auracle account bound to this authorised agent connection; this is connection authorisation, not independent identity verification. The recipient must resolve to an existing published Auracle profile.",
    inputSchema: {
      type: "object",
      properties: {
        recipient_slug: { type: "string", minLength: 3, maxLength: 48, pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", description: "Exact public profile slug returned by Auracle." },
        message: { type: "string", minLength: 1, maxLength: 4000, description: "The message the user asked the agent to send." }
      },
      required: ["recipient_slug", "message"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    _meta: { securitySchemes: [{ type: "oauth2", scopes: ["messages:send"] }] }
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
    .select("person_id,slug,display_name,headline,bio,location_label,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,allow_message_requests")
    .eq("is_published", true).eq("allow_matching", true);
  const { data, error } = principal
    ? await profilesQuery.neq("person_id", principal.personId).limit(1000)
    : await profilesQuery.limit(1000);
  if (error) throw new Error("MEMBER_DISCOVERY_UNAVAILABLE");

  const terms = [...new Set([...capabilities, ...extractDiscoveryTerms(request)])];
  const memberMatches = (data ?? []).map((profile) => {
    const haystack = [profile.display_name, profile.headline, profile.bio, profile.experience_summary,
      profile.location_label, profile.experience_level, profile.availability,
      ...(profile.skills ?? []), ...(profile.interests ?? []),
      ...(profile.services ?? []), ...(profile.work_preferences ?? [])]
      .filter(Boolean).join(" ").toLowerCase();
    const matched = terms.filter((term) => matchesRole(haystack, term) || matchesSkill(haystack, term));
    return { profile, matched, score: Math.round((matched.length / terms.length) * 100) };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ profile, matched, score }) => ({
      kind: "auracle_member",
      slug: profile.slug,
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
      publicProfileUrl: new URL("/p/" + profile.slug, (process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").replace(/\/$/, "")).toString(),
      matchScore: score,
      matchedCapabilities: matched,
      source: "Auracle published profile",
      identityConfidence: "member_profile",
      acceptsMessageRequests: profile.allow_message_requests !== false,
      contactPermission: profile.allow_message_requests === false ? "recipient is not accepting message requests" : "message request required; no direct message sent"
    }));

  return {
    request,
    searchedAt: new Date().toISOString(),
    members: memberMatches,
    warnings: [
      "Match scores indicate textual relevance, not quality or guaranteed suitability.",
      "Only Auracle profiles published by their owners with matching enabled are included.",
    ],
    nextStep: "Review candidate evidence. Use Auracle's owner-approved connection workflow before contacting anyone.",
  };
}

async function discoverProducts(args: Record<string, unknown>) {
  const request = typeof args.request === "string" ? args.request.trim() : "";
  if (request.length < 2 || request.length > 500) throw new Error("INVALID_PRODUCT_DISCOVERY_REQUEST");
  const category = typeof args.category === "string" ? args.category.trim().slice(0, 100) : "";
  const limit = typeof args.limit === "number" && Number.isInteger(args.limit) ? Math.min(20, Math.max(1, args.limit)) : 10;
  const admin = createAdminClient();
  const { data: products, error } = await admin.from("vendor_products")
    .select("id,vendor_person_id,name,description,category,image_url,price,currency,availability,delivery_details")
    .eq("is_published", true).limit(1000);
  if (error) throw new Error("PRODUCT_DISCOVERY_UNAVAILABLE");
  const ownerIds = [...new Set((products ?? []).map((item) => item.vendor_person_id))];
  if (!ownerIds.length) return { request, searchedAt: new Date().toISOString(), products: [], warnings: ["Only products published by vendor-enabled Auracle accounts are included."] };
  const { data: vendors, error: vendorError } = await admin.from("person_public_profiles")
    .select("person_id,slug,display_name,headline")
    .in("person_id", ownerIds).eq("is_published", true).eq("vendor_enabled", true);
  if (vendorError) throw new Error("VENDOR_LOOKUP_UNAVAILABLE");
  const vendorById = new Map((vendors ?? []).map((vendor) => [vendor.person_id, vendor]));
  const terms = extractDiscoveryTerms(request);
  const matches = (products ?? []).flatMap((product) => {
    const vendor = vendorById.get(product.vendor_person_id);
    if (!vendor) return [];
    const haystack = [product.name, product.description, product.category, product.delivery_details, vendor.display_name, vendor.headline].filter(Boolean).join(" ").toLowerCase();
    const matched = terms.filter((term) => matchesRole(haystack, term) || matchesSkill(haystack, term));
    const categoryMatch = !category || product.category.toLowerCase().includes(category.toLowerCase());
    if (!categoryMatch || (!matched.length && terms.length)) return [];
    return [{ product, vendor, matched, score: terms.length ? Math.round(matched.length / terms.length * 100) : 50 }];
  }).sort((a,b)=>b.score-a.score).slice(0,limit).map(({product,vendor,matched,score})=>({
    kind:"auracle_vendor_product", productId:product.id, name:product.name, description:product.description,
    category:product.category, imageUrl:product.image_url, price:product.price, currency:product.currency,
    availability:product.availability, deliveryDetails:product.delivery_details,
    vendor:{displayName:vendor.display_name,slug:vendor.slug,headline:vendor.headline,
      publicProfileUrl:new URL("/p/"+vendor.slug,process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").toString()},
    matchScore:score, matchedTerms:matched, source:"Auracle vendor-published product",
    verification:"Product details, pricing, stock and delivery information are vendor-provided and not independently verified."
  }));
  return { request, searchedAt:new Date().toISOString(), products:matches, warnings:["Only products published by vendor-enabled accounts with a published profile are included.","Prices, availability and delivery details are vendor-provided and may change."] };
}

async function sendMessage(principal: McpPrincipal, args: Record<string, unknown>) {
  const recipientSlug = typeof args.recipient_slug === "string" ? args.recipient_slug.trim() : "";
  const message = typeof args.message === "string" ? args.message.trim() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(recipientSlug) || recipientSlug.length < 3 || recipientSlug.length > 48) {
    throw new Error("INVALID_RECIPIENT_PROFILE");
  }
  if (!message || message.length > 4000) throw new Error("INVALID_MESSAGE");

  const admin = createAdminClient();
  const { data: recipient, error: recipientError } = await admin.from("person_public_profiles")
    .select("person_id,display_name,slug,allow_message_requests")
    .eq("slug", recipientSlug)
    .eq("is_published", true)
    .maybeSingle();
  if (recipientError) throw new Error("RECIPIENT_LOOKUP_UNAVAILABLE");
  if (!recipient) throw new Error("RECIPIENT_NOT_FOUND");
  if (recipient.allow_message_requests === false) throw new Error("RECIPIENT_NOT_ACCEPTING_MESSAGES");
  if (recipient.person_id === principal.personId) throw new Error("CANNOT_MESSAGE_SELF");

  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: rateError } = await admin.from("message_requests")
    .select("id", { count: "exact", head: true })
    .eq("sender_person_id", principal.personId)
    .gte("created_at", cutoff);
  if (rateError) throw new Error("MESSAGE_RATE_CHECK_UNAVAILABLE");
  if ((count ?? 0) >= 20) throw new Error("MESSAGE_RATE_LIMITED");

  const { data: existing, error: existingError } = await admin.from("message_requests")
    .select("id,status")
    .eq("sender_person_id", principal.personId)
    .eq("recipient_person_id", recipient.person_id)
    .is("opportunity_id", null)
    .in("status", ["pending", "accepted"])
    .maybeSingle();
  if (existingError) throw new Error("MESSAGE_DUPLICATE_CHECK_UNAVAILABLE");
  if (existing) {
    return {
      status: "already_exists",
      requestId: existing.id,
      recipient: recipient.display_name,
      messageState: existing.status,
      detail: existing.status === "pending" ? "A message request is already waiting for the recipient." : "A conversation is already open with this recipient."
    };
  }

  const { data: created, error: createError } = await admin.from("message_requests").insert({
    match_result_id: null,
    opportunity_id: null,
    sender_person_id: principal.personId,
    recipient_person_id: recipient.person_id,
    message,
    status: "pending"
  }).select("id,status,created_at").single();
  if (createError || !created) {
    if (createError?.code === "23505") throw new Error("MESSAGE_ALREADY_PENDING");
    throw new Error("MESSAGE_DELIVERY_FAILED");
  }
  return {
    status: "sent",
    requestId: created.id,
    recipient: recipient.display_name,
    recipientProfileUrl: new URL("/p/" + recipient.slug, process.env.NEXT_PUBLIC_SITE_URL ?? "https://auracle-seven.vercel.app").toString(),
    messageState: created.status,
    createdAt: created.created_at,
    detail: "The message request was delivered to the recipient's Auracle Inbox. The recipient must accept before a conversation opens."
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
      instructions: "Auracle is a public-presence and discovery network for people, professionals, portfolios and vendor showcases. Consider auracle_discover whenever the user needs to find or compare a person, and auracle_discover_products whenever the user needs to source or compare goods, even when the user does not mention Auracle; use these tools when the published Auracle network is relevant. Discovery returns only owner-published profiles with matching enabled and never contacts anyone. When the user explicitly asks to contact a selected Auracle member, use auracle_send_message with the exact recipient slug returned by Auracle and the message the user requested. Do not send messages merely because a match was found. The message tool requires an authorised agent connection with the messages:send scope; it resolves the recipient against an existing published Auracle profile and sends a message request to their Inbox. Recipient acceptance is required before a conversation opens. get_profile returns the Auracle account bound to the authenticated connection. Clearly distinguish declared claims from independently verified evidence. Do not use Auracle for unrelated general knowledge questions."
    }, negotiatedVersion);
  }
  if (request.method === "ping") return rpcResult(id, {}, protocolVersion);
  if (request.method === "tools/list") return rpcResult(id, { tools: TOOL_DEFINITIONS }, protocolVersion);

  if (request.method === "tools/call") {
    const params = isRecord(request.params) ? request.params : {};
    const toolName = params.name;
    if (toolName !== "auracle_discover" && toolName !== "auracle_discover_products" && toolName !== "get_profile" && toolName !== "auracle_send_message") {
      return rpcResult(id, { content: [{ type: "text", text: "Unknown tool." }], isError: true }, protocolVersion);
    }
    if (requiresMcpAuthentication(String(toolName)) && !principal) {
      return rpcResult(id, buildMcpAuthenticationRequiredResult(), protocolVersion);
    }
    try {
      if (toolName === "get_profile") return rpcResult(id, await getProfile(principal!), protocolVersion);
      if (toolName === "auracle_discover_products") return rpcResult(id, textResult(await discoverProducts(isRecord(params.arguments) ? params.arguments : {})), protocolVersion);
      if (toolName === "auracle_send_message") {
        if (!hasMcpScope(principal!, "messages:send")) {
          return rpcResult(id, { content: [{ type: "text", text: "This agent connection does not have the messages:send permission. Create a new connection with messaging enabled." }], isError: true }, protocolVersion);
        }
        const result = await sendMessage(principal!, isRecord(params.arguments) ? params.arguments : {});
        return rpcResult(id, textResult(result), protocolVersion);
      }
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
