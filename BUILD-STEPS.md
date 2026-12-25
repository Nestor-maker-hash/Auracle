# AURACLE — Detailed Build Steps

**Document type:** Engineering execution specification  
**Product source of truth:** [README.md — v0.6](README.md)  
**Feature definitions:** [FEATURES.md](FEATURES.md)  
**Release roadmap:** [BUILD-PLAN.md](BUILD-PLAN.md)  
**Status:** Proposed implementation breakdown — not a declaration that any component has been built  
**Last updated:** 25 December 2026

---

## 1. Purpose and how to use this document

This document breaks the approved AURACLE feature catalogue and build roadmap into ordered engineering work. It describes the implementation sequence, dependencies, expected data structures, service boundaries, interface behaviour, security requirements, tests, and completion gates.

It is not a substitute for the product specification. If a task appears to require a product-policy decision that has not been made, stop and record that decision rather than inventing a rule in code.

Work through the steps in order. A step is complete only when its implementation, permissions, failure handling, tests, and acceptance criteria are complete. A screen that looks finished is not sufficient.

### Document hierarchy

1. `README.md` defines the product, principles, architecture, and policy.
2. `FEATURES.md` defines what each feature does.
3. `BUILD-PLAN.md` defines the broad delivery phases.
4. `BUILD-STEPS.md` defines the engineering work to deliver those phases.

### Implementation principles

- Start with a modular application and explicit domain boundaries. Do not introduce microservices merely because the logical architecture has multiple services.
- Keep the AI provider/model replaceable behind an application-owned interface.
- The AI proposes and explains; deterministic services enforce permissions, eligibility, Fair Opportunity, state transitions, money movement, and reputation.
- The primary application experience is conversational. Dedicated workspaces support complex management but do not turn the product into a dashboard-first marketplace.
- Do not build future domains into the first release. Design boundaries for them, but ship product sourcing first.
- Keep sensitive data private, minimise retention, and record consequential actions.
- Use versioned policies and append-only records for opportunity, reputation, consent, and transaction decisions.
- Do not enable paid recommendation influence, live custody/escrow, conversation-derived reputation, or other gated features before their stated review gates.

---

## 2. Target first-release journey

The first usable product-sourcing release should support this journey:

1. A user creates an account and enters AURACLE.
2. The user lands in a persistent AI conversation, not a marketplace dashboard.
3. The user says what they need in ordinary language.
4. AURACLE asks only the clarification questions needed to create a reliable request.
5. AURACLE presents a concise interpretation and asks the user to confirm it.
6. The matching system discovers potential suppliers from the AURACLE catalogue.
7. Deterministic eligibility checks remove candidates that fail hard requirements.
8. The system evaluates evidence and the approved Fair Opportunity policy.
9. AURACLE presents explainable candidate cards and comparisons inside the conversation.
10. The user chooses whether to request contact with a candidate.
11. AURACLE drafts a message; the user reviews and approves it.
12. The recipient accepts, declines, or asks a question.
13. If accepted, the parties use a separate private conversation and structured deal workspace.
14. The parties can record agreed terms and transaction progress.
15. Evidence-backed outcomes can later contribute to reputation under the approved policy.

The first release can stage payment integration, annual reports, conversation reputation, and some deal-room functions. Do not represent staged or disabled capabilities as operational.

---

## 3. Phase 0 — Decisions and delivery preparation

**Purpose:** Resolve product and policy questions that affect data structures or consequential behaviour before implementation.

### Step 0.1 — Create the product decision log

Create a decision record for each unresolved policy or architecture choice. Each record should contain:
- Decision ID and title.
- Context and problem.
- Options considered.
- Chosen option and reason, or status marked unresolved.
- Consequences and affected feature IDs.
- Owner, date, and review trigger.

Do not bury unresolved policy inside prompts, UI copy, or database defaults.

### Step 0.2 — Define the first pilot

Decide and document:
- One initial product category.
- One initial pilot geography and delivery area.
- Initial buyer and supplier cohort.
- Minimum supplier information required to be discoverable.
- The evidence that can realistically be collected in the pilot.
- Expected request volume and operational support model.

**Output:** pilot brief and a sample set of realistic buyer requests and supplier profiles.

### Step 0.3 — Define request and eligibility policy

For the selected category:
- Define required request fields and optional preferences.
- Define supported units, currency handling, and location representation.
- Define which fields are hard requirements and which are preferences.
- Define how unknown, stale, conflicting, or unverified values are treated.
- Define how a requester can correct a confirmed request.
- Define when a request is too incomplete to run matching.

**Output:** versioned request schema and eligibility policy.

### Step 0.4 — Define Fair Opportunity policy

Resolve:
- What exact event counts as a meaningful opportunity.
- Whether a candidate-facing presentation, shortlist, or invitation to quote counts, and whether these are separate counters.
- Whether a candidate must actually receive or open an invitation for it to count.
- Treatment of recipient decline, non-response, buyer withdrawal, duplicate requests, expired requests, and cancelled requests.
- The comparable cohort dimensions.
- Reputation band or qualification-tier rules.
- Candidate presentation count.
- Opportunity accounting window.
- Tie-breaking and reproducibility requirements.
- Protections against fake requests, repeated requests, collusion, and counter manipulation.

