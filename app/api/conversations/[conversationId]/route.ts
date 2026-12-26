import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ conversationId: string }> };

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { conversationId } = await context.params;
  const { supabase, user } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data, error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Unable to delete conversation." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  return NextResponse.json({ deleted: true });
}
