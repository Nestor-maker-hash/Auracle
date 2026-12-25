import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";

export const dynamic = "force-dynamic";

export async function GET() {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  const { data, error } = await supabase
    .from("conversations")
    .select("id,title,created_at,updated_at,archived_at")
    .eq("person_id", personId)
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: "Unable to load conversations." }, { status: 500 });
  return NextResponse.json({ conversations: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = typeof body === "object" && body !== null && "title" in body
    ? String(body.title).trim().slice(0, 160)
    : "New conversation";

  const { data, error } = await supabase
    .from("conversations")
    .insert({ person_id: personId, title: title || "New conversation" })
    .select("id,title,created_at,updated_at")
    .single();

  if (error || !data) return NextResponse.json({ error: "Unable to create conversation." }, { status: 500 });
  return NextResponse.json({ conversation: data }, { status: 201 });
}