**Output:** versioned Fair Opportunity policy and event glossary.

### Step 0.5 — Define evidence and reputation policy

- Confirm the initial performance dimensions for the selected category.
- Define eligible evidence sources and how each source is authenticated.
- Define partial fulfilment, remediation, cancellation, refunds, and disputes.
- Define minimum evidence thresholds and the meaning of insufficient evidence.
- Decide whether any external transaction evidence is accepted in the pilot.
- Define correction, appeal, review, and superseding-event rules.
- Treat all numerical weights and formulas in README.md as hypotheses until validated.

**Output:** versioned evidence policy, initial reputation policy, and appeal workflow.

### Step 0.6 — Define privacy, consent, and retention

Document:
- Data categories and sensitivity.
- Profile visibility by domain.
- Conversation retention and deletion.
- AI-provider data handling and model-training restrictions.
- User consent for AI assistance.
- Separate consent for conversation-reputation analysis.
- Staff access and audit requirements.
- Export, correction, deletion, and legal-retention handling.

**Output:** data map, consent matrix, retention schedule, and privacy requirements.

### Step 0.7 — Define payment boundaries

- Select whether the pilot uses no in-platform payment, a non-custodial payment link, or an approved provider workflow.
- Obtain provider and legal review before enabling any custody, escrow-like holding, release, or payout capability.
- Define which provider events are authoritative.
- Keep payment state separate from delivery, acceptance, and transaction completion.

**Output:** payment decision record. If unresolved, payment custody remains disabled.

### Phase 0 completion gate

- [ ] Pilot category and geography selected.
- [ ] Request schema and hard requirements approved.
- [ ] Opportunity event and cohort policy defined.
- [ ] Evidence and reputation policy defined for the pilot.
- [ ] Privacy, consent, and retention rules documented.
- [ ] Payment boundary documented.
- [ ] Risk register and measurable pilot outcomes approved.

Do not proceed to production Fair Opportunity or reputation implementation while their governing policies remain unresolved.

---

## 4. Phase 1 — Secure application foundation and AI-first interface

**Purpose:** Build the secure product shell and the primary conversational experience before implementing matching workflows.

### Step 1.1 — Establish the application architecture

- Select the application framework, database, authentication provider, object storage, hosting, and AI provider based on project constraints.
- Record these choices as architecture decision records.
- Use a modular monolith initially, with clear internal modules and service interfaces.
- Define server-only boundaries for secrets, model calls, privileged database operations, and provider credentials.
- Establish development, test, staging, and production environments.
- Add migration management, CI checks, structured logs, error reporting, and secret management.

**Output:** running application skeleton and documented architecture.

### Step 1.2 — Implement accounts and authentication (F-001)

- Registration, sign-in, sign-out, session renewal, and account recovery.
- Account status and restrictions.
- Secure session handling and server-side authentication checks.
- Optional or risk-based multi-factor authentication.
- Account security events and recovery audit records.
- Rate limits for registration, login, recovery, and sensitive actions.

**Tests:** unauthenticated access is denied; expired/revoked sessions stop working; account recovery cannot be used to take over another account.

### Step 1.3 — Implement profiles and organisations (F-002–F-004)

Create the initial domain records for:
- User profile.
- Organisation.
- Organisation membership.
- Role and permission assignments.
- Domain discoverability settings.
- Profile field visibility.
- Account and organisation status.

Implement:
- Individual and business profile editing.
- Organisation creation and membership invitation.
- Role-scoped access.
- Acting-user attribution for organisation actions.
- Domain-specific visibility and purpose restrictions.

**Tests:** organisation members cannot access records outside their permissions; one organisation cannot read another organisation's private data; personal-domain data is not exposed to commercial matching.

### Step 1.4 — Design the AI-first application shell (F-000)

Build the main authenticated experience around a persistent conversation.

**Primary interface elements:**
- Conversation history/navigation panel.
- New conversation action.
- Main message timeline.
- Message composer.
- Streaming assistant response state.
- Stop/cancel response control.
- Retry and error states.
- Attachment entry point only when the relevant file policy is implemented.
- Responsive layout for mobile and desktop.
- Supporting navigation to profile, supplier catalogue, organisation settings, reputation, connections, and transactions.

The conversation is the home screen. Do not make a category directory, product grid, or analytics dashboard the default landing page.

### Step 1.5 — Create assistant conversation records

Define distinct records for:
- Assistant conversation/thread.
- Conversation participant/owner.
- Message.
- Assistant run or response generation.
- Tool invocation.
- Tool result reference.
- User approval/confirmation.
- Model and prompt version metadata where needed for traceability.

Requirements:
- A user's assistant conversation is separate from buyer–supplier private messaging.
- Each thread is owned by the correct user or authorised organisation context.
- Every read/write checks ownership and role permissions.
- Store only the information needed to resume the thread and provide permitted context.
- Define archive, deletion, retention, and export behaviour.
- Do not store secrets or unrestricted private documents in model prompts or message metadata.

