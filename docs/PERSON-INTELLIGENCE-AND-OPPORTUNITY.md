# Person Intelligence and Opportunity Understanding

**Status:** Implementation design baseline  
**Version:** 0.1.0

## 1. Purpose

AURACLE must understand what a person is trying to accomplish and progressively build a useful, governed representation of capabilities, needs, goals, and opportunities. It must not become a generic chatbot that repeatedly asks long questionnaires, nor a profile scraper that silently converts conversation into public claims.

This layer is universal. A person may recruit in one conversation, seek work in another, sell products in another, and look for a mentor elsewhere. These are contextual intents, not permanent account types.

## 2. Separate records

Keep three records distinct:

1. Conversation messages: private conversational source material.
2. Person fact proposals and facts: durable attributes, each with provenance, epistemic status, purpose, freshness, and visibility.
3. Opportunity/request drafts: structured private representations of goals that may later be reviewed and submitted.

A conversation message is not automatically a fact. A fact is not automatically public. An opportunity draft is not a submitted request.

## 3. Intent model

An interpreted intent is provisional and includes:

- intent_type: find_person, offer_work, seek_work, source_product_or_service, offer_product_or_service, partnership, learning_or_mentorship, other.
- domain: governed or pending domain identifier; never invent a canonical taxonomy identifier.
- actor_goal: concise natural-language outcome.
- relationship_type: employment, paid_contract, internship, apprenticeship, mentorship, volunteering, partnership, unknown.
- requirements: fields with value, unit, classification (hard, preferred, unknown), provenance (user_stated, inferred, confirmed, verified), and confidence where appropriate.
- unknowns: material missing information.
- clarifying_question: the next most useful question, not a generic questionnaire.
- status: exploring, clarifying, draft_ready, owner_confirmed, submitted, withdrawn.

The model may propose this structure. Server validation and owner confirmation control durable state transitions.

## 4. Opportunity understanding

For a person-recruitment opportunity, progressively capture purpose/project, responsibilities, expected contribution, required and learnable capabilities, explicit experience level (including zero-experience eligibility), relationship type, compensation or other terms, time commitment, duration, location/remote arrangement, start timing, and success criteria.

Do not require every field before helping. Distinguish hard requirements from preferences. Preserve the user's meaning: do not silently relax "zero experience" into "junior experience" or infer that experienced candidates are excluded unless the owner confirms that interpretation.

## 5. Person fact provenance and lifecycle

Every proposed fact must carry server-derived person_id, a governed fact_key, typed value, source_type and optional source message reference, epistemic_status (user_stated, inferred, user_confirmed, independently_verified), purpose scope, visibility (private by default), status (proposed, confirmed, rejected, withdrawn, superseded), observed_at, optional confirmed_at and expires_at, and schema/policy version.

Rules:
- Inferred facts remain inferred.
- User confirmation is not independent verification.
- Do not copy full private message bodies into fact records.
- Sensitive fact categories require separate policy and explicit purpose; do not extract them by default.
- Corrections supersede prior facts rather than silently rewriting provenance.
- Withdrawn or expired facts must not be used for matching.
- Public use requires a separate owner-controlled visibility decision.

## 6. Initial persistence design

The next database migration should create:

### person_fact_records
Private person facts and proposals with provenance, epistemic status, purpose, visibility, lifecycle, freshness, and timestamps.

### opportunity_drafts
Private opportunity/request drafts owned by a person and optionally linked to the originating conversation. Store intent type, domain, relationship type, structured requirements, unknown fields, human-readable summary, lifecycle status, and schema version.

RLS must scope both resources to the authenticated person's permanent identity via person_accounts. The browser must not write confirmed facts, independently verified facts, or submitted opportunities directly. Server routes derive the actor from the authenticated session, validate ownership of linked conversations, validate fields against allowlists, and persist only proposals/drafts. Confirmation and submission are separate owner-approved transitions.

Do not use the service-role client for ordinary reads. If privileged writes are required, verify ownership with the authenticated RLS-scoped client first, then perform only the narrowly scoped write. Never weaken existing conversation-message RLS.

## 7. Conversation behaviour

- Identify intent and ask the next most useful question.
- Do not ask for information already provided in authorised context.
- Do not force a rigid marketplace category when the goal is exploratory.
- Summarise what AURACLE understands when enough information accumulates.
- Mark uncertain or inferred fields.
- Ask the owner to correct or confirm a proposed draft before it becomes confirmed intelligence or a submitted opportunity.
- Do not imply candidates have been searched, contacted, or matched until those services exist.

## 8. Acceptance criteria

