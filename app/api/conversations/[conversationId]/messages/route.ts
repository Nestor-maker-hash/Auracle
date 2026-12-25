import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";

export const dynamic = "force-dynamic";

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
  const { supabase, user } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const content = typeof body === "object" && body !== null && "content" in body
    ? String(body.content).trim()
    : "";
  if (!content || content.length > 12000) {
    return NextResponse.json({ error: "Message must contain 1–12,000 characters." }, { status: 400 });
  }

  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id,title")
    .eq("id", conversationId)
    .maybeSingle();

  if (conversationError || !conversation) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: message, error } = await supabase
    .from("conversation_messages")
    .insert({ conversation_id: conversationId, role: "user", content })
    .select("id,role,content,created_at")
    .single();

  if (error || !message) {
    return NextResponse.json({ error: "Unable to save message." }, { status: 500 });
  }

  const title = conversation.title === "New conversation"
    ? content.replace(/\\s+/g, " ").slice(0, 42)
    : conversation.title;

  await supabase
    .from("conversations")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", conversationId);

  return NextResponse.json({ message }, { status: 201 });
}
