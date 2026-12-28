import { after, NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";
import { GroqProvider } from "@/lib/ai/groq-provider";
import { CerebrasProvider } from "@/lib/ai/cerebras-provider";
import { CloudflareWorkersAIProvider } from "@/lib/ai/cloudflare-workers-ai-provider";
import { FallbackAIProvider } from "@/lib/ai/fallback-provider";
import { registerAIProvider } from "@/lib/ai/provider";
import { runAssistantTurn } from "@/lib/ai/orchestrator";
import { AIToolRegistry } from "@/lib/ai/tool-registry";
import { AI_CONSTITUTION_VERSION } from "@/lib/ai/policy";
import type { AIMessage } from "@/lib/ai/types";
function buildImmediateMemberSearchQuery(userMessage: string, history: AIMessage[]) {
  // Explicit discovery requests always start from the current utterance.
  // Never mix an earlier, unrelated search into a new request.
  const explicitSearch = /\b(?:find|search|match|source)\b/i.test(userMessage);
  const normalizedMessage = userMessage.trim().toLowerCase();
  const priorSearchWasShown = history.some((item) => item.role === "assistant" &&
    /(?:I searched .*published profiles|closest matches|potentially relevant matches)/i.test(item.content));

  // Only clear filter statements can refine an active search. In particular,
  // bare identity statements ("I'm female") and casual replies are not filters.
  const isLikelySearchRefinement = /\b(?:part[- ]?time|full[- ]?time|remote|onsite|hybrid|beginner|junior|senior|experienced|entry[- ]?level|freelance|contract|permanent|internship|near me|nearby|online|worldwide|in [a-z][a-z .'-]{1,40}|under \d{2}|over \d{2}|between \d{2} and \d{2})\b/i.test(normalizedMessage);
  const isShortRefinement = normalizedMessage.split(/\s+/).length <= 8 &&
    isLikelySearchRefinement && priorSearchWasShown;
  if (!explicitSearch && !isShortRefinement) return null;

  // For a new explicit request, search exactly what the user just asked.
  // For a filter-only follow-up, combine it with the latest active search.
  let relevant = [userMessage];
  if (!explicitSearch) {
    const userHistory = history.filter((item) => item.role === "user").map((item) => item.content);
    let lastSearchIndex = -1;
    for (let index = userHistory.length - 1; index >= 0; index -= 1) {
      if (/\b(?:find|search|match|source)\b/i.test(userHistory[index]) &&
          userHistory[index].trim().split(/\s+/).length >= 3) {
        lastSearchIndex = index;
        break;
      }
    }
    if (lastSearchIndex >= 0) relevant = [...userHistory.slice(lastSearchIndex), userMessage];
  }

  const combined = relevant.join(" ").toLowerCase()
    .replace(/\b(?:fuck|damn|just|please|find|search|match|source|me|em|with|for|a|an|the|i|need|looking|right|away|someone|somebody|who|can|could)\b/g, " ")
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
  return combined || userMessage.trim().slice(0, 500);
}
function extractRequestedMemberName(message: string) {
  const match = message.match(/\b(?:named|name is|called)\s+([a-z][a-z'-]{1,39})\b/i);
  return match?.[1]?.trim() ?? "";
}

function searchQueryWithoutName(message: string) {
  return message
    .replace(/\b(?:named|name is|called)\s+[a-z][a-z'-]{1,39}\b/ig, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

function isOrdinaryConversationOnly(message: string) {
  const text = message.trim().toLowerCase().replace(/[.!?…]+$/g, "").trim();
  return /^(?:i love you|love you|thank you|thanks|thx|good morning|good afternoon|good evening|hello|hi|hey|how are you|i am fine|i'm fine|okay|ok|got it|nice|lol|haha|hahaha|good night)$/.test(text);
}

function shouldExecuteProfileBuild(userMessage: string, history: AIMessage[]) {
  const current = userMessage.trim().toLowerCase();
  const explicitProfileRequest =
    /\b(?:create|build|make|prepare|fill|write|generate|redo|rebuild|revise|refresh|update|rewrite|do)\b.{0,55}\b(?:my|me)\b.{0,35}\bprofile\b/.test(current) ||
    /\bmy profile\b.{0,35}\b(?:create|build|make|prepare|fill|write|generate|redo|rebuild|revise|refresh|update|rewrite|do)\b/.test(current) ||
    /\b(?:use|based on|from)\b.{0,45}\b(?:what you know about me|what you already know|our conversations|my information)\b/.test(current);
  if (explicitProfileRequest) return true;
  const priorAssistantAskedToBuild = history.some((item) => item.role === "assistant" &&
    /(?:public profile|profile draft|save this as a private draft|first.person.{0,20}(?:statement|description|tagline)|profile builder)/i.test(item.content));
  const shortActionReply = /^(?:yes|yes please|go ahead|just do it|do it|use what you know|use what you already know|justdoit|okay|ok)$/i.test(current);
  return priorAssistantAskedToBuild && shortActionReply;
}


import { extractOpportunityDraft } from "@/lib/intelligence/extract-opportunity";
import { extractPersonFacts } from "@/lib/intelligence/extract-person-facts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ conversationId: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { conversationId } = await context.params;
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .maybeSingle();

  if (conversationError || !conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("conversation_messages")
    .select("id,role,content,created_at,action_payload")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(500);

  if (error) return NextResponse.json({ error: "Unable to load messages." }, { status: 500 });
  const admin = createAdminClient();
  const actionMatchIds = (data ?? []).flatMap((row) => {
    const payload = row.action_payload as { discoveryMatches?: Array<{ id?: string }> } | null;
    return Array.isArray(payload?.discoveryMatches)
      ? payload.discoveryMatches.map((match) => match.id).filter((id): id is string => typeof id === "string")
      : [];
  });
  const currentStatuses = new Map<string, string>();
  if (personId && actionMatchIds.length) {
    const { data: requests } = await admin.from("message_requests")
      .select("match_result_id,status")
      .eq("sender_person_id", personId)
      .in("match_result_id", actionMatchIds);
    for (const item of requests ?? []) currentStatuses.set(item.match_result_id, item.status);
  }
  const messages = (data ?? []).map((row) => {
    const payload = row.action_payload as { discoveryMatches?: Array<Record<string, unknown>> } | null;
    if (!payload?.discoveryMatches?.length) return row;
    return {
      ...row,
      action_payload: {
        ...payload,
        discoveryMatches: payload.discoveryMatches.map((match) => {
          const status = currentStatuses.get(String(match.id));
          return {
            ...match,
            ...(status ? { contactStatus: status } : {}),
          };
        }),
      },
    };
  });
  return NextResponse.json({ messages });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { conversationId } = await context.params;
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  if (!process.env.GROQ_API_KEY && !(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) && !process.env.CEREBRAS_API_KEY) {
    return NextResponse.json({ error: "AURACLE AI provider is not configured. Configure Groq, Cloudflare Workers AI, or Cerebras." }, { status: 503 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server-side assistant persistence is not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const content = typeof body === "object" && body !== null && "content" in body && typeof body.content === "string"
    ? body.content.trim()
    : "";
  if (!content || content.length > 12000) {
    return NextResponse.json({ error: "Message must contain 1–12,000 characters." }, { status: 400 });
  }

  // Ownership is verified with the user's authenticated, RLS-scoped client.
  // The service-role client is used only after this check and never for reads.
  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id,title")
    .eq("id", conversationId)
    .eq("person_id", personId)
    .maybeSingle();

  if (conversationError || !conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: previousRows, error: historyError } = await supabase
    .from("conversation_messages")
     .select("id,role,content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(29);

  if (historyError) {
    return NextResponse.json({ error: "Unable to load conversation context." }, { status: 500 });
  }

  const { data: message, error: insertError } = await supabase
    .from("conversation_messages")
    .insert({ conversation_id: conversationId, role: "user", content })
    .select("id,role,content,created_at")
    .single();

  if (insertError || !message) {
    return NextResponse.json({ error: "Unable to save message." }, { status: 500 });
  }

  const title = conversation.title === "New conversation"
    ? content.replace(/\s+/g, " ").slice(0, 42)
    : conversation.title;

  await supabase
    .from("conversations")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("person_id", personId);

  const trustedHistory: AIMessage[] = (previousRows ?? []).map((row) => ({
    role: row.role as "user" | "assistant",
    content: row.content,
  }));

  const admin = createAdminClient();
  // Keep historical opportunities available for identity/linking decisions, but
  // only inject active records into the assistant's conversational context.
  const { data: allKnownOpportunities, error: opportunityContextError } = await admin.from("opportunity_drafts")
    .select("id,intent_type,domain,summary,requirements,unknowns,status,relationship_type,compensation_model,compensation_status,weekly_hours,location_mode,duration_text")
    .eq("person_id", personId)
    .order("updated_at", { ascending: false })
    .limit(50);

  const activeOpportunities = (allKnownOpportunities ?? []).filter((item) => item.status !== "withdrawn");
  const privateOpportunityContext = opportunityContextError
    ? ""
    : JSON.stringify(activeOpportunities.map((item) => ({
        id: item.id,
        intentType: item.intent_type,
        domain: item.domain,
        summary: item.summary,
        requirements: item.requirements,
        unknowns: item.unknowns,
        status: item.status,
        relationshipType: item.relationship_type,
        compensationModel: item.compensation_model,
        compensationStatus: item.compensation_status,
        weeklyHours: item.weekly_hours,
        locationMode: item.location_mode,
        durationText: item.duration_text,
      })));

  registerAIProvider(new FallbackAIProvider([
    ...(process.env.GROQ_API_KEY ? [new GroqProvider()] : []),
    ...(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN ? [new CloudflareWorkersAIProvider()] : []),
    ...(process.env.CEREBRAS_API_KEY ? [new CerebrasProvider()] : []),
  ]));
  const registry = new AIToolRegistry();
  registry.register({
    name: "build_public_profile",
    description: "Prepare the authenticated user's public profile using only their own AURACLE conversation messages and explicitly stated or confirmed private facts. Save as a private draft when no profile is currently published. Never publish or enable matching. Use when the user asks you to create, write, fill, or update their public profile using what AURACLE knows about them.",
    risk: "proposal",
    inputSchema: { type: "object", additionalProperties: false, properties: {}, required: [] },
    parseInput(value: unknown) {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid input");
      return {};
    },
    async execute() {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const response = await fetch(new URL("/api/profile/generate", request.url), {
        method: "POST", headers, cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
      if (!response.ok) return {
        status: response.status === 409 || response.status === 422 ? "needs_clarification" as const : "rejected" as const,
        message: typeof payload?.error === "string" ? payload.error : "The profile draft could not be prepared.",
        reasonCode: "PROFILE_DRAFT_FAILED",
      };
      return { status: "success" as const, data: payload };
    },
  });
  registry.register({
    name: "search_people",
    description: "Search for people who may fit the authenticated user's confirmed opportunity. Use when the user asks to find, search for, or match people/candidates. The backend enforces opportunity ownership, candidate discovery consent, confirmed facts, eligibility, exposure accounting and Fair Opportunity. It may also use only fields from a candidate's published public profile when that candidate separately opted into AURACLE opportunity matching; public profile claims are member-provided, not independently verified. Do not use for suppliers or products.",
    risk: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        opportunityId: { type: "string", description: "Optional ID of the active confirmed opportunity. Omit when the user clearly refers to their only active confirmed person-finding opportunity." }
      },
      required: []
    },
    parseInput(value: unknown) {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid input");
      const id = (value as Record<string, unknown>).opportunityId;
      if (id === undefined || id === null || id === "") return { opportunityId: null as string | null };
      if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid opportunity ID");
      return { opportunityId: id };
    },
    async execute(input: { opportunityId: string | null }) {
      const confirmedPersonOpportunities = activeOpportunities.filter((item) =>
        item.status === "owner_confirmed" && item.intent_type === "find_person"
      );
      const selectedOpportunityId = input.opportunityId ?? (confirmedPersonOpportunities.length === 1
        ? confirmedPersonOpportunities[0].id
        : null);
      if (!selectedOpportunityId) {
        return {
          status: "needs_clarification" as const,
          message: confirmedPersonOpportunities.length > 1
            ? "There are multiple confirmed person-finding opportunities. Ask which one the user means."
            : "There is no confirmed person-finding opportunity ready to search. Ask the owner to review and confirm one.",
          reasonCode: "OPPORTUNITY_SELECTION_REQUIRED",
        };
      }
      // Re-enter the authenticated discovery route so its existing ownership,
      // consent, eligibility, fairness and audit checks remain authoritative.
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const response = await fetch(new URL("/api/discover", request.url), {
        method: "POST",
        headers,
        body: JSON.stringify({ opportunityId: selectedOpportunityId }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
      if (!response.ok) {
        return {
          status: response.status === 409 ? "needs_clarification" as const : "rejected" as const,
          message: typeof payload?.error === "string" ? payload.error : "The search could not be completed.",
          reasonCode: typeof payload?.code === "string" ? payload.code : "DISCOVERY_FAILED",
        };
      }
      return { status: "success" as const, data: payload };
    },
  });
  registry.register({
    name: "search_members",
    description: "Search for people, service providers, suppliers, makers, collaborators or other capabilities for natural-language requests such as 'I need a plumber', 'find someone who builds mobile apps', 'I need a cement supplier', or a named-person lookup. Always search eligible AURACLE member profiles first and prioritise those results. Then search approved external public sources and return up to 20 relevant external leads separately from member results. Clearly distinguish AURACLE members from external public records. The request determines the matching criteria; do not route by a hard-coded category. Search only fields members chose to publish and external sources approved by server policy. Do not infer personal attributes, credentials, availability, inventory or intentions that are not explicitly disclosed. Missing evidence is unknown, not a mismatch. External records are not AURACLE members and do not gain AURACLE messaging access.",
    risk: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string", description: "Optional member name or partial name when looking for a specific person." },
        query: { type: "string", description: "The user's natural-language need, kept intact as search context." },
        criteria: {
          type: "array",
          description: "Optional weighted requirements extracted from the request. Each criterion is a requirement, capability or preference; include useful synonyms in terms. Do not invent requirements the user did not state.",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              label: { type: "string", description: "Short human-readable requirement." },
              terms: { type: "array", items: { type: "string" }, description: "Alternative phrases that may explicitly establish this requirement in a published profile." },
              weight: { type: "number", description: "Relative importance from 0.1 to 5; hard requirements should weigh more than preferences." }
            },
            required: ["label", "terms"]
          }
        }
      },
      required: []
    },
    parseInput(value: unknown) {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid input");
      const input = value as Record<string, unknown>;
      const name = typeof input.name === "string" ? input.name.trim().slice(0, 120) : "";
      const query = typeof input.query === "string" ? input.query.trim().slice(0, 500) : "";
      const raw = Array.isArray(input.criteria) ? input.criteria : [];
      if (raw.length > 12) throw new Error("Use no more than 12 matching criteria");
      const criteria = raw.flatMap((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const row = item as Record<string, unknown>;
        if (typeof row.label !== "string" || !Array.isArray(row.terms)) return [];
        const terms = row.terms.filter((term): term is string => typeof term === "string").map((term) => term.trim().slice(0, 100)).filter(Boolean).slice(0, 8);
        if (!terms.length) return [];
        const weight = typeof row.weight === "number" && Number.isFinite(row.weight) ? Math.min(5, Math.max(0.1, row.weight)) : 1;
        return [{ label: row.label.trim().slice(0, 100), terms, weight }];
      });
      if (!name && !query && !criteria.length) throw new Error("Describe who or what you need");
      return { name, query, criteria };
    },
    async execute(input: { name: string; query: string; criteria: Array<{ label: string; terms: string[]; weight: number }> }) {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const response = await fetch(new URL("/api/member-search", request.url), {
        method: "POST", headers, body: JSON.stringify(input), cache: "no-store",
      });
      const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
      if (!response.ok) return {
        status: response.status === 400 ? "needs_clarification" as const : "rejected" as const,
        message: typeof payload?.error === "string" ? payload.error : "The public profile search could not be completed.",
        reasonCode: "MEMBER_SEARCH_FAILED",
      };
      return { status: "success" as const, data: payload };
    },
  });
  const toolContext = {
    actorPersonId: personId,
    activeOrganisationId: null,
    purpose: "assistant",
    conversationId,
    constitutionVersion: AI_CONSTITUTION_VERSION,
  };
  const immediateMemberSearchQuery = buildImmediateMemberSearchQuery(content, trustedHistory);
  const result = isOrdinaryConversationOnly(content)
    ? {
        status: "complete" as const,
        message: /^(?:i love you|love you)$/.test(content.trim().toLowerCase().replace(/[.!?…]+$/g, "").trim())
          ? "That’s kind of you to say. I’m here to help and support you."
          : "Thanks for sharing that. I’m here with you—what would you like to do next?",
        toolResults: [],
      }
    : shouldExecuteProfileBuild(content, trustedHistory)
    ? await (async () => {
        const toolResult = await registry.execute("build_public_profile", {}, toolContext, async () => false);
        const payload = toolResult.data && typeof toolResult.data === "object" ? toolResult.data as Record<string, unknown> : null;
        const responseText = toolResult.status === "success"
          ? (typeof payload?.message === "string" ? payload.message : "Your private profile draft is ready. Review it in My Intelligence; it has not been published.")
          : (toolResult.message || "I couldn't complete the profile draft. I'll explain exactly what information is missing rather than ask you to write a tagline.");
        return {
          status: toolResult.status === "needs_clarification" ? "needs_clarification" as const : "complete" as const,
          message: responseText,
          toolResults: [toolResult],
        };
      })()
    : immediateMemberSearchQuery
      ? await (async () => {
          const requestedName = extractRequestedMemberName(content);
          const toolResult = await registry.execute("search_members", {
            name: requestedName,
            query: searchQueryWithoutName(immediateMemberSearchQuery),
          }, toolContext, async () => false);
          const data = toolResult.data && typeof toolResult.data === "object"
            ? toolResult.data as { results?: unknown[]; searchedPublishedProfiles?: number; matchingPublishedProfiles?: number }
            : null;
          const count = Array.isArray(data?.results) ? data.results.length : 0;
          const messageText = toolResult.status === "success"
            ? count
              ? `I reviewed ${typeof data?.searchedPublishedProfiles === "number" ? data.searchedPublishedProfiles : "the"} published profiles and found ${typeof data?.matchingPublishedProfiles === "number" ? data.matchingPublishedProfiles : count} potentially relevant match${(typeof data?.matchingPublishedProfiles === "number" ? data.matchingPublishedProfiles : count) === 1 ? "" : "es"}. Here are the closest results. Details not stated on a profile remain unknown; review a profile before sending a message request.`
              : "I searched the published public profiles, but found no matching published profile for that request. That does not mean the person does not exist; there may be no suitable public profile yet."
            : (toolResult.message || "I couldn't complete that public-profile search. Please try again.");
          return {
            status: toolResult.status === "needs_clarification" ? "needs_clarification" as const : "complete" as const,
            message: messageText,
            toolResults: [toolResult],
          };
        })()
      : await runAssistantTurn(
        { conversationId, userMessage: content, purpose: "assistant" },
        trustedHistory,
        toolContext,
        registry,
        async () => false,
        privateOpportunityContext,
      );

  // Search claims are server-authored from verified database results. Never
  // allow model prose to invent candidate names or profile URLs after a search.
  const verifiedMemberSearch = "toolResults" in result ? result.toolResults.find((item) =>
    item.status === "success" && item.data && typeof item.data === "object" &&
    (item.data as Record<string, unknown>).searchType === "published_profile_request_match"
  ) : undefined;
  if (verifiedMemberSearch && (result.status === "complete" || result.status === "needs_clarification")) {
    const data = verifiedMemberSearch.data as {
      results?: unknown[];
      searchedPublishedProfiles?: number;
      matchingPublishedProfiles?: number;
    };
    const resultCount = Array.isArray(data.results) ? data.results.length : 0;
    const matchedCount = typeof data.matchingPublishedProfiles === "number" ? data.matchingPublishedProfiles : resultCount;
    const externalCount = Array.isArray((verifiedMemberSearch.data as Record<string, unknown>).externalMatches)
      ? ((verifiedMemberSearch.data as Record<string, unknown>).externalMatches as unknown[]).length
      : 0;
    result.message = resultCount || externalCount
      ? `I searched ${typeof data.searchedPublishedProfiles === "number" ? data.searchedPublishedProfiles : "the"} eligible AURACLE member profiles first and found ${matchedCount} matching member profile${matchedCount === 1 ? "" : "s"}.${externalCount ? ` I then checked approved public sources and found ${externalCount} additional external result${externalCount === 1 ? "" : "s"}.` : " I also checked approved public sources; no additional external match was returned."} Member results are prioritised. External records are separately labelled, source-linked and are not AURACLE members; contact and identity details may be unknown.`
      : "I searched eligible AURACLE member profiles first, then checked approved public sources. Neither search returned a supported match. I won't invent candidates or profile links.";
  }

  if (result.status === "failed" || result.status === "unavailable") {
    const aiError = result.status === "unavailable"
      ? "AI_PROVIDER_NOT_CONFIGURED"
      : result.reason;
    console.error("[AURACLE_CHAT_FAILURE]", {
      stage: "assistant_generation",
      conversationId,
      reason: aiError,
    });
    return NextResponse.json({
      message,
      aiError,
    }, { status: 201 });
  }

  try {
    const profileToolResult = result.toolResults.find((toolResult) =>
      toolResult.status === "success" && toolResult.data && typeof toolResult.data === "object" &&
      "status" in (toolResult.data as Record<string, unknown>) &&
      ["saved_private_draft", "preview_only"].includes(String((toolResult.data as Record<string, unknown>).status))
    );
    const profileAction = profileToolResult?.data && typeof profileToolResult.data === "object"
      ? {
          status: String((profileToolResult.data as Record<string, unknown>).status),
          message: typeof (profileToolResult.data as Record<string, unknown>).message === "string"
            ? String((profileToolResult.data as Record<string, unknown>).message) : "Your profile draft is ready to review.",
        }
      : null;

    const successfulToolData = result.toolResults
      .filter((toolResult) => toolResult.status === "success" && toolResult.data && typeof toolResult.data === "object")
      .map((toolResult) => toolResult.data as Record<string, unknown>);
    const discoveryMatches = successfulToolData
      .flatMap((data) => Array.isArray(data.results) ? data.results : [])
      .filter((item): item is {
        id: string; label: string; score: number; fairnessAdjustment: number;
        adjustedScore: number; reasons: string[]; unknowns: string[]; contactStatus?: string;
      } => !!item && typeof item === "object" &&
        typeof (item as { id?: unknown }).id === "string" &&
        typeof (item as { adjustedScore?: unknown }).adjustedScore === "number")
      .slice(0, 20);
    const publicProfileMatches = successfulToolData
      .filter((data) => data.searchType === "published_profile_request_match")
      .flatMap((data) => Array.isArray(data.results) ? data.results : [])
      .filter((item): item is {
        displayName: string; headline: string | null; bio: string | null; location: string | null;
        skills: string[] | null; services: string[] | null; products: string[] | null; experience: string | null; publicProfileUrl: string; score: number; matchedCriteria: string[]; unknowns: string[]; conflicts: string[];
      } => !!item && typeof item === "object" &&
        typeof (item as { displayName?: unknown }).displayName === "string" &&
        typeof (item as { publicProfileUrl?: unknown }).publicProfileUrl === "string")
      .slice(0, 20);

    const externalMatches = successfulToolData
      .flatMap((data) => Array.isArray(data.externalMatches) ? data.externalMatches : [])
      .filter((item): item is {
        id: string; displayName: string; profileUrl: string; source: string; sourceUrl: string;
        lastCheckedAt: string; freshness: string; identityConfidence: string; capabilities: string[];
        biography: string | null; location: string | null; evidence: Array<{claim:string;kind:string;epistemicStatus:string;sourceUrl:string;observedAt:string}>;
        contacts: Array<{channel:string;value:string;sourceUrl:string}>; connectionAvailable: boolean; label: string;
      } => !!item && typeof item === "object" &&
        typeof (item as { id?: unknown }).id === "string" &&
        typeof (item as { profileUrl?: unknown }).profileUrl === "string")
      .slice(0, 20);

    const actionPayload = { discoveryMatches, publicProfileMatches, externalMatches, profileAction };
    // Persist the assistant text and its interactive results in one database
    // round-trip so a completed search can be returned to the chat sooner.
    const { data: assistantMessage, error: assistantInsertError } = await admin.from("conversation_messages")
      .insert({
        conversation_id: conversationId,
        role: "assistant",
        content: result.message,
        action_payload: actionPayload,
      })
      .select("id,role,content,created_at,action_payload")
      .single();

    if (assistantInsertError || !assistantMessage) {
      console.error("[AURACLE_CHAT_FAILURE]", {
        stage: "assistant_message_insert",
        code: assistantInsertError?.code ?? "NO_ASSISTANT_ROW",
        message: assistantInsertError?.message ?? "Insert returned no assistant row",
        conversationId,
      });
      return NextResponse.json({ message, aiError: "ASSISTANT_MESSAGE_PERSISTENCE_FAILED" }, { status: 201 });
    }

    // Opportunity and person-fact extraction are secondary intelligence work.
    // Do not hold the user's chat response open while making two more provider calls.
    after(async () => {
      let backgroundStage = "prepare_extraction";
      try {
        const userStatements = [
          ...trustedHistory.filter((item) => item.role === "user").map((item) => item.content),
          content,
        ];
        const userSourceMessages = [
          ...(previousRows ?? []).filter((item) => item.role === "user").map((item) => ({ id: item.id, content: item.content })),
          { id: message.id, content: message.content },
        ];
        backgroundStage = "intelligence_extraction";
        const [extractedDraft, extractedFacts] = await Promise.all([
          extractOpportunityDraft(userStatements, (allKnownOpportunities ?? []).map((item) => ({
            id: item.id,
            intentType: item.intent_type,
            domain: item.domain,
            summary: item.summary,
            status: item.status,
            relationshipType: item.relationship_type,
            compensationModel: item.compensation_model,
            compensationStatus: item.compensation_status,
            weeklyHours: item.weekly_hours,
            locationMode: item.location_mode,
            durationText: item.duration_text,
            requirements: item.requirements,
            unknowns: item.unknowns,
          }))).catch(() => null),
          extractPersonFacts(userSourceMessages).catch(() => []),
        ]);

        backgroundStage = "person_fact_persistence";
            if (extractedFacts.length) {
              const { data: existingFacts } = await admin.from("person_fact_records")
                .select("fact_key,fact_value,status")
                .eq("person_id", personId)
                .in("status", ["proposed", "confirmed"])
                .limit(300);
              const knownValues = new Set((existingFacts ?? []).map((item) => `${item.fact_key}:${JSON.stringify(item.fact_value)}`));
              for (const fact of extractedFacts) {
                const key = `${fact.factKey}:${JSON.stringify(fact.value)}`;
                if (knownValues.has(key)) continue;
                await admin.from("person_fact_records").insert({
                  person_id: personId,
                  fact_key: fact.factKey,
                  fact_value: fact.value,
                  source_type: "conversation",
                  source_conversation_id: conversationId,
                  source_message_id: fact.sourceMessageId,
                  epistemic_status: "user_stated",
                  purpose: fact.purpose,
                  visibility: "private",
                  status: "proposed",
                  discoverable: false,
                });
                knownValues.add(key);
              }
            }

        backgroundStage = "opportunity_draft_persistence";
            if (extractedDraft) {
              const relatedCandidate = extractedDraft.relatedOpportunityId
                ? (allKnownOpportunities ?? []).find((item) => item.id === extractedDraft.relatedOpportunityId)
                : null;
              const { data: sameConversation } = relatedCandidate ? { data: null } : await admin.from("opportunity_drafts")
                .select("id,status,requirements,unknowns,intent_type,relationship_type,compensation_model,compensation_status,location_mode,weekly_hours,duration_text,summary,domain")
                .eq("person_id", personId)
                .eq("conversation_id", conversationId)
                .order("updated_at", { ascending: false })
                .limit(1)
                .maybeSingle();
        
              const targetId = relatedCandidate?.id ?? sameConversation?.id ?? null;
              const target = targetId
                ? await admin.from("opportunity_drafts")
                    .select("id,status,requirements,unknowns,intent_type,relationship_type,compensation_model,compensation_status,location_mode,weekly_hours,duration_text,summary,domain")
                    .eq("id", targetId)
                    .eq("person_id", personId)
                    .maybeSingle()
                : { data: null, error: null };
        
              const existing = target.data;
              // A withdrawn opportunity can be linked as historical context, but a
              // conversation extraction must never silently reopen or rewrite it.
              if (existing?.status === "withdrawn") {
                await admin.from("opportunity_conversation_links").upsert({
                  opportunity_id: existing.id,
                  conversation_id: conversationId,
                  person_id: personId,
                  relationship: "follow_up",
                }, { onConflict: "opportunity_id,conversation_id" });
              } else {
                const mergedRequirements = {
                  ...extractedDraft.requirements,
                  ...(existing?.requirements && typeof existing.requirements === "object"
                    ? existing.requirements as Record<string, unknown>
                    : {}),
                };
                const resolvedUnknowns = new Set<string>();
                for (const [key, value] of Object.entries(mergedRequirements)) {
                  const textValue = typeof value === "string" ? value.toLowerCase() : "";
                  const intentionallyOpen = /undecided|not decided|pending|to be determined|after assessing|to be agreed/.test(textValue);
                  if (!intentionallyOpen) resolvedUnknowns.add(key);
                }
                if (existing?.relationship_type && existing.relationship_type !== "undecided") {
                  resolvedUnknowns.add("relationship_type");
                  resolvedUnknowns.add("exact_relationship_type");
                }
                if (existing?.compensation_status === "defined") resolvedUnknowns.add("compensation_amount");
                if (existing?.weekly_hours !== null && existing?.weekly_hours !== undefined) resolvedUnknowns.add("weekly_hours");
                if (existing?.duration_text) resolvedUnknowns.add("duration");
                const mergedUnknowns = Array.from(new Set([
                  ...(Array.isArray(existing?.unknowns) ? existing.unknowns as string[] : []),
                  ...extractedDraft.unknowns,
                ])).filter((key) => !resolvedUnknowns.has(key));
        
                const draftRecord = {
                  person_id: personId,
                  intent_type: existing?.intent_type ?? extractedDraft.intentType,
                  domain: existing?.domain ?? extractedDraft.domain,
                  relationship_type: existing?.relationship_type ?? extractedDraft.relationshipType,
                  summary: existing?.summary ?? extractedDraft.summary,
                  requirements: mergedRequirements,
                  unknowns: mergedUnknowns,
                  status: existing?.status === "owner_confirmed" || existing?.status === "draft_ready"
                    ? existing.status : extractedDraft.status,
                  compensation_status: existing?.compensation_status ?? extractedDraft.compensationStatus,
                  location_mode: existing?.location_mode && existing.location_mode !== "unspecified"
                    ? existing.location_mode : extractedDraft.locationMode,
                  weekly_hours: existing?.weekly_hours ?? extractedDraft.weeklyHours,
                  duration_text: existing?.duration_text ?? extractedDraft.durationText,
                  compensation_model: existing?.compensation_model ??
                    (typeof extractedDraft.requirements.compensation_model === "string"
                      ? extractedDraft.requirements.compensation_model : null),
                };
        
                const saved = existing
                  ? await admin.from("opportunity_drafts").update(draftRecord).eq("id", existing.id)
                      .select("id").single()
                  : await admin.from("opportunity_drafts").insert({ ...draftRecord, conversation_id: conversationId }).select("id").single();
        
                if (saved.data?.id) {
                  await admin.from("opportunity_conversation_links").upsert({
                    opportunity_id: saved.data.id,
                    conversation_id: conversationId,
                    person_id: personId,
                    relationship: existing ? "follow_up" : "source",
                  }, { onConflict: "opportunity_id,conversation_id" });
                }
              }
            }

        backgroundStage = "conversation_timestamp_update";
        await admin.from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", conversationId)
          .eq("person_id", personId);
      } catch (cause) {
        console.error("[AURACLE_BACKGROUND_INTELLIGENCE_FAILURE]", {
          stage: backgroundStage,
          conversationId,
          errorName: cause instanceof Error ? cause.name : "UnknownError",
          errorMessage: cause instanceof Error ? cause.message : String(cause),
        });
      }
    });

    return NextResponse.json({
      message,
      assistantMessage: { ...assistantMessage, action_payload: actionPayload },
      discoveryMatches,
      profileAction,
    }, { status: 201 });
  } catch (cause) {
    console.error("[AURACLE_CHAT_FAILURE]", {
      stage: "assistant_response_finalization",
      conversationId,
      errorName: cause instanceof Error ? cause.name : "UnknownError",
      errorMessage: cause instanceof Error ? cause.message : String(cause),
    });
    return NextResponse.json({ message, aiError: "ASSISTANT_RESPONSE_FINALIZATION_FAILED" }, { status: 201 });
  }
}
