import { NextResponse } from "next/server";
import { getAuthenticatedPerson } from "@/lib/supabase/authenticated-person";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Evidence = {
  field: string;
  sourceMessageId: string;
  excerpt: string;
  basis: "explicit_identity" | "explicit_project";
};

function isRecruitmentOrOpportunityContext(title: string, content: string) {
  const text = `${title} ${content}`.toLowerCase();
  return /recruit|hiring|candidate|opportunity|find matches|find a person|looking for a programmer|job description|supplier search/.test(text);
}

function extractName(messages: Array<{ id: string; content: string; title: string }>) {
  for (const message of messages) {
    if (isRecruitmentOrOpportunityContext(message.title, message.content)) continue;
    const match = message.content.match(/\bmy name is\s+([A-Z][\p{L}'-]{1,40})/iu);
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
  if (!name && !project) {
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
  };
  const evidence: Evidence[] = [
    ...(name ? [name.evidence] : []),
    ...(project?.evidence ?? []),
  ];

  const { data: existing, error: existingError } = await admin.from("person_public_profiles")
    .select("slug,is_published").eq("person_id", personId).maybeSingle();
  if (existingError) return NextResponse.json({ error: "Unable to check your existing profile." }, { status: 500 });

  if (existing?.is_published) {
    return NextResponse.json({
      status: "preview_only",
      draft,
      evidence,
      message: "I prepared a conservative update using only direct statements about you. Review the source evidence before applying it; your live profile was not changed.",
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
    message: "I created a conservative private draft. Skills, experience level, availability and preferences are blank because I don't have reliable first-person evidence for them. Nothing has been published and matching remains off.",
  });
}