### Step 1.6 — Build the assistant orchestration boundary

Create an application-owned assistant service that:
- Accepts the authenticated user, active conversation, message, and permitted context.
- Calls the selected AI provider through a replaceable adapter.
- Validates model output.
- Invokes only explicitly registered tools.
- Applies user and organisation permissions before every tool call.
- Returns a structured response stream to the interface.
- Records tool execution and approval events.
- Handles provider timeout, rate limit, malformed output, cancellation, and retry safely.

The model must not connect directly to the database or receive unrestricted credentials.

### Step 1.7 — Define rich conversational response types

Create a typed response format for content such as:
- Plain assistant text.
- Clarification question.
- Confirmed request summary.
- Candidate card.
- Candidate comparison.
- Verification/evidence summary.
- Progress indicator.
- Status update.
- Quote or offer summary.
- Approval/confirmation prompt.
- Error and recovery instruction.

Each interactive response must have a defined action, permission check, and server-side validation. Do not execute an action merely because the model emitted a button or tool name.

### Step 1.8 — Add assistant context and memory boundaries

- Load only the current user's permitted conversation context.
- Retrieve domain records through authorised services.
- Separate durable user preferences from thread-specific request facts.
- Allow the user to correct stale or incorrect context.
- Do not treat an AI-generated summary as authoritative evidence.
- Do not reuse one organisation's context for another organisation or a different user.
- Do not move private buyer–supplier message content into the assistant's general context without the required permission and consent.

### Step 1.9 — Add conversation safety and reliability

- Treat user input, listings, attachments, and retrieved documents as untrusted.
- Defend tool execution against prompt injection.
- Validate all tool arguments with schemas.
- Require explicit approval for outbound messages and consequential actions.
- Prevent duplicate tool execution on retries.
- Apply rate limits and per-user/model usage controls.
- Display uncertainty and distinguish sourced facts from AI explanations.
- Add a clear failure state when the assistant cannot access a tool or source.

### Phase 1 completion gate

- [ ] Users can register, authenticate, and recover accounts securely.
- [ ] Individual and organisation permissions are enforced server-side.
- [ ] Authenticated users land in the conversation-first interface.
- [ ] Users can create, resume, and manage their assistant conversations.
- [ ] Assistant responses stream and recover safely from errors.
- [ ] Rich response types render correctly on mobile and desktop.
- [ ] Model output cannot directly bypass permissions or mutate authoritative records.
- [ ] Assistant threads and buyer–supplier private threads are separate.
- [ ] Tool calls are logged, validated, permission-checked, and idempotent where required.

---

## 5. Phase 2 — Governed catalogue, seller supply, capability, and evidence

**Purpose:** Create trustworthy, consistently classified supply data from seller declarations while keeping AURACLE in control of the canonical product taxonomy.

### Step 2.1 — Implement supplier onboarding (F-005)

- Add supplier profile setup through a guided assistant conversation.
- Ask for business identity, operating location, service area, contact preferences, and relevant business details.
- Allow users to pause and resume onboarding.
- Explain which claims are self-declared and which require evidence.
- Provide a dedicated supplier workspace for reviewing and maintaining the profile.

### Step 2.2 — Implement AURACLE-governed product taxonomy (F-052)

- Define platform-managed, versioned taxonomy records for categories, product types, synonyms, variants, attributes, and units of measure.
- Sellers cannot create arbitrary platform-wide categories.
- AI maps seller language to existing entries and asks clarifying questions where needed.
- AI checks for duplicates and can propose taxonomy additions or corrections.
- Require authorised platform review before a proposed taxonomy entry becomes canonical.
- Add taxonomy change audit and centrally governed restricted/unsupported product rules.

### Step 2.3 — Implement seller offers and conversational product declarations (F-006, F-053)

- Define seller offer records separately from canonical catalogue entries.
- Let sellers describe products, variants, specifications, prices, minimum order quantities, locations, and fulfilment terms in ordinary language.
- Have AI propose structured records mapped to the canonical taxonomy.
- Require the seller to review, correct, and confirm extracted information before activation.
- Preserve the original seller declaration and confirmed structured version.
- Capture whether the seller stocks, manufactures, sources, distributes, or can deliver each product.

### Step 2.4 — Implement inventory, sourcing capacity, and availability (F-007, F-054)

- Store current stock separately from additional sourcing or production capacity.
- Store fulfilment capability, delivery areas, capacity, lead times, and limitations separately from inventory.
- Track availability confirmation timestamps and freshness states.
- Treat stale, unknown, or conflicting availability as unknown for critical eligibility checks.
- Allow suppliers to update or pause availability.
- Require request-specific confirmation before a supplier is represented as committed.

### Step 2.5 — Implement evidence records and verification workflow (F-008–F-009)

- Create private evidence metadata and secure file storage.
- Associate evidence with a specific claim, profile, product, or capability.
- Store source, type, submission time, status, reviewer, policy version, expiry, and verification result.
- Implement reviewer queue and least-privilege review actions.
- Support pending, verified, partially verified, rejected, expired, and unable-to-verify states.
- Provide correction and resubmission paths.
- Display a precise indicator for each verified claim.

