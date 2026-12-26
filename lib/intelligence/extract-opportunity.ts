import { GroqProvider } from "@/lib/ai/groq-provider";

export type ExtractedOpportunityDraft = {
  intentType: "find_person" | "offer_work" | "seek_work" | "source_product_service" | "offer_product_service" | "partnership" | "other";
  domain: string | null;
  relationshipType: "employment" | "paid_contract" | "internship" | "apprenticeship" | "mentorship" | "volunteering" | "partnership" | "undecided" | null;
  summary: string;
  requirements: Record<string, unknown>;
  unknowns: string[];
  status: "exploring" | "clarifying" | "draft_ready";
  compensationStatus: "undecided" | "discussing" | "defined";
  locationMode: "unspecified" | "remote" | "hybrid" | "on_site";
  weeklyHours: number | null;
  durationText: string | null;
  relatedOpportunityId: string | null;
};

const INTENTS = new Set(["find_person", "offer_work", "seek_work", "source_product_service", "offer_product_service", "partnership", "other"]);
const RELATIONSHIPS = new Set(["employment", "paid_contract", "internship", "apprenticeship", "mentorship", "volunteering", "partnership", "undecided"]);
const STATUSES = new Set(["exploring", "clarifying", "draft_ready"]);
const COMPENSATION = new Set(["undecided", "discussing", "defined"]);
const LOCATIONS = new Set(["unspecified", "remote", "hybrid", "on_site"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(trimmed.slice(start, end + 1)) as unknown; } catch { return null; }
}

/**
 * Extracts only an opportunity/request from user-authored conversation statements.
 * The model output is treated as untrusted and validated before persistence.
 */
