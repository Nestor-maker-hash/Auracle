import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const FACT_KEYS = new Set([
  "skills", "interests", "experience_level", "learning_goals",
  "languages", "work_preferences", "availability",
  "location_preference", "professional_summary", "portfolio_url",
  "product_categories", "services_offered", "supply_capabilities",
]);
const PURPOSES = new Set(["profile_building", "opportunity_matching", "supply_discovery"]);
const INTENTS = new Set([
  "find_person", "offer_work", "seek_work", "source_product_service",
  "offer_product_service", "partnership", "other",
]);
const RELATIONSHIPS = new Set([
  "employment", "paid_contract", "internship", "apprenticeship",
  "mentorship", "volunteering", "partnership", "undecided",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonWithin(value: unknown, maxBytes: number): boolean {
  try {
    return new TextEncoder().encode(JSON.stringify(value)).byteLength <= maxBytes;
  } catch {
    return false;
  }
}

export async function GET() {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  const admin = createAdminClient();
  const [factsResult, opportunitiesResult, profileResult] = await Promise.all([
    supabase.from("person_fact_records")
      .select("id,fact_key,fact_value,source_type,source_conversation_id,source_message_id,epistemic_status,purpose,visibility,status,discoverable,observed_at,confirmed_at,expires_at,created_at,updated_at")
      .eq("person_id", personId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("opportunity_drafts")
      .select("id,conversation_id,intent_type,domain,relationship_type,summary,requirements,unknowns,status,compensation_status,location_mode,weekly_hours,start_at,duration_text,compensation_model,schema_version,created_at,updated_at")
      .eq("person_id", personId)
      .order("updated_at", { ascending: false })
      .limit(50),
    admin.from("person_public_profiles")
      .select("slug,display_name,headline,bio,location_label,experience_summary,experience_level,availability,skills,interests,languages,services,products,work_preferences,portfolio_url,website_url,is_published,allow_matching,published_at,updated_at,profile_field_evidence,private_draft")
      .eq("person_id", personId)
      .maybeSingle(),
  ]);

  if (factsResult.error || opportunitiesResult.error || profileResult.error) {
    return NextResponse.json({ error: "Unable to load private intelligence." }, { status: 500 });
  }

  return NextResponse.json({
    facts: factsResult.data ?? [],
    opportunities: opportunitiesResult.data ?? [],
    profile: profileResult.data ?? null,
  });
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
  if (!isRecord(body) || typeof body.kind !== "string") {
    return NextResponse.json({ error: "A valid intelligence proposal is required." }, { status: 400 });
  }

  const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
  if (!UUID.test(conversationId)) {
    return NextResponse.json({ error: "A valid source conversation is required." }, { status: 400 });
  }

  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("person_id", personId)
    .maybeSingle();
  if (!conversation) {
    return NextResponse.json({ error: "Source conversation not found." }, { status: 404 });
  }

  const admin = createAdminClient();

  if (body.kind === "fact_proposal") {
    if (
      typeof body.factKey !== "string" || !FACT_KEYS.has(body.factKey) ||
      !PURPOSES.has(String(body.purpose)) ||
      !["user_stated", "inferred"].includes(String(body.epistemicStatus)) ||
      !("value" in body) || !jsonWithin(body.value, 16_384)
    ) {
      return NextResponse.json({ error: "Invalid fact proposal." }, { status: 400 });
    }

    const sourceMessageId = typeof body.sourceMessageId === "string" ? body.sourceMessageId : "";
    if (!UUID.test(sourceMessageId)) {
      return NextResponse.json({ error: "A source user message is required." }, { status: 400 });
    }
    const { data: sourceMessage } = await supabase
      .from("conversation_messages")
      .select("id")
      .eq("id", sourceMessageId)
      .eq("conversation_id", conversationId)
      .eq("role", "user")
      .maybeSingle();
    if (!sourceMessage) {
      return NextResponse.json({ error: "Source user message not found." }, { status: 404 });
    }

    const { data, error } = await admin.from("person_fact_records").insert({
      person_id: personId,
      fact_key: body.factKey,
      fact_value: body.value,
      source_type: "conversation",
      source_conversation_id: conversationId,
      source_message_id: sourceMessageId,
      epistemic_status: body.epistemicStatus,
      purpose: body.purpose,
      visibility: "private",
      status: "proposed",
    }).select("id,fact_key,fact_value,epistemic_status,purpose,status,created_at").single();

    if (error || !data) {
      return NextResponse.json({ error: "Unable to save fact proposal." }, { status: 500 });
    }
    return NextResponse.json({ fact: data }, { status: 201 });
  }

  if (body.kind === "opportunity_draft") {
    const intentType = typeof body.intentType === "string" ? body.intentType : "";
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";
    const requirements = body.requirements ?? {};
    const unknowns = body.unknowns ?? [];
    const relationshipType = body.relationshipType === null || body.relationshipType === undefined
      ? null
      : String(body.relationshipType);
    const locationMode = body.locationMode === undefined ? "unspecified" : String(body.locationMode);
    const compensationStatus = body.compensationStatus === undefined ? "undecided" : String(body.compensationStatus);
    const weeklyHours = body.weeklyHours === undefined || body.weeklyHours === null ? null : body.weeklyHours;
    const durationText = body.durationText === undefined || body.durationText === null ? null : String(body.durationText);
    const compensationModel = body.compensationModel === undefined || body.compensationModel === null ? null : String(body.compensationModel);

    if (
      !INTENTS.has(intentType) || summary.length < 1 || summary.length > 4000 ||
      !isRecord(requirements) || !jsonWithin(requirements, 32_768) ||
      !Array.isArray(unknowns) || unknowns.some((item) => typeof item !== "string" || item.length > 200) ||
      !jsonWithin(unknowns, 8192) ||
      (relationshipType !== null && !RELATIONSHIPS.has(relationshipType)) ||
      !["unspecified", "remote", "hybrid", "on_site"].includes(locationMode) ||
      !["undecided", "discussing", "defined"].includes(compensationStatus) ||
      (compensationModel !== null && !["salary", "hourly", "fixed_fee", "equity", "unpaid", "negotiable", "undecided"].includes(compensationModel)) ||
      (weeklyHours !== null && (!Number.isInteger(weeklyHours) || Number(weeklyHours) < 1 || Number(weeklyHours) > 80)) ||
      (durationText !== null && durationText.length > 160)
    ) {
      return NextResponse.json({ error: "Invalid opportunity draft." }, { status: 400 });
    }

    const draft = {
      person_id: personId,
      conversation_id: conversationId,
      intent_type: intentType,
      domain: typeof body.domain === "string" ? body.domain.slice(0, 120) : null,
      relationship_type: relationshipType,
      summary,
      requirements,
      unknowns,
      status: "exploring",
      compensation_status: compensationStatus,
      compensation_model: compensationModel,
      location_mode: locationMode,
      weekly_hours: weeklyHours,
      duration_text: durationText,
    };

    const { data: existing } = await admin.from("opportunity_drafts")
      .select("id,status,intent_type")
      .eq("person_id", personId)
      .eq("conversation_id", conversationId)
      .in("status", ["exploring", "clarifying", "draft_ready", "owner_confirmed"])
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const result = existing
      ? await admin.from("opportunity_drafts").update({ ...draft, intent_type: existing.intent_type, status: existing.status }).eq("id", existing.id)
          .select("id,intent_type,summary,requirements,unknowns,status,compensation_status,compensation_model,location_mode,weekly_hours,duration_text,updated_at").single()
      : await admin.from("opportunity_drafts").insert(draft)
          .select("id,intent_type,summary,requirements,unknowns,status,compensation_status,compensation_model,location_mode,weekly_hours,duration_text,created_at,updated_at").single();

    if (!result.error && result.data) {
      await admin.from("opportunity_conversation_links").upsert({
        opportunity_id: result.data.id,
        conversation_id: conversationId,
        person_id: personId,
        relationship: existing ? "follow_up" : "source",
      }, { onConflict: "opportunity_id,conversation_id" });
    }

    if (result.error || !result.data) {
      return NextResponse.json({ error: "Unable to save opportunity draft." }, { status: 500 });
    }
    return NextResponse.json({ opportunity: result.data }, { status: existing ? 200 : 201 });
  }

  return NextResponse.json({ error: "Unsupported intelligence proposal." }, { status: 400 });
}

export async function PATCH(request: NextRequest) {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (
    !isRecord(body) ||
    typeof body.kind !== "string" ||
    (body.kind !== "fact_discovery" && typeof body.decision !== "string")
  ) {
    return NextResponse.json({ error: "A valid owner decision is required." }, { status: 400 });
  }

  const admin = createAdminClient();

  if (body.kind === "fact_decision") {
    const factId = typeof body.factId === "string" ? body.factId : "";
    const decision = typeof body.decision === "string" ? body.decision : "";
    if (!UUID.test(factId) || !["confirm", "reject", "withdraw"].includes(decision)) {
      return NextResponse.json({ error: "Invalid fact decision." }, { status: 400 });
    }

    const { data: fact } = await supabase.from("person_fact_records")
      .select("id,status")
      .eq("id", factId)
      .eq("person_id", personId)
      .maybeSingle();
    if (!fact) return NextResponse.json({ error: "Fact proposal not found." }, { status: 404 });

    let update: Record<string, unknown>;
    let allowedStatuses: string[];
    if (decision === "confirm") {
      if (fact.status !== "proposed") {
        return NextResponse.json({ error: "Only proposed facts can be confirmed." }, { status: 409 });
      }
      update = { status: "confirmed", epistemic_status: "user_confirmed", confirmed_at: new Date().toISOString() };
      allowedStatuses = ["proposed"];
    } else if (decision === "reject") {
      if (fact.status !== "proposed") {
        return NextResponse.json({ error: "Only proposed facts can be rejected." }, { status: 409 });
      }
      update = { status: "rejected", confirmed_at: null };
      allowedStatuses = ["proposed"];
    } else {
      if (!["proposed", "confirmed"].includes(fact.status)) {
        return NextResponse.json({ error: "This fact can no longer be withdrawn." }, { status: 409 });
      }
      update = { status: "withdrawn", confirmed_at: null, discoverable: false };
      allowedStatuses = ["proposed", "confirmed"];
    }

    const { data, error } = await admin.from("person_fact_records")
      .update(update)
      .eq("id", factId)
      .eq("person_id", personId)
      .in("status", allowedStatuses)
      .select("id,fact_key,fact_value,epistemic_status,purpose,status,confirmed_at,updated_at")
      .single();
    if (error || !data) return NextResponse.json({ error: "Unable to apply fact decision." }, { status: 500 });
    return NextResponse.json({ fact: data });
  }

  if (body.kind === "fact_discovery") {
    const factId = typeof body.factId === "string" ? body.factId : "";
    const discoverable = body.discoverable;
    if (!UUID.test(factId) || typeof discoverable !== "boolean") {
      return NextResponse.json({ error: "Invalid discovery preference." }, { status: 400 });
    }

    const { data: fact } = await supabase.from("person_fact_records")
      .select("id,status,purpose,epistemic_status")
      .eq("id", factId)
      .eq("person_id", personId)
      .maybeSingle();
    if (!fact) return NextResponse.json({ error: "Fact not found." }, { status: 404 });
    if (discoverable && (
      fact.status !== "confirmed" ||
      fact.purpose !== "opportunity_matching" ||
      !["user_confirmed", "independently_verified"].includes(fact.epistemic_status)
    )) {
      return NextResponse.json({ error: "Only owner-confirmed opportunity-matching facts can be made discoverable." }, { status: 409 });
    }

    const { data, error } = await admin.from("person_fact_records")
      .update({ discoverable })
      .eq("id", factId)
      .eq("person_id", personId)
      .select("id,discoverable")
      .single();
    if (error || !data) return NextResponse.json({ error: "Unable to update discovery preference." }, { status: 500 });
    return NextResponse.json({ fact: data });
  }

  if (body.kind === "opportunity_decision") {
    const opportunityId = typeof body.opportunityId === "string" ? body.opportunityId : "";
    const decision = typeof body.decision === "string" ? body.decision : "";
    if (!UUID.test(opportunityId) || !["confirm", "withdraw", "reopen"].includes(decision)) {
      return NextResponse.json({ error: "Invalid opportunity decision." }, { status: 400 });
    }

    const { data: opportunity } = await supabase.from("opportunity_drafts")
      .select("id,status")
      .eq("id", opportunityId)
      .eq("person_id", personId)
      .maybeSingle();
    if (!opportunity) return NextResponse.json({ error: "Opportunity draft not found." }, { status: 404 });

    let updateStatus: string;
    let allowedStatuses: string[];
    if (decision === "confirm") {
      if (opportunity.status !== "draft_ready") {
        return NextResponse.json({ error: "This draft still needs clarification before it can be confirmed." }, { status: 409 });
      }
      updateStatus = "owner_confirmed";
      allowedStatuses = ["draft_ready"];
    } else if (decision === "withdraw") {
      if (!["exploring", "clarifying", "draft_ready", "owner_confirmed"].includes(opportunity.status)) {
        return NextResponse.json({ error: "This opportunity can no longer be withdrawn." }, { status: 409 });
      }
      updateStatus = "withdrawn";
      allowedStatuses = ["exploring", "clarifying", "draft_ready", "owner_confirmed"];
    } else {
      if (opportunity.status !== "withdrawn") {
        return NextResponse.json({ error: "Only withdrawn opportunities can be reopened." }, { status: 409 });
      }
      updateStatus = "exploring";
      allowedStatuses = ["withdrawn"];
    }

    const { data, error } = await admin.from("opportunity_drafts")
      .update({ status: updateStatus })
      .eq("id", opportunityId)
      .eq("person_id", personId)
      .in("status", allowedStatuses)
      .select("id,intent_type,summary,unknowns,status,updated_at")
      .single();
    if (error || !data) return NextResponse.json({ error: "Unable to apply opportunity decision." }, { status: 500 });
    return NextResponse.json({ opportunity: data });
  }

  return NextResponse.json({ error: "Unsupported owner decision." }, { status: 400 });
}
