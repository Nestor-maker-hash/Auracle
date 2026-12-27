import { NextResponse } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Evidence = {
  field: string;
  sourceMessageId: string;
  excerpt: string;
  basis: "explicit_identity" | "explicit_project" | "user_confirmed_fact";
};

function isRecruitmentOrOpportunityContext(title: string, content: string) {
  const text = `${title} ${content}`.toLowerCase();
  return /recruit|hiring|candidate|opportunity|find matches|find a person|looking for a programmer|job description|supplier search/.test(text);
}

function extractName(messages: Array<{ id: string; content: string; title: string }>) {
  for (const message of messages) {
    if (isRecruitmentOrOpportunityContext(message.title, message.content)) continue;
    const match = message.content.match(/\bmy name is\s+([A-Z][\p{L}'-]{1,40}(?:\s+[A-Z][\p{L}'-]{1,40}){0,3})/iu);
    if (match) return { value: match[1], evidence: { field: "display_name", sourceMessageId: message.id, excerpt: match[0], basis: "explicit_identity" as const } };
  }
  return null;
}

function extractProject(messages: Array<{ id: string; content: string; title: string }>) {
  for (const message of messages) {
    const text = message.content.trim();
    if (!/\bI(?:'m| am) building\s+AURACLE\b/i.test(text)) continue;
    const evidence: Evidence[] = [{
      field: "headline",
      sourceMessageId: message.id,
      excerpt: text.slice(0, 280),
      basis: "explicit_project",
    }, {
      field: "bio",
      sourceMessageId: message.id,
      excerpt: text.slice(0, 500),
      basis: "explicit_project",
    }];
    const stack = text.match(/using\s+([^.!?\n]{3,180})/i);
    return {
      headline: "Building AURACLE",
      bio: stack
        ? `I’m building AURACLE, an AI-first platform. The project uses ${stack[1].trim()}.`
        : "I’m building AURACLE, an AI-first platform.",
      experience_summary: "Building the AURACLE project.",
      products: ["AURACLE"],
      evidence: [...evidence, {
        field: "experience_summary",
        sourceMessageId: message.id,
        excerpt: text.slice(0, 500),
        basis: "explicit_project" as const,
      }, {
        field: "products",
        sourceMessageId: message.id,
        excerpt: text.slice(0, 280),
        basis: "explicit_project" as const,
      }],
    };
  }
  return null;
}

export async function POST() {
  const { supabase, user, personId } = await getAuthenticatedPerson();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!personId) return NextResponse.json({ error: "Person identity is not provisioned yet." }, { status: 409 });

  const { data: conversations, error: conversationsError } = await supabase
    .from("conversations").select("id,title").eq("person_id", personId).limit(100);
  if (conversationsError) return NextResponse.json({ error: "Unable to load your AURACLE context." }, { status: 500 });

  const ids = (conversations ?? []).map((item) => item.id);
  if (!ids.length) return NextResponse.json({ error: "I need some conversations with you before I can prepare a profile." }, { status: 409 });

  const admin = createAdminClient();
  const { data: messages, error: messagesError } = await admin.from("conversation_messages")
    .select("id,conversation_id,content,created_at")
    .in("conversation_id", ids).eq("role", "user")
    .order("created_at", { ascending: false }).limit(250);
  if (messagesError) return NextResponse.json({ error: "Unable to read your conversation history." }, { status: 500 });

  const titles = new Map((conversations ?? []).map((item) => [item.id, String(item.title ?? "")]));
  const source = (messages ?? []).map((item) => ({
    id: String(item.id),
    content: String(item.content ?? "").trim(),
    title: titles.get(item.conversation_id) ?? "",
  })).filter((item) => item.content);

  const name = extractName(source);
  const project = extractProject(source);

  const { data: confirmedFacts, error: factsError } = await admin.from("person_fact_records")
    .select("id,fact_key,fact_value,source_message_id,epistemic_status")
    .eq("person_id", personId)
    .eq("status", "confirmed")
    .in("epistemic_status", ["user_confirmed", "user_stated"])
    .not("source_message_id", "is", null)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (factsError) return NextResponse.json({ error: "Unable to load your confirmed private profile facts." }, { status: 500 });

  const confirmedProfileFields: Record<string, unknown> = {};
  const factEvidence: Evidence[] = [];
  const fieldMap: Record<string, string> = {
    skills: "skills",
    interests: "interests",
    experience_level: "experience_level",
    languages: "languages",
    work_preferences: "work_preferences",
    availability: "availability",
    professional_summary: "bio",
    portfolio_url: "portfolio_url",
    product_categories: "products",
    services_offered: "services",
  };
  for (const fact of confirmedFacts ?? []) {
    const field = fieldMap[String(fact.fact_key)];
    if (!field || field in confirmedProfileFields) continue;
    const value = fact.fact_value;
    const valid = typeof value === "string" ? value.trim().length > 0
      : Array.isArray(value) && value.every((item) => typeof item === "string" && item.trim().length > 0);
    if (!valid) continue;
    confirmedProfileFields[field] = value;
    factEvidence.push({
      field,
      sourceMessageId: String(fact.source_message_id),
      excerpt: (typeof value === "string" ? value : value.join(", ")).slice(0, 500),
      basis: "user_confirmed_fact",
    });
  }
  if (!name && !project && factEvidence.length === 0) {
    return NextResponse.json({
      error: "I couldn't find enough first-person information to create a reliable profile. Tell me your name or describe something you personally do or build.",
    }, { status: 422 });
  }

  const draft = {
    display_name: name?.value ?? "",
    headline: project?.headline ?? "",
    bio: project?.bio ?? "",
    location_label: "",
    experience_summary: project?.experience_summary ?? "",
    experience_level: "",
    availability: "",
    skills: [],
    interests: [],
    languages: [],
    services: [],
    products: project?.products ?? [],
    work_preferences: [],
    portfolio_url: "",
    website_url: "",
    ...confirmedProfileFields,
  };
  const evidence: Evidence[] = [
    ...(name ? [name.evidence] : []),
    ...(project?.evidence ?? []),
    ...factEvidence,
  ];

  const { data: existing, error: existingError } = await admin.from("person_public_profiles")
    .select("slug,is_published").eq("person_id", personId).maybeSingle();
  if (existingError) return NextResponse.json({ error: "Unable to check your existing profile." }, { status: 500 });

  if (existing?.is_published) {
    const privateDraft = {
      profile: draft,
      evidence,
      generated_at: new Date().toISOString(),
    };
    const { error: draftSaveError } = await admin.from("person_public_profiles")
      .update({ private_draft: privateDraft })
      .eq("person_id", personId);
    if (draftSaveError) {
      return NextResponse.json({ error: "I prepared the profile update, but couldn't save the private draft." }, { status: 500 });
    }
    return NextResponse.json({
      status: "saved_private_draft",
      draft,
      evidence,
      message: "I saved a new private profile draft for you to review. Your published profile has not been changed, and matching settings remain untouched.",
    });
  }

  const slug = existing?.slug || draft.display_name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || `member-${personId.slice(0, 8)}`;
  const { error: saveError } = await admin.from("person_public_profiles").upsert({
    person_id: personId,
    ...draft,
    slug,
    profile_field_evidence: evidence,
    is_published: false,
    allow_matching: false,
    published_at: null,
  }, { onConflict: "person_id" });
  if (saveError) return NextResponse.json({ error: "I prepared your profile, but couldn't save the private draft." }, { status: 500 });

  return NextResponse.json({
    status: "saved_private_draft",
    draft,
    evidence,
    message: "I created your private profile draft using your own explicit conversation statements and confirmed private facts. Unsupported fields remain blank. Nothing has been published and matching remains off.",
  });
}