Never let the AI set a verification state by itself.

### Step 2.6 — Build supplier management through conversation

Users should be able to say:
- "Add a new product."
- "Update my available quantity."
- "Pause this listing."
- "What information is missing from my supplier profile?"

The assistant should gather required fields conversationally, preview proposed changes, and ask for confirmation before saving. The supplier workspace remains available for bulk or detailed editing.

### Step 2.7 — Define AI-generated digital presence foundation (F-055)

This is a design and policy foundation; public publishing can be scheduled after profile, catalogue, and evidence records are reliable.

- Define supported presence types: storefront, portfolio, professional profile, service page, and producer profile.
- Define which confirmed profile, offer, capability, and evidence fields may be used in generated drafts.
- Label participant-declared facts, independently verified facts, and AI-generated descriptions distinctly.
- Create private draft and preview states; no public route is enabled by default.
- Design per-section visibility and explicit owner approval tied to the exact content version.
- Ensure private matching does not require public publication.
- Exclude private conversations, internal opportunity history, evidence files, and private transaction details from public output by default.
- Define unpublish, revision, deletion, custom-domain, abuse-reporting, and takedown requirements.

### Phase 2 completion gate

- [ ] A supplier can onboard and maintain a profile.
- [ ] AURACLE's canonical product taxonomy is platform-managed and versioned.
- [ ] Seller language is mapped to canonical taxonomy entries; new entries require authorised approval.
- [ ] Seller offers and declarations are stored separately from catalogue definitions.
- [ ] Products and supply capabilities are stored in structured fields.
- [ ] Current stock is separate from sourcing/production capacity.
- [ ] Availability freshness and unknown states are enforced.
- [ ] Listings have explicit lifecycle states.
- [ ] Self-declared and verified claims are visibly distinct.
- [ ] Evidence files are private and access-controlled.
- [ ] Verification decisions are auditable and cannot be AI-invented.
- [ ] Supplier updates can be completed conversationally and reviewed in a workspace.

---

## 6. Phase 3 — Request understanding, discovery, and eligibility

**Purpose:** Deliver the first complete AI-led matching workflow.

### Step 3.1 — Define the request domain model (F-010–F-012)

Create request records containing:
- Request owner and optional organisation.
- Domain and product category.
- Original natural-language request.
- Structured request fields.
- Explicit requirements and preferences.
- Unknown or unresolved fields.
- Request status and lifecycle timestamps.
- Confirmed request version.
- Policy and parser/model version references.

Preserve the original wording. Keep AI-proposed fields separate from requester-confirmed fields.

### Step 3.2 — Implement conversational intent parsing (F-011)

- Parse natural-language input into a schema-validated proposal.
- Extract only values supported by the user's wording or approved context.
- Mark inferred or uncertain fields explicitly.
- Never invent price, quantity, currency, deadline, location, or specifications.
- Return clarification needs rather than silently guessing.
- Store the parser/model version and structured proposal.

### Step 3.3 — Implement clarification and confirmation (F-012)

- Ask one useful question at a time where practical.
- Prioritise fields that change hard eligibility.
- Allow optional preferences to remain unspecified.
- Show a concise request summary.
- Let the user correct any field.
- Require confirmation before running consequential matching against the final request version.

Render questions and summaries as rich conversational elements rather than forcing a long conventional form.

### Step 3.4 — Implement candidate retrieval (F-013)

- Retrieve active and discoverable supplier listings.
- Use category, product attributes, location, capacity, availability, and relevant text.
- Keep candidate retrieval separate from final eligibility.
- Track source and freshness of retrieved facts.
- Return a clear no-match explanation if the catalogue has no plausible candidates.
- Do not imply external-source discovery exists until an approved integration has been implemented.

### Step 3.5 — Implement deterministic hard eligibility (F-014)

Create a policy-driven eligibility evaluator.

For each candidate and each hard requirement, return:
- Pass.
- Fail.
- Unknown.
- Reason and evidence reference.

Exclude candidates that fail a hard requirement. Do not treat unknown critical facts as a pass. Do not let model output or random selection override a failed eligibility result.

### Step 3.6 — Implement preference evaluation (F-015)

- Evaluate preferences only after hard eligibility.
- Keep preference results separate from qualification.
- Explain trade-offs in understandable language.
- Allow users to change preferences and rerun matching.
- Version the policy and inputs used.

### Step 3.7 — Implement explainable result presentation (F-016)

Present candidate cards inside the assistant conversation. Each card should show relevant:
- Supplier and product identity.
- Capability and capacity.
- Location and delivery coverage.
- Price information, if supplied.
- Availability freshness.
- Verification state.
- Relevant reputation and evidence context when implemented.
- Unknown or unverified information.
- Why the candidate passed the request requirements.

Add a comparison response that presents equivalent fields side by side. Keep the user in control of whether to contact a candidate.

### Step 3.8 — Add matching traceability

