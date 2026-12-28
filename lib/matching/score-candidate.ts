import { matchesRole, matchesSkill } from "./terms.ts";
export type MatchCriterion = { key: string; label: string; weight: number; status: "match" | "unknown" | "conflict"; explanation: string };

function valueText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(valueText).join(" ");
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(valueText).join(" ");
  return "";
}
function hasAny(haystack: string, needles: string[]) {
  return needles.some((needle) => haystack.includes(needle.toLowerCase()));
}
function firstText(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = valueText(source[key]).trim();
    if (value) return value;
  }
  return "";
}

export function scoreCandidateMatch(
  requirements: Record<string, unknown>,
  opportunitySummary: string,
  facts: Map<string, string>,
  weeklyHours: number | null,
  locationMode: string,
): { score: number; reasons: string[]; unknowns: string[]; breakdown: MatchCriterion[] } {
  const inferredRole = opportunitySummary.match(/(?:looking for|need|seeking|find(?: me)?|hire(?: me)?)\\s+(?:an?\\s+)?(.+?)(?:\\s+who\\s+| with\\s+|,|\\.|$)/i)?.[1]?.trim() ?? "";
  const roleCandidate = firstText(requirements, ["candidate_role", "required_role", "role", "occupation", "job_title", "profession", "target_role"]) || inferredRole;
  const role = /^(?:someone|somebody|a person|person|people|candidate|someone suitable)$/i.test(roleCandidate) ? "" : roleCandidate;
  const inferredSkill = opportunitySummary.match(/\\bwho\\s+(?:knows?|has|is skilled in|can use)\\s+([a-z0-9+#. -]{2,40})/i)?.[1]?.trim().replace(/[.?!].*$/,"") ?? "";
  const rawSkills = requirements.candidate_skills ?? requirements.required_skills ?? requirements.skills_required ?? requirements.skills;
  const skillText = firstText(requirements, ["candidate_skills", "required_skills", "skills_required", "skills"]) || inferredSkill;
  const skills = Array.isArray(rawSkills)
    ? rawSkills.map(valueText).map((s) => s.trim()).filter(Boolean)
    : skillText ? skillText.split(/[,;|]/).map((s) => s.trim()).filter(Boolean) : [];
  const experienceNeed = firstText(requirements, ["experience_level", "required_experience", "experience"]);
  const remoteNeed = locationMode === "remote" || requirements.remote === true;
  const learningNeed = requirements.willing_to_learn_ai_integrations === true;
  const criteria: Array<{key:string;label:string;need:string;candidate:string;kind:"text"|"skills"|"hours"|"remote";weight:number}> = [];
  if (role) criteria.push({key:"role",label:"Role",need:role,candidate:[facts.get("role"),facts.get("occupation"),facts.get("professional_summary"),facts.get("experience_summary")].filter(Boolean).join(" "),kind:"text",weight:1});
  for (const skill of skills) criteria.push({key:"skill_"+skill.toLowerCase().replace(/[^a-z0-9]+/g,"_"),label:"Skill: "+skill,need:skill,candidate:facts.get("skills") ?? "",kind:"skills",weight:1});
  if (experienceNeed) criteria.push({key:"experience",label:"Experience level",need:experienceNeed,candidate:facts.get("experience_level") ?? "",kind:"text",weight:1});
  if (weeklyHours) criteria.push({key:"availability",label:"Availability",need:String(weeklyHours)+" hours per week",candidate:facts.get("availability") ?? "",kind:"hours",weight:1});
  if (remoteNeed) criteria.push({key:"work_mode",label:"Work arrangement",need:"Remote",candidate:[facts.get("work_preferences"),facts.get("location_preference")].filter(Boolean).join(" "),kind:"remote",weight:1});
  if (learningNeed) criteria.push({key:"learning",label:"Learning interest",need:"AI integrations",candidate:facts.get("learning_goals") ?? "",kind:"text",weight:1});
  const totalWeight = criteria.reduce((sum, item) => sum + item.weight, 0) || 1;
  const breakdown: MatchCriterion[] = criteria.map((criterion) => {
    const candidate = criterion.candidate.toLowerCase();
    let status: MatchCriterion["status"] = "unknown";
    let explanation = "No suitable evidence has been disclosed yet.";
    if (candidate) {
      if (criterion.kind === "skills") {
        const requested = criterion.need.split(",").map((s) => s.trim()).filter(Boolean);
        const matched = requested.filter((skill) => matchesSkill(candidate, skill));
        const contradicted = requested.filter((skill) => candidate.includes("not " + skill.toLowerCase()) || candidate.includes("no " + skill.toLowerCase()));
        if (matched.length === requested.length) { status = "match"; explanation = "All requested skills are disclosed."; }
        else if (matched.length) { status = "match"; explanation = "Some requested skills are disclosed; others remain unestablished."; }
        else if (contradicted.length === requested.length) { status = "conflict"; explanation = "The disclosed information explicitly conflicts with this requirement."; }
        else { status = "unknown"; explanation = "The requested skills are not established by the available profile evidence."; }
      } else if (criterion.kind === "hours") {
        const hours = Number(criterion.need.match(/\\d+/)?.[0] ?? 0);
        const match = candidate.match(/(\\d+)\\s*(?:hours|hrs|h)\\s*(?:per\\s*week|\\/\\s*week|weekly)?/);
        if (match && Number(match[1]) >= hours) { status = "match"; explanation = "Disclosed availability covers the requested weekly hours."; }
        else if (match) { status = "conflict"; explanation = "Disclosed weekly availability is below the requested hours."; }
      } else if (criterion.kind === "remote") {
        if (hasAny(candidate, ["remote","anywhere","worldwide","work from home","distributed"])) { status = "match"; explanation = "Remote work is explicitly supported."; }
        else if (hasAny(candidate, ["on-site only","onsite only","office only"])) { status = "conflict"; explanation = "The disclosed preference is on-site only."; }
      } else {
        const isRole = criterion.key === "role";
        const overlap = isRole ? matchesRole(candidate, criterion.need) : matchesSkill(candidate, criterion.need);
        if (overlap) {
          status = "match";
          explanation = isRole
            ? "The disclosed role matches the requested role or a conservative role equivalent."
            : "The complete requested capability is disclosed in the available profile evidence.";
        }
        else if (hasAny(candidate, ["not "+criterion.need.toLowerCase(),"no "+criterion.need.toLowerCase()])) { status = "conflict"; explanation = "The disclosed information explicitly conflicts with this requirement."; }
      }
    }
    return {key:criterion.key,label:criterion.label,weight:criterion.weight/totalWeight,status,explanation};
  });
  const matchedWeight = breakdown.reduce((sum,item) => sum + (item.status === "match" ? item.weight : 0),0);
  const raw = Math.round((matchedWeight / totalWeight) * 100);
  const score = raw >= 100 ? 99 : raw;
  const reasons = breakdown.filter((item)=>item.status==="match").map((item)=>item.label+": "+item.explanation);
  const unknowns = breakdown.filter((item)=>item.status==="unknown").map((item)=>item.label+": "+item.explanation);
  const conflicts = breakdown.filter((item)=>item.status==="conflict").map((item)=>item.label+": "+item.explanation);
  return {score,reasons,unknowns:[...unknowns,...conflicts],breakdown};
}
