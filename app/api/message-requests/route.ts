import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET() {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  const admin = createAdminClient();
  const { data, error } = await admin.from("message_requests")
    .select("id,opportunity_id,sender_person_id,recipient_person_id,message,status,created_at,updated_at,responded_at")
    .or(`sender_person_id.eq.${personId},recipient_person_id.eq.${personId}`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: "Unable to load message requests." }, { status: 500 });

  const { data: threads, error: threadsError } = await admin.from("person_message_threads")
    .select("id,request_id,opportunity_id,participant_one_person_id,participant_two_person_id,created_at,last_message_at")
    .or(`participant_one_person_id.eq.${personId},participant_two_person_id.eq.${personId}`)
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (threadsError) return NextResponse.json({ error: "Unable to load your chats." }, { status: 500 });

  const opportunityIds = Array.from(new Set([
    ...(data ?? []).map((item) => item.opportunity_id),
    ...(threads ?? []).map((item) => item.opportunity_id),
  ].filter((id): id is string => typeof id === "string" && id.length > 0)));
  const { data: opportunities } = opportunityIds.length
    ? await admin.from("opportunity_drafts").select("id,summary,intent_type").in("id", opportunityIds)
    : { data: [] };
  const summaries = new Map((opportunities ?? []).map((item) => [item.id, item]));
  const threadIds = (threads ?? []).map((item) => item.id);
  const counterpartIds = Array.from(new Set([
    ...(data ?? []).map((item) => item.sender_person_id === personId ? item.recipient_person_id : item.sender_person_id),
    ...(threads ?? []).map((item) => item.participant_one_person_id === personId ? item.participant_two_person_id : item.participant_one_person_id),
  ]));
  const { data: publicProfiles } = counterpartIds.length
    ? await admin.from("person_public_profiles")
      .select("person_id,slug,display_name,headline,bio,location_label,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url")
      .in("person_id", counterpartIds)
      .eq("is_published", true)
    : { data: [] };
  const profilesByPerson = new Map((publicProfiles ?? []).map((profile) => [profile.person_id, {
    slug: profile.slug,
    display_name: profile.display_name,
    headline: profile.headline,
    bio: profile.bio,
    location_label: profile.location_label,
    experience_summary: profile.experience_summary,
    experience_level: profile.experience_level,
    availability: profile.availability,
    skills: profile.skills,
    interests: profile.interests,
    languages: profile.languages,
    services: profile.services,
    products: profile.products,
    work_preferences: profile.work_preferences,
    portfolio_url: profile.portfolio_url,
    website_url: profile.website_url,
  }]));
  const threadByRequest = new Map((threads ?? []).map((thread) => [thread.request_id, thread.id]));
  const { data: latestMessages } = threadIds.length
    ? await admin.from("person_thread_messages")
      .select("thread_id,content,sender_person_id,created_at")
      .in("thread_id", threadIds)
      .order("created_at", { ascending: false })
    : { data: [] };
  const latestByThread = new Map<string, { content: string; sender_person_id: string; created_at: string }>();
  for (const message of latestMessages ?? []) {
    if (!latestByThread.has(message.thread_id)) latestByThread.set(message.thread_id, message);
  }
  return NextResponse.json({
    requests: (data ?? []).map((item) => ({
      id: item.id,
      message: item.message,
      threadId: threadByRequest.get(item.id) ?? null,
      otherPerson: profilesByPerson.get(item.sender_person_id === personId ? item.recipient_person_id : item.sender_person_id) ?? null,
      status: item.status,
      created_at: item.created_at,
      updated_at: item.updated_at,
      responded_at: item.responded_at,
      // The recipient sees only the request itself, never the recruiter's private search context.
      opportunity: item.sender_person_id === personId ? summaries.get(item.opportunity_id) ?? null : null,
      direction: item.sender_person_id === personId ? "outgoing" : "incoming",
    })),
    threads: (threads ?? []).map((thread) => ({
      id: thread.id,
      created_at: thread.created_at,
      otherPerson: profilesByPerson.get(thread.participant_one_person_id === personId ? thread.participant_two_person_id : thread.participant_one_person_id) ?? null,
      last_message_at: thread.last_message_at,
      // The recruiter (participant one) may see their own opportunity context; the contacted person may not.
      opportunity: thread.participant_one_person_id === personId ? summaries.get(thread.opportunity_id) ?? null : null,
      last_message: latestByThread.get(thread.id)?.content ?? "",
      last_message_is_mine: latestByThread.get(thread.id)?.sender_person_id === personId,
    })),
  });
}