For each matching run, record:
- Confirmed request version.
- Candidate retrieval version/source.
- Eligibility policy version.
- Preference policy version.
- Candidate outcomes and reasons.
- Timestamp and initiating actor.

Avoid retaining unnecessary sensitive candidate data in logs.

### Phase 3 completion gate

- [ ] A user can describe a need in the assistant conversation.
- [ ] AI creates a structured proposal without inventing missing facts.
- [ ] The user can clarify, correct, and confirm the request.
- [ ] Candidate retrieval returns only permitted discoverable records.
- [ ] Hard eligibility is deterministic and independently tested.
- [ ] Unknown critical information does not silently pass.
- [ ] Candidate explanations distinguish verified, self-declared, and unknown facts.
- [ ] Results and comparisons render inside the conversation.
- [ ] Matching decisions can be traced to request and policy versions.

---

## 7. Phase 4 — Fair Opportunity

**Purpose:** Distribute consideration among comparable candidates who have already qualified.

### Step 4.1 — Implement the opportunity event model (F-018)

- Define distinct event types for eligible, presented/exposed, invitation sent, invitation received/opened where measurable, response, shortlist, selection, negotiation, agreement, and transaction.
- Define exactly which event or events count toward the approved opportunity policy.
- Store request, candidate, cohort, event type, time, actor/source, and policy version.
- Make ledger entries append-only.
- Add idempotency keys to prevent duplicate event recording.
- Keep raw event history separate from derived opportunity counts.

### Step 4.2 — Implement comparable cohorts (F-017)

- Build cohort membership from approved category, geography, capability, capacity, request type, evidence, and reputation rules.
- Version cohort rules.
- Exclude candidates who are not comparable or do not meet minimum eligibility.
- Recompute cohort membership when relevant facts change.
- Make cohort reasoning auditable without exposing private internal signals to competitors.

### Step 4.3 — Implement selection policy (F-019)

- Accept only candidates that passed hard eligibility.
- Apply the approved reputation band or qualification tier.
- Prioritise the lowest meaningful opportunity count in the relevant cohort/window.
- Randomise only among candidates who are equally situated under the policy.
- Use a secure random source and record the selection inputs, eligible set reference, policy version, and tie-break result.
- Select the approved number of candidates.
- Keep requester preferences and final human choice separate from the fairness selection.

### Step 4.4 — Implement fairness monitoring (F-020)

- Measure opportunity concentration and distribution within cohorts.
- Track time between opportunities.
- Identify eligible candidates who repeatedly receive no consideration.
- Compare new and established participants.
- Monitor free and paid participants separately while the membership modifier is disabled.
- Test whether a policy creates systematic exclusion or poor match quality.

### Step 4.5 — Add adversarial protections

Test and mitigate:
- Fake or duplicate requests.
- Repeated requests designed to manipulate counts.
- Supplier self-dealing or collusion.
- Client-side counter manipulation.
- Listing changes immediately before selection.
- Candidate identity duplication.
- Retry and race-condition double counting.
- Deliberate non-response or withdrawal abuse.

### Step 4.6 — Render Fair Opportunity explanations

Inside the assistant response, explain in plain language:
- That candidates passed the request's mandatory requirements.
- That comparable candidates were considered under the published policy.
- That opportunity balancing and tie-breaking were applied.
- What the recommendation does and does not guarantee.

Do not reveal another candidate's private opportunity history.

### Phase 4 completion gate

- [ ] Opportunity events are distinct and append-only.
- [ ] Only qualified candidates enter the cohort.
- [ ] Cohort rules are versioned and auditable.
- [ ] Lowest-opportunity priority follows the approved policy.
- [ ] Random tie-breaking is unbiased among equally situated candidates.
- [ ] Duplicate events and client-side manipulation are prevented.
- [ ] Fairness monitoring and adversarial tests pass.
- [ ] The assistant explains the process without exposing private candidate data.

---

## 8. Phase 5 — Transaction records and transactional reputation

**Purpose:** Establish reliable transaction outcomes and evidence-backed reputation.

### Step 5.1 — Implement quotation and agreement records (F-030–F-031)

- Define quotation versions and counteroffers.
- Store parties, product, quantity, unit, price, currency, specifications, delivery, deadlines, inspection, acceptance, and cancellation terms.
- Record who proposed and accepted each version.
- Require explicit acceptance of the same final version by the required parties.
- Preserve amendments and prior versions.
- Keep AI summaries separate from authoritative terms.

### Step 5.2 — Implement transaction lifecycle (F-033)

- Define explicit transaction states and allowed transitions.
- Record actor, timestamp, reason, and source for every transition.
- Separate agreement, payment, delivery, acceptance, dispute, refund, and completion states.
- Use idempotency for commands and external events.
- Reject invalid transitions server-side.

### Step 5.3 — Implement delivery and fulfilment evidence (F-035)

- Allow providers to submit delivery or milestone evidence.
- Capture quantity, timestamps, documents, images, and evidence references as appropriate.
- Support partial fulfilment and agreed changes.
- Keep provider-submitted evidence distinct from buyer acceptance.

### Step 5.4 — Implement inspection and acceptance (F-036)

