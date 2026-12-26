import { NextResponse } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ threadId: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function loadDisclosureContext(threadId: string, personId: string) {
  const admin = createAdminClient();
  const { data: thread } = await admin.from("person_message_threads")
    .select("id,opportunity_id,participant_one_person_id,participant_two_person_id")
    .eq("id", threadId)
    .maybeSingle();
  if (!thread || ![thread.participant_one_person_id, thread.participant_two_person_id].includes(personId)) {
    return { admin, thread: null, opportunity: null, disclosure: null, isOwner: false, isRecipient: false };
  }
  const [{ data: opportunity }, { data: disclosure }] = await Promise.all([
    admin.from("opportunity_drafts")
      .select("id,person_id,intent_type,domain,relationship_type,summary,requirements,unknowns,compensation_status,compensation_model,location_mode,weekly_hours,start_at,duration_text,status")
      .eq("id", thread.opportunity_id)
      .maybeSingle(),
    admin.from("person_opportunity_disclosures")
      .select("approved_payload,approved_at,owner_person_id,recipient_person_id")
      .eq("thread_id", threadId)
      .maybeSingle(),
  ]);
  const isOwner = Boolean(opportunity && opportunity.person_id === personId && thread.participant_one_person_id === personId);
  const isRecipient = thread.participant_two_person_id === personId;
  return { admin, thread, opportunity, disclosure, isOwner, isRecipient };
}

function makePayload(opportunity: NonNullable<Awaited<ReturnType<typeof loadDisclosureContext>>["opportunity"]>) {
  return {
    summary: opportunity.summary,
    intent_type: opportunity.intent_type,
    domain: opportunity.domain,
    relationship_type: opportunity.relationship_type,
    requirements: opportunity.requirements,
    unknowns: opportunity.unknowns,
    compensation_status: opportunity.compensation_status,
    compensation_model: opportunity.compensation_model,
    location_mode: opportunity.location_mode,
    weekly_hours: opportunity.weekly_hours,
    start_at: opportunity.start_at,
    duration_text: opportunity.duration_text,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const { threadId } = await context.params;
  if (!UUID.test(threadId)) return NextResponse.json({ error: "Invalid chat." }, { status: 400 });

  const state = await loadDisclosureContext(threadId, personId);
  if (!state.thread || !state.opportunity) return NextResponse.json({ error: "Chat not found." }, { status: 404 });

  if (state.disclosure) {
    return NextResponse.json({
      disclosed: state.disclosure.approved_payload,
      approvedAt: state.disclosure.approved_at,
      isOwner: state.isOwner,
    });
  }

  if (state.isOwner) {
    return NextResponse.json({
      canApprove: state.opportunity.status === "owner_confirmed",
      preview: makePayload(state.opportunity),
    });
  }

  return NextResponse.json({ disclosed: null, canApprove: false });
}

export async function POST(_request: Request, context: RouteContext) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });
  const { threadId } = await context.params;
  if (!UUID.test(threadId)) return NextResponse.json({ error: "Invalid chat." }, { status: 400 });

  const state = await loadDisclosureContext(threadId, personId);
  if (!state.thread || !state.opportunity) return NextResponse.json({ error: "Chat not found." }, { status: 404 });
  if (!state.isOwner || state.opportunity.status !== "owner_confirmed") {
    return NextResponse.json({ error: "Only the opportunity owner can approve disclosure, and the opportunity must be owner-confirmed." }, { status: 403 });
  }
  if (state.disclosure) {
    return NextResponse.json({ error: "These opportunity details have already been disclosed in this chat.", approvedAt: state.disclosure.approved_at }, { status: 409 });
  }

  const payload = makePayload(state.opportunity);
  const { data, error } = await state.admin.from("person_opportunity_disclosures").insert({
    thread_id: threadId,
    opportunity_id: state.opportunity.id,
    owner_person_id: personId,
    recipient_person_id: state.thread.participant_two_person_id,
    approved_payload: payload,
  }).select("approved_payload,approved_at").single();

  if (error || !data) {
    if (error?.code === "23505") return NextResponse.json({ error: "Disclosure has already been approved for this person." }, { status: 409 });
    return NextResponse.json({ error: "Unable to record your disclosure approval." }, { status: 500 });
  }

  return NextResponse.json({ disclosed: data.approved_payload, approvedAt: data.approved_at }, { status: 201 });
}