export async function POST(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid message request." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const recipientPersonId = typeof input.recipientPersonId === "string" ? input.recipientPersonId : "";
  const matchResultId = typeof input.matchResultId === "string" ? input.matchResultId : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (message.length < 1 || message.length > 4000) {
    return NextResponse.json({ error: "A 1–4,000 character message is required." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Direct contact from a published public profile does not require an opportunity or match record.
  if (recipientPersonId) {
    if (!UUID.test(recipientPersonId)) {
      return NextResponse.json({ error: "A valid public profile recipient is required." }, { status: 400 });
    }
    if (recipientPersonId === personId) {
      return NextResponse.json({ error: "You cannot send a message request to yourself." }, { status: 400 });
    }

    const { data: profile } = await admin.from("person_public_profiles")
      .select("person_id,allow_message_requests")
      .eq("person_id", recipientPersonId)
      .eq("is_published", true)
      .maybeSingle();
    if (!profile) {
      return NextResponse.json({ error: "This public profile is no longer available." }, { status: 404 });
    }
    if (profile.allow_message_requests === false) {
      return NextResponse.json({ error: "This member is not accepting new message requests." }, { status: 403 });
    }

    const { data: existing } = await admin.from("message_requests")
      .select("id,status")
      .eq("sender_person_id", personId)
      .eq("recipient_person_id", recipientPersonId)
      .is("opportunity_id", null)
      .in("status", ["pending", "accepted"])
      .maybeSingle();
    if (existing) {
      return NextResponse.json({
        error: existing.status === "accepted"
          ? "You are already connected. Open your Inbox to continue the conversation."
          : "Your message request is already waiting for a response.",
        request: existing,
      }, { status: 409 });
    }

    const { data: created, error } = await admin.from("message_requests").insert({
      match_result_id: null,
      opportunity_id: null,
      sender_person_id: personId,
      recipient_person_id: recipientPersonId,
      message,
      status: "pending",
    }).select("id,status,created_at").single();
    if (error || !created) {
      if (error?.code === "23505") {
        return NextResponse.json({ error: "A message request is already active with this member." }, { status: 409 });
      }
      return NextResponse.json({ error: "Unable to send this message request." }, { status: 500 });
    }
    return NextResponse.json({ request: created }, { status: 201 });
  }

  if (!UUID.test(matchResultId)) {
    return NextResponse.json({ error: "A valid match or public profile recipient is required." }, { status: 400 });
  }
  const { data: match } = await admin.from("opportunity_match_results")
    .select("id,candidate_person_id,run_id")
    .eq("id", matchResultId)
    .maybeSingle();
  if (!match) return NextResponse.json({ error: "This match is no longer available." }, { status: 404 });

  const { data: run } = await admin.from("opportunity_match_runs")
    .select("id,requester_person_id,opportunity_id")
    .eq("id", match.run_id)
    .maybeSingle();
  if (!run || run.requester_person_id !== personId) {
    return NextResponse.json({ error: "You cannot contact a person from another account's match run." }, { status: 403 });
  }

  const { data: opportunity } = await admin.from("opportunity_drafts")
    .select("id,status")
    .eq("id", run.opportunity_id)
    .eq("person_id", personId)
    .maybeSingle();
  if (!opportunity || opportunity.status !== "owner_confirmed") {
    return NextResponse.json({ error: "Confirm the opportunity before sending a message request." }, { status: 409 });
  }

  const { data: recipientProfile } = await admin.from("person_public_profiles").select("allow_message_requests").eq("person_id", match.candidate_person_id).eq("is_published", true).maybeSingle();
  if (!recipientProfile || recipientProfile.allow_message_requests === false) {
    return NextResponse.json({ error: "This member is not accepting new message requests." }, { status: 403 });
  }

  const { data: consentFacts } = await admin.from("person_fact_records")
    .select("id,expires_at")
    .eq("person_id", match.candidate_person_id)
    .eq("discoverable", true)
    .eq("status", "confirmed")
    .eq("purpose", "opportunity_matching")
    .limit(50);
  const hasCurrentConsent = (consentFacts ?? []).some((fact) =>
    !fact.expires_at || new Date(fact.expires_at).getTime() > Date.now()
  );
  if (!hasCurrentConsent) {
    return NextResponse.json({ error: "This member is no longer available for discovery." }, { status: 409 });
  }

  const { data: created, error } = await admin.from("message_requests").insert({
    match_result_id: matchResultId,
    opportunity_id: run.opportunity_id,
    sender_person_id: personId,
    recipient_person_id: match.candidate_person_id,
    message,
    status: "pending",
  }).select("id,status,created_at").single();
  if (error || !created) {
    if (error?.code === "23505") return NextResponse.json({ error: "A message request has already been sent for this opportunity." }, { status: 409 });
    return NextResponse.json({ error: "Unable to send this message request." }, { status: 500 });
  }

  const { data: ownerConversations } = await admin.from("conversations")
    .select("id").eq("person_id", personId).limit(100);
  const conversationIds = (ownerConversations ?? []).map((item) => item.id);
  if (conversationIds.length) {
    const { data: actionMessages } = await admin.from("conversation_messages")
      .select("id,action_payload")
      .eq("role", "assistant")
      .in("conversation_id", conversationIds)
      .not("action_payload", "is", null)
      .limit(500);
    for (const actionMessage of actionMessages ?? []) {
      const payload = actionMessage.action_payload as { discoveryMatches?: Array<Record<string, unknown>> };
      if (!Array.isArray(payload.discoveryMatches) || !payload.discoveryMatches.some((item) => item.id === matchResultId)) continue;
      const updatedPayload = {
        ...payload,
        discoveryMatches: payload.discoveryMatches.map((item) =>
          item.id === matchResultId ? { ...item, contactStatus: "pending" } : item
        ),
      };
      await admin.from("conversation_messages").update({ action_payload: updatedPayload }).eq("id", actionMessage.id);
    }
  }

  const { error: exposureError } = await admin.from("opportunity_match_exposures").insert({
    run_id: run.id,
    match_result_id: matchResultId,
    opportunity_id: run.opportunity_id,
    requester_person_id: personId,
    candidate_person_id: match.candidate_person_id,
    exposure_type: "message_requested",
  });
  if (exposureError) {
    return NextResponse.json({ error: "The request was created, but opportunity accounting needs attention.", request: created }, { status: 201 });
  }
  return NextResponse.json({ request: created }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const { user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid response." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const requestId = typeof input.requestId === "string" ? input.requestId : "";
  const decision = input.decision;
  if (!UUID.test(requestId) || !["accept", "decline"].includes(String(decision))) {
    return NextResponse.json({ error: "A valid message request decision is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: messageRequest } = await admin.from("message_requests")
    .select("id,status,recipient_person_id")
    .eq("id", requestId)
    .maybeSingle();
  if (!messageRequest || messageRequest.recipient_person_id !== personId) {
    return NextResponse.json({ error: "Incoming message request not found." }, { status: 404 });
  }
  if (messageRequest.status !== "pending") {
    return NextResponse.json({ error: "This message request has already been answered." }, { status: 409 });
  }

  if (decision === "accept") {
    const { data: threadId, error } = await admin.rpc("rp_accept_person_message_request", {
      p_request_id: requestId,
      p_recipient_person_id: personId,
    });
    if (error || !threadId) return NextResponse.json({ error: "Unable to accept this request and open its private chat." }, { status: 500 });
    return NextResponse.json({
      request: { id: requestId, status: "accepted", responded_at: new Date().toISOString() },
      threadId,
    });
  }

  const { data, error } = await admin.from("message_requests")
    .update({ status: "declined", responded_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("recipient_person_id", personId)
    .eq("status", "pending")
    .select("id,status,responded_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Unable to save your response." }, { status: 500 });
  return NextResponse.json({ request: data });
}