- Show agreed inspection criteria and time window.
- Allow accept, partial accept, or issue/dispute.
- Record accepted and rejected quantities or milestones.
- Do not treat silence as acceptance unless a lawful, explicitly agreed policy has been approved.
- Preserve evidence and decision history.

### Step 5.5 — Implement disputes and appeals (F-037, F-023)

- Let a party submit a dispute and supporting evidence.
- Notify the other party and allow a response.
- Provide authorised reviewer workflow.
- Record the policy, evidence considered, decision, reason, and appeal.
- Do not treat opening a dispute as proof of fault.
- Do not let AI make the final consequential adverse decision.

### Step 5.6 — Implement reputation evidence ledger (F-021–F-022)

- Create evidence events tied to a transaction and performance dimension.
- Store source, confidence, review status, policy version, and related appeal/correction.
- Keep raw evidence separate from derived reputation values.
- Use deterministic, versioned calculations.
- Store evidence volume, freshness, and confidence separately from the score.
- Display insufficient evidence as insufficient; do not convert it to a low score.
- Validate formulas against pilot outcomes before using reputation for consequential ranking.

### Step 5.7 — Build private reputation views

- Show applicable performance dimensions.
- Explain evidence count, confidence, freshness, and policy version.
- Distinguish transactional reputation from membership contribution.
- Provide a participant's own evidence history and appeal entry point.
- Do not expose private transaction details to unrelated users.

### Phase 5 completion gate

- [ ] Agreements preserve the exact accepted terms and amendments.
- [ ] Transaction states are explicit and server-controlled.
- [ ] Delivery evidence is separate from acceptance.
- [ ] Disputes and appeals have human review and audit history.
- [ ] Reputation changes trace to accepted evidence and policy versions.
- [ ] Insufficient evidence is not presented as poor performance.
- [ ] Reputation formulas have been validated before consequential use.

---

## 9. Phase 6 — Message requests, private conversations, and deal rooms

**Purpose:** Enable permission-based communication without confusing the assistant thread with participant messaging.

### Step 6.1 — Implement AI-suggested message requests (F-026)

- Allow the requester to choose a candidate from a recommendation.
- Ask the assistant to draft a contextual message using only permitted request and candidate facts.
- Show the complete draft and recipient before sending.
- Require explicit user approval.
- Store the approved message and send event.
- Prevent retries from sending duplicate requests.

### Step 6.2 — Implement recipient controls (F-027)

- Build recipient inbox and request detail.
- Allow accept, decline, or reply with a question according to policy.
- Allow block and report.
- Prevent decline from reducing reputation or opportunity standing.
- Enforce rate limits and abuse controls.
- Avoid exposing hidden contact details or unrelated profile information.

### Step 6.3 — Implement private participant conversations (F-028)

- Create a separate conversation/thread model for the buyer and supplier.
- Enforce participant-scoped access on every read and write.
- Support text, secure attachments, and structured references.
- Identify user, AI, and system messages accurately.
- Add mute, report, block, and leave controls.
- Audit privileged moderation access.

### Step 6.4 — Implement optional AI conversation copilot (F-029, F-041)

- Keep AI assistance disabled until the required notice and consent conditions are satisfied.
- Display when AI assistance is active and what context it can access.
- Support drafting, summarisation, clarification, quote comparison, and unanswered-question extraction.
- Require participant review before sending AI-generated messages.
- Keep consent for AI assistance separate from consent for reputation analysis.
- Record consent state and policy version for each participant.

### Step 6.5 — Implement deal-room records (F-030–F-031)

- Link quotations, offers, terms, amendments, evidence, and transaction status.
- Provide a structured workspace for complex review.
- Allow the assistant to explain and summarise deal state.
- Do not allow the assistant to accept terms or alter an agreement without explicit authorised action.

### Step 6.6 — Add notifications and safety (F-043–F-044)

- Notify users of requests, replies, quotations, agreement changes, and transaction events.
- Keep sensitive message content out of notification previews by default.
- Add rate limits, spam detection, reporting, blocking, and moderation queues.
- Ensure notification links re-check access permissions.

### Phase 6 completion gate

- [ ] Outbound requests require explicit sender approval.
- [ ] Recipients can accept, decline, or ask a question.
- [ ] Decline does not penalise reputation or opportunity standing.
- [ ] Buyer–supplier threads are separate from assistant conversations.
- [ ] Only participants can access private threads.
- [ ] AI assistance is transparent, optional, and consent-controlled.
- [ ] AI cannot send messages or accept terms without approval.
- [ ] Reporting, blocking, and notification controls work.

---

## 10. Phase 7 — Payment provider integration (gated)

**Purpose:** Support approved payment workflows without unauthorised custody.

### Step 7.1 — Confirm provider and legal model

Do not begin live custody or escrow-like implementation until provider capabilities and jurisdictional legal requirements are documented and approved.

### Step 7.2 — Implement provider adapter

- Keep provider-specific logic behind an adapter.
- Store only the minimum payment metadata required.
- Separate provider payment state from transaction fulfilment state.
- Never trust client-reported payment success.

