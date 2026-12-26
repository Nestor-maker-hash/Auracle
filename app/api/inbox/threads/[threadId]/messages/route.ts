import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ threadId: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function getThreadForPerson(threadId: string, personId: string) {
  const admin = createAdminClient();
  const { data: thread, error } = await admin.from("person_message_threads")
    .select("id,participant_one_person_id,participant_two_person_id,opportunity_id")
    .eq("id", threadId)
    .maybeSingle();
  if (error || !thread) return { admin, thread: null };
  if (thread.participant_one_person_id !== personId && thread.participant_two_person_id !== personId) {
    return { admin, thread: null };
  }
  return { admin, thread };
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const { threadId } = await context.params;
  if (!UUID.test(threadId)) return NextResponse.json({ error: "Invalid chat." }, { status: 400 });

  const { admin, thread } = await getThreadForPerson(threadId, personId);
  if (!thread) return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  const { data, error } = await admin.from("person_thread_messages")
    .select("id,sender_person_id,content,created_at")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) return NextResponse.json({ error: "Unable to load chat messages." }, { status: 500 });
  return NextResponse.json({
    messages: (data ?? []).map((message) => ({
      id: message.id,
      content: message.content,
      created_at: message.created_at,
      is_mine: message.sender_person_id === personId,
    })),
  });
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const { threadId } = await context.params;
  if (!UUID.test(threadId)) return NextResponse.json({ error: "Invalid chat." }, { status: 400 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const content = body && typeof body === "object" && "content" in body && typeof body.content === "string"
    ? body.content.trim()
    : "";
  if (!content || content.length > 8000) {
    return NextResponse.json({ error: "A message between 1 and 8,000 characters is required." }, { status: 400 });
  }

  const { admin, thread } = await getThreadForPerson(threadId, personId);
  if (!thread) return NextResponse.json({ error: "Chat not found." }, { status: 404 });

  const { data: message, error } = await admin.from("person_thread_messages").insert({
    thread_id: threadId,
    sender_person_id: personId,
    content,
  }).select("id,sender_person_id,content,created_at").single();
  if (error || !message) return NextResponse.json({ error: "Unable to send this message." }, { status: 500 });

  await admin.from("person_message_threads")
    .update({ last_message_at: message.created_at, updated_at: new Date().toISOString() })
    .eq("id", threadId);

  return NextResponse.json({
    message: {
      id: message.id,
      content: message.content,
      created_at: message.created_at,
      is_mine: true,
    },
  }, { status: 201 });
}
