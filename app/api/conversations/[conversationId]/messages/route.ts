import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";
import { GroqProvider } from "@/lib/ai/groq-provider";
import { registerAIProvider } from "@/lib/ai/provider";
import { runAssistantTurn } from "@/lib/ai/orchestrator";
import { AIToolRegistry } from "@/lib/ai/tool-registry";
import { AI_CONSTITUTION_VERSION } from "@/lib/ai/policy";
import type { AIMessage } from "@/lib/ai/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ conversationId: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { conversationId } = await context.params;
  const { supabase, user } = await getAuthenticatedPerson();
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
    .select("id,role,content,created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(500);

  if (error) return NextResponse.json({ error: "Unable to load messages." }, { status: 500 });
  return NextResponse.json({ messages: data ?? [] });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { conversationId } = await context.params;
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json({ error: "AURACLE AI provider is not configured." }, { status: 503 });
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
    .select("role,content")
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
    ? content.replace(/\\s+/g, " ").slice(0, 42)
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

  registerAIProvider(new GroqProvider());
  const result = await runAssistantTurn(
    { conversationId, userMessage: content, purpose: "conversation" },
    trustedHistory,
    {
      actorPersonId: personId,
      activeOrganisationId: null,
      purpose: "conversation",
      conversationId,
      constitutionVersion: AI_CONSTITUTION_VERSION,
    },
    new AIToolRegistry(),
    async () => false,
  );

  if (result.status !== "complete" && result.status !== "needs_clarification") {
    return NextResponse.json({
      message,
      aiError: result.status === "unavailable" ? "AI_PROVIDER_NOT_CONFIGURED" : result.reason,
    }, { status: 201 });
  }

  try {
    // The owner check above is mandatory before using the privileged client.
    const admin = createAdminClient();
    const { data: assistantMessage, error: assistantInsertError } = await admin
      .from("conversation_messages")
      .insert({ conversation_id: conversationId, role: "assistant", content: result.message })
      .select("id,role,content,created_at")
      .single();

    if (assistantInsertError || !assistantMessage) {
      return NextResponse.json({ message, aiError: "ASSISTANT_MESSAGE_PERSISTENCE_FAILED" }, { status: 201 });
    }

    await admin
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("person_id", personId);

    return NextResponse.json({ message, assistantMessage }, { status: 201 });
  } catch {
    return NextResponse.json({ message, aiError: "ASSISTANT_MESSAGE_PERSISTENCE_FAILED" }, { status: 201 });
  }
}