### Step 7.3 — Implement authenticated webhook processing

- Verify signatures and event authenticity.
- Validate event schema.
- Use idempotency and replay protection.
- Store provider event references.
- Reconcile out-of-order, delayed, duplicated, and failed events.
- Require authorised review for unresolved discrepancies.

### Step 7.4 — Implement refund/release/reconciliation workflow (F-034, F-038)

- Use only provider-supported and legally approved actions.
- Require explicit, authorised state transitions.
- Record instructions and provider-confirmed outcomes.
- Provide an exception queue and audit history.

### Phase 7 completion gate

- [ ] Legal and provider approval is recorded.
- [ ] No direct custody is performed outside the approved arrangement.
- [ ] Forged or duplicate webhooks cannot change payment state.
- [ ] Payment and fulfilment states remain independent.
- [ ] Reconciliation and exception handling are tested.
- [ ] Payment functionality remains disabled if approval is absent.

---

## 11. Phase 8 — Connections, annual reports, and communication reputation

**Purpose:** Add relationship continuity and longitudinal reputation only after core transaction evidence is reliable.

### Step 8.1 — Implement mutual customer/supplier connections (F-032)

- Offer a connection invitation only after the qualifying transaction condition is met.
- Allow either party to invite.
- Require recipient acceptance.
- Provide a persistent direct conversation entry point.
- Allow connection removal or blocking.
- Keep connection status separate from reputation and Fair Opportunity.

### Step 8.2 — Implement annual reputation report (F-039)

- Define the reporting period.
- Aggregate only accepted evidence.
- Show percentages only where evidence sufficiency rules are met.
- Show evidence count, confidence, trends, and policy changes.
- Separate earned reputation from any membership contribution.
- Provide evidence-linked improvement suggestions.
- Keep the report private unless the participant chooses to share an approved summary.

### Step 8.3 — Implement conversation-reputation evidence (F-040–F-041)

This capability remains disabled until the privacy, consent, and evidence policy is approved.

- Obtain independent consent from every required participant.
- Keep consent to AI assistance separate from reputation analysis.
- Analyse only eligible conversations and permitted communication dimensions.
- Generate evidence proposals with source references and context.
- Apply deterministic policy and required human review before acceptance.
- Provide appeal and correction paths.
- Never publish private message bodies.
- Do not infer transaction completion, payment, or fulfilment from conversation tone.

### Phase 8 completion gate

- [ ] Connections require mutual acceptance.
- [ ] Connections do not boost reputation or opportunity standing.
- [ ] Annual reports use accepted evidence and show confidence context.
- [ ] Communication analysis is disabled without all required consent.
- [ ] Evidence proposals are reviewable and appealable.
- [ ] Private message content is not exposed in public reputation.

---

## 12. Phase 9 — Operations, governance, and controlled pilot

Some operational controls must be built earlier as needed; this phase completes and validates them.

### Step 9.1 — Platform operations and audit (F-042, F-045)

- Build restricted operational tools for account review, verification, moderation, and support.
- Enforce least privilege and record all sensitive access.
- Preserve append-only opportunity, reputation, consent, and transaction history.
- Record policy versions and administrative reasons.
- Provide participant-visible history only for records they are authorised to see.

### Step 9.2 — Analytics and fairness monitoring (F-020, F-046)

- Build matching-quality and response metrics.
- Build opportunity distribution and concentration metrics.
- Monitor cohort quality and exclusion.
- Monitor free/paid differences while paid influence is gated.
- Monitor reputation evidence sufficiency, stability, appeals, and predictive validity.
- Avoid exposing identifiable private data in aggregate dashboards.

### Step 9.3 — Security, reliability, and recovery

- Perform threat modelling for authentication, organisations, assistant tools, private messaging, evidence files, and payment integration.
- Test cross-user and cross-organisation access boundaries.
- Add backup schedules and perform restore drills.
- Add monitoring for model/provider failures, latency, tool errors, abuse, and operational queues.
- Define incident response, support escalation, and data-breach procedures.
- Test rate limits, concurrency, retry behaviour, and idempotency.

### Step 9.4 — Run the closed pilot

- Seed realistic suppliers and evidence with clear test/production separation.
- Recruit a defined buyer/supplier cohort.
- Observe real request creation, clarification, matching, contact, and transaction workflows.
- Manually review edge cases against the published policy.
- Measure match quality, time to first qualified result, response, agreement, fulfilment, disputes, fairness, user comprehension, reliability, and cost.
- Record incidents and user feedback.
- Fix critical issues and repeat the pilot before expanding.

### Phase 9 completion gate

- [ ] Security and privacy review passes.
- [ ] Restore drill succeeds.
- [ ] Fairness and matching reports are reviewed.
- [ ] Support and incident workflows are operational.
- [ ] Pilot results meet pre-agreed thresholds.
- [ ] Product, trust, operational, and legal owners approve expansion.

---

## 13. Cross-cutting implementation requirements

These apply to every phase.

### 13.1 AI and tool execution