1. "Find a programmer with zero experience" is understood as a contextual find_person intent.
2. Zero experience is retained as an explicit requirement and not silently changed.
3. The assistant clarifies relationship and compensation without assuming either.
4. The assistant asks one useful question at a time rather than returning a generic checklist.
5. One person can be both recruiter and job seeker without account-type conversion.
6. Conversation statements are not silently saved as confirmed facts.
7. Inferred facts remain inferred until the person confirms them.
8. Opportunity drafts are private and cannot trigger discovery, exposure accounting, messaging, or publication.
9. RLS and server-side tests prove a person cannot read or mutate another person's facts or drafts.
10. Confirmation, correction, withdrawal, and submission are attributable and auditable.

## 9. Delivery sequence

1. Introduce intent and provenance behaviour in the model constitution.
2. Add migration and owner-scoped RLS for fact records and private opportunity drafts.
3. Add server-side read/propose/confirm/correct/withdraw routes.
4. Add typed extraction and validation for intent, opportunity requirements, unknowns, provenance, and purpose.
5. Add private intelligence and opportunity-draft UI with explicit owner controls.
6. Add policy, privacy, RLS, cross-account, and lifecycle tests.
7. Connect draft confirmation to discovery only after catalogue, candidate eligibility, and Fair Opportunity services exist.

No matching, public profile, or transaction capability is implied by this layer.

## 10. Implemented foundation (2026-12-26)

The first persistence layer is now deployed to the Auracle Supabase project as migration
`20261226095753_person_intelligence_and_opportunity_drafts`.

- `person_fact_records` stores private, provenance-linked fact proposals with an allowlisted fact key, source conversation/message, purpose, epistemic status, lifecycle status, and expiry metadata.
- `opportunity_drafts` stores private structured requests/offers, requirements, unknowns, relationship type, compensation state, remote/location mode, and time expectations.
- Both tables have RLS enabled. Authenticated users receive SELECT only, scoped through `person_accounts`; browser roles cannot insert, update, or delete these records directly.
- The server-only `/api/intelligence` route reads through the authenticated RLS client and writes only after deriving the person identity from the session and verifying ownership of the source conversation. Fact proposals must cite an actual user-authored message. Proposed facts are always private and cannot be marked confirmed or independently verified by the request.
- Each assistant turn now runs a separate, bounded extraction pass over user-authored messages only. It validates structured output and upserts a private opportunity draft; extraction failure never blocks the assistant reply. Tentative language, unresolved compensation, and unknown weekly hours are preserved rather than converted into commitments.
- The My Intelligence drawer now reads and displays saved facts and opportunity drafts from this API. Owners can confirm/reject proposed facts, withdraw confirmed facts, confirm drafts only when marked ready, or withdraw drafts. Confirming a draft does not publish it or trigger candidate discovery.

Still not implemented: fact correction, candidate search, Fair Opportunity accounting, and message requests. No candidate search is performed by this foundation.


## 11. Cross-conversation intelligence and opportunity continuity

Conversations remain independent source records. Person intelligence is the durable, owner-governed understanding accumulated from multiple conversations; it is not a copy of a single chat transcript.

An opportunity is an independent evolving record. It may be linked to multiple conversations through `opportunity_conversation_links`, whose relationship identifies the originating conversation, a follow-up, a clarification, or supporting evidence. A new conversation can enrich an existing opportunity only when its goal clearly matches; shared person identity, project name, or domain alone is insufficient. The AI may suggest the relationship, but the server validates the target belongs to the authenticated person before linking it.

The original conversation reference on `opportunity_drafts` remains as a legacy/source pointer. The link table is the authoritative many-to-many provenance relationship going forward. Conversation history is never merged or rewritten.

Intent classification is descriptive, not an identity key. Once an opportunity is created, later extraction must not create a duplicate merely because the model alternates between labels such as `find_person` and `offer_work`. Existing opportunity identity is retained while new information enriches its fields. Distinct goals remain distinct opportunities.

Compensation model and compensation amount are separate. For example, `compensation_model = salary` can coexist with `compensation_status = undecided` when the owner wants to assess candidates before setting an amount. The assistant must not repeatedly request an amount the owner has explicitly chosen to leave open, and must not invent salary benchmarks.

### Cross-conversation acceptance criteria

1. Multiple conversations can link to one evolving opportunity without merging their message histories.
2. One person can maintain several unrelated opportunities at the same time.
3. A follow-up conversation links only when its goal clearly matches an existing opportunity.
4. Every opportunity-conversation link is scoped to the same owner/person and remains private.
5. A model's changing intent label cannot create a duplicate of an existing opportunity.
6. Compensation model and amount/status are independently represented.
7. New extraction enriches existing information without silently discarding prior requirements or provenance.
8. A different goal creates a separate opportunity, even when it concerns the same project or domain.