export async function extractOpportunityDraft(
  userStatements: string[],
  existingOpportunities: Array<{
    id: string;
    intentType: string;
    domain: string | null;
    summary: string;
    status?: string;
    relationshipType?: string | null;
    compensationModel?: string | null;
    compensationStatus?: string | null;
    weeklyHours?: number | null;
    locationMode?: string | null;
    durationText?: string | null;
    requirements?: Record<string, unknown>;
    unknowns?: string[];
  }> = [],
): Promise<ExtractedOpportunityDraft | null> {
  const statements = userStatements
    .filter((value) => typeof value === "string" && value.trim().length > 0)
    .slice(-60)
    .map((value) => value.trim().slice(0, 3000));

  if (!statements.length) return null;
  const combined = statements.join("\n");
  if (!/\b(find|looking for|recruit|hire|candidate|programmer|developer|supplier|source|need someone|need a person)\b/i.test(combined)) {
    return null;
  }

  const opportunityContext = existingOpportunities.slice(0, 50).map((item) => ({
    id: item.id,
    intentType: item.intentType,
    domain: item.domain,
    summary: item.summary.slice(0, 700),
    status: item.status ?? "unknown",
    relationshipType: item.relationshipType ?? null,
    compensationModel: item.compensationModel ?? null,
    compensationStatus: item.compensationStatus ?? null,
    weeklyHours: item.weeklyHours ?? null,
    locationMode: item.locationMode ?? null,
    durationText: item.durationText ?? null,
    requirements: item.requirements ?? {},
    unknowns: item.unknowns ?? [],
  }));
  const provider = new GroqProvider();
  const result = await provider.complete({
    system: `You are AURACLE's private opportunity extraction service. Extract one structured opportunity only from the USER'S OWN MESSAGES below. Do not treat assistant summaries or model assumptions as evidence because they are not included. Do not invent missing details. Do not convert tentative language ("considering", "might", "not decided") into a firm commitment. Keep undecided values in unknowns. Do not extract sensitive personal traits. Do not create a public listing or contact anyone.

Return ONLY one valid JSON object with this exact shape:
{
  "shouldSave": true,
  "intentType": "find_person|offer_work|seek_work|source_product_service|offer_product_service|partnership|other",
  "domain": "short domain or null",
  "relationshipType": "employment|paid_contract|internship|apprenticeship|mentorship|volunteering|partnership|undecided|null",
  "summary": "accurate private summary, explicitly preserving uncertainty",
  "requirements": {},
  "unknowns": ["field names still unresolved"],
  "status": "exploring|clarifying|draft_ready",
  "compensationStatus": "undecided|discussing|defined",
  "locationMode": "unspecified|remote|hybrid|on_site",
  "weeklyHours": null,
  "durationText": null,
  "relatedOpportunityId": null
}

Use intentType=find_person when the user is trying to discover a person/candidate. Use status=draft_ready when there is enough information to begin a meaningful discovery search and let the owner review it. Do not block draft_ready merely because non-essential details such as start date, duration, or an intentionally deferred compensation amount remain unknown. Keep those fields in unknowns. Use clarifying only when a missing core requirement would make discovery misleading. A stated preference is not necessarily a hard requirement. For compensation, use defined only when the user has explicitly settled the model. For time commitment, use a number only if the user stated one. Preserve beginner/zero-experience requirements exactly. Do not treat a promise to provide mentorship as proof that the relationship itself is a mentorship placement; relationshipType must remain undecided unless the user explicitly chooses that arrangement. Keep the project's technology stack separate from candidate must-have skills: record it as project_stack unless the user explicitly says candidates must already know those tools. Preserve a selected compensation model separately from whether the amount is decided; when the user says the amount will be settled after assessing candidates, record compensation_model and do not repeatedly ask for an amount. Never invent salary ranges. requirements should contain only user-stated details. If there is no clear opportunity/request, set shouldSave=false.\n\nExisting private opportunities belonging to this person are provided as context, including withdrawn historical records. If this discussion clearly continues or clarifies one, set relatedOpportunityId to that exact ID even when its status is withdrawn. A withdrawn record is historical only: never claim it is active, never change its status, and never create a replacement merely because the original is withdrawn. Only the owner-controlled reopen action may reactivate it. Preserve explicit existing decisions and deferred values: do not change an existing relationship type, compensation model/status, hours, location, duration, requirements, or summary based on inference. If this is a different goal, use null. Do not link merely because the same person, project or domain is mentioned. Existing opportunities: ${JSON.stringify(opportunityContext)}`,
    messages: [{ role: "user", content: statements.join("\n\n---\n\n") }],
    tools: [],
  });

  if (result.kind !== "message") return null;
  const parsed = parseJsonObject(result.text);
  if (!isRecord(parsed) || parsed.shouldSave !== true) return null;

  const intentType = typeof parsed.intentType === "string" ? parsed.intentType : "";
  const relationshipType = parsed.relationshipType === null || parsed.relationshipType === undefined
    ? null
    : String(parsed.relationshipType);
  const summary = typeof parsed.summary === "string" ? parsed.summary.trim() : "";
  const requirements = parsed.requirements ?? {};
  const unknowns = parsed.unknowns;
  const status = typeof parsed.status === "string" ? parsed.status : "";
  const compensationStatus = typeof parsed.compensationStatus === "string" ? parsed.compensationStatus : "";
  const locationMode = typeof parsed.locationMode === "string" ? parsed.locationMode : "";
  const weeklyHours = parsed.weeklyHours === null || parsed.weeklyHours === undefined ? null : parsed.weeklyHours;
  const durationText = parsed.durationText === null || parsed.durationText === undefined ? null : String(parsed.durationText);
  const relatedOpportunityId = typeof parsed.relatedOpportunityId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(parsed.relatedOpportunityId) ? parsed.relatedOpportunityId : null;

  if (
    !INTENTS.has(intentType) ||
    (relationshipType !== null && !RELATIONSHIPS.has(relationshipType)) ||
    summary.length < 1 || summary.length > 4000 ||
    !isRecord(requirements) ||
    !Array.isArray(unknowns) || unknowns.some((item) => typeof item !== "string" || item.length > 200) ||
    !STATUSES.has(status) ||
    !COMPENSATION.has(compensationStatus) ||
    !LOCATIONS.has(locationMode) ||
    (weeklyHours !== null && (!Number.isInteger(weeklyHours) || Number(weeklyHours) < 1 || Number(weeklyHours) > 80)) ||
    (durationText !== null && durationText.length > 160)
  ) {
    return null;
  }

  return {
    intentType: intentType as ExtractedOpportunityDraft["intentType"],
    domain: typeof parsed.domain === "string" ? parsed.domain.slice(0, 120) : null,
    relationshipType: relationshipType as ExtractedOpportunityDraft["relationshipType"],
    summary,
    requirements,
    unknowns: unknowns as string[],
    status: status as ExtractedOpportunityDraft["status"],
    compensationStatus: compensationStatus as ExtractedOpportunityDraft["compensationStatus"],
    locationMode: locationMode as ExtractedOpportunityDraft["locationMode"],
    weeklyHours: weeklyHours as number | null,
    durationText,
    relatedOpportunityId,
  };
}