- The model is not an authorisation system.
- Every tool has a strict input schema, permission check, and defined output.
- Retrieved listings, messages, files, and external content are untrusted data.
- The assistant cannot access unrestricted database credentials.
- Tool calls that change state are idempotent and auditable.
- Outbound messages, agreements, and financial actions require explicit approval.
- Model/provider changes are evaluated against a regression set before rollout.

### 13.2 Security and privacy

- Enforce access on the server and data layer.
- Use least privilege for staff, organisation members, and automated agents.
- Encrypt sensitive data in transit and at rest.
- Keep secrets out of source control and client bundles.
- Apply purpose limitation and data minimisation.
- Audit access to sensitive records.
- Prevent cross-user, cross-organisation, and cross-domain leakage.
- Define retention, export, correction, and deletion procedures.

### 13.3 Data integrity and audit

- Use explicit state machines for requests, message requests, agreements, and transactions.
- Use append-only ledgers for opportunity and reputation events.
- Record actor, timestamp, source, reason, and policy version for consequential changes.
- Keep raw evidence separate from derived scores.
- Make calculations reproducible from versioned inputs.
- Preserve history when corrections are made.

### 13.4 Quality assurance

- Unit-test deterministic policy functions.
- Integration-test data permissions and service boundaries.
- End-to-end test the complete buyer-to-fulfilled-transaction journey.
- Test assistant tool calls with malformed, adversarial, and ambiguous inputs.
- Test mobile and desktop layouts.
- Test concurrency, retries, duplicate events, and provider outages.
- Maintain a regression suite of realistic sourcing requests and supplier records.

---

## 14. Initial vertical-slice implementation order

The first demonstrable release should be built in this order:

1. Secure account and organisation foundation.
2. AI-first conversation shell and persistent assistant threads.
3. Supplier profile and structured product catalogue.
4. Conversational supplier onboarding and listing management.
5. Natural-language buyer request and clarification.
6. Confirmed structured request storage.
7. Candidate retrieval and deterministic hard eligibility.
8. Rich candidate cards and comparisons inside the conversation.
9. Approved message-request workflow.
10. Recipient controls and private buyer–supplier conversation.
11. Basic quotation and agreement record.
12. Seeded end-to-end pilot with audit and operational review.

Fair Opportunity should be added only after its Phase 0 policy is settled and the eligibility pipeline is reliable. Reputation should be added only after transaction evidence and dispute handling are reliable. Payment custody remains gated by legal/provider approval.

---

## 15. Definition of done for every feature

A feature is complete only when all applicable items are satisfied:

- [ ] Product behaviour matches FEATURES.md.
- [ ] Dependencies and policy decisions are resolved.
- [ ] Data model and migrations are reviewed.
- [ ] Server-side permissions are implemented and tested.
- [ ] AI interactions use validated schemas and approved tools.
- [ ] Failure, retry, and empty states are implemented.
- [ ] Audit and observability requirements are met.
- [ ] Unit and integration tests pass.
- [ ] End-to-end acceptance criteria pass.
- [ ] Mobile and desktop experience is usable.
- [ ] Privacy, retention, and accessibility requirements are considered.
- [ ] Documentation is updated.
- [ ] Feature status is recorded accurately.

---

## 16. Features intentionally excluded from the first MVP

Unless a later approved decision changes scope, do not build these as launch blockers:
- Employment and talent matching.
- Personal relationships and compatibility matching.
- Mentorship and knowledge matching.
- Broad universal external marketplace ingestion.
- Paid recommendation contribution (+1).
- Live escrow, custody, or payout orchestration without approval.
- Conversation-derived communication reputation.
- Automated final dispute decisions.
- Autonomous sending, purchasing, contracting, or payment actions.

These may be designed for future extension, but they must not delay validation of the first product-sourcing workflow.


---

## 17. AI-generated digital presence — later delivery work (F-055)

This work depends on reliable profile, taxonomy, seller declaration, and evidence foundations. It may be implemented as a later phase without blocking private matching.

1. Define presence templates and schema by participant need: business storefront, portfolio, professional profile, service page, producer profile, and future types.
2. Build a generation pipeline that consumes only owner-approved profile and capability data.
3. Store generated content as versioned drafts with field-level provenance: owner-declared, independently verified, or AI-generated.
4. Build preview, editing, and per-section visibility controls.
5. Implement explicit publication approval bound to the exact content version and visibility settings.
6. Keep all generated presences private and unpublished by default.
7. Enforce public/private data boundaries at the server and database layers; do not rely on hiding UI fields.
8. Implement publish, unpublish, revise, and deletion workflows with audit history and retention rules.
9. Add public-page abuse reporting, impersonation handling, takedown, and account ownership controls.
10. Evaluate hosted subdomain routing, TLS, tenant isolation, SEO controls, and custom-domain support separately.

Acceptance criteria:
- No generated page is public without recorded owner approval for that content version.
- The owner can choose which fields and sections are public.
- Private matching works even when the owner has no public presence.
- AI-generated content cannot be represented as verified evidence.
- Inventory, reputation, and transaction states are read from authoritative records, not copied into editable page text.
- Unpublishing removes public access while preserving only records that must legitimately be retained.
