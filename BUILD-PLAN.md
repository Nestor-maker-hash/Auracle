# AURACLE — Build Plan

**Document type:** Engineering implementation roadmap  
**Product source of truth:** [Technical Product Specification v0.6](README.md)  
**Historical specifications:** [v0.1](docs/archive/universal-matching-platform-technical-spec-v0.1.md) · [v0.2](docs/archive/AURACLE-technical-specification-v0.2.md) · [v0.3](docs/archive/AURACLE-technical-specification-v0.3.md)  
**Status:** Proposed build sequence — validate decisions in Phase 0 before production implementation  
**Last updated:** 25 December 2026

---

## 1. Purpose

This document turns the AURACLE product specification into an implementation sequence. It defines what to build, the order to build it in, dependencies between components, release gates, and the conditions that must be met before a capability is enabled for real users.

The README remains the authoritative product and architecture specification. This file is the execution roadmap. If implementation reveals a conflict, record the decision and update the relevant specification rather than silently changing product rules.

## 2. Product outcome

Build an AI-first, conversation-led matching platform. The primary application interface is a persistent assistant conversation, similar in interaction style to ChatGPT. Users describe outcomes in natural language; AURACLE asks clarifying questions, coordinates specialised platform capabilities, and presents results, explanations, comparisons, and permitted actions as rich conversational responses. Supporting workspaces provide deeper structured management but remain secondary to the conversational home.

Behind that interface, AURACLE discovers capable suppliers, filters candidates against hard requirements, distributes consideration fairly among qualified candidates, and supports permission-based contact, negotiation, transaction evidence, and trustworthy reputation.

**Initial market:** product and supplier sourcing.  
**Initial release:** one validated product category and geography, selected during Phase 0.  
**Long-term direction:** professional services, B2B opportunities, employment/talent, knowledge and mentorship, and separately governed personal connections.

Do not attempt a universal multi-domain launch as the first release.
## 3. Non-negotiable product and engineering rules

1. **Qualification before fairness.** A candidate must pass every applicable hard requirement before entering a Fair Opportunity cohort. Random selection must never make an unqualified candidate eligible.
2. **Keep three concepts separate.**
   - Earned transactional reputation is based on evidence of actual performance.
   - Fair Opportunity uses opportunity history to distribute consideration among comparable qualified candidates.
   - Membership contribution is a separately disclosed commercial modifier. It is not earned reputation and cannot bypass eligibility, verification, or evidence thresholds.
3. **No paid priority.** A subscription must not guarantee exposure, selection, a sale, or a higher trust credential. The proposed +1 percentage point remains feature-flagged until fairness and legal review are complete.
4. **No fabricated outcomes.** AI may parse, retrieve, draft, explain, and propose evidence. Deterministic services and verified events control eligibility, opportunity accounting, money movement, fulfilment, acceptance, and reputation updates.
5. **Consent is explicit and purpose-specific.** AI assistance and conversation-reputation analysis are separate consent purposes. No silent analysis of private conversations.
6. **Private means private.** Do not publish message bodies or expose unrelated personal/business data across domains.
7. **Auditable changes.** Opportunity events, reputation evidence, consent, transaction state changes, appeals, and administrative actions need traceable records. Corrections should supersede prior records rather than erase history.
8. **Human review for consequential disputes.** Do not let an AI model make final adverse dispute or reputation decisions.
9. **No direct custody without authorisation.** Payment holding or escrow-like workflows stay disabled until an authorised provider and legally reviewed operating model are approved.
10. **Domain boundaries matter.** Each future domain needs its own eligibility, privacy, consent, and reputation policies. Commercial reputation must not silently become a personal-relationship score.

## 4. Delivery strategy

Build a narrow, end-to-end product-sourcing workflow before broadening categories:

**User conversation → intent understanding and clarification → confirmed structured request → candidate discovery → hard eligibility → evidence/verification → qualified pool → Fair Opportunity → rich conversational shortlist → approved message request → private participant conversation/deal room → agreement → transaction evidence → outcome → reputation update.**

Keep interfaces between services explicit. AI should be replaceable independently of the deterministic policy and transaction core.

### Suggested architecture boundaries

- Conversational application shell, conversation history, assistant orchestration, and rich response rendering
- Identity, accounts, organisations, memberships, and access control
- Profiles, products, supplier capabilities, capacity, and availability
- Request intake and structured intent
- Candidate discovery and retrieval
- Eligibility, verification, and evidence
- Fair Opportunity ledger and selection engine
- Transactional reputation and membership contribution
- Message requests, conversations, quotations, and deal rooms
- Transaction orchestration and payment-provider adapter
- Outcomes, reporting, and analytics
- Trust, safety, appeals, audit, and governance

These are logical boundaries, not a requirement to deploy every component as a separate microservice. Start with a modular architecture and split services only when operational evidence justifies it.

## 5. Phased implementation roadmap

### Phase 0 — Product decisions, pilot design, and risk controls

**Goal:** Remove ambiguity that would otherwise cause expensive redesign.

Work:
- Select the first product category, pilot geography, and initial buyer/supplier cohort.
- Interview prospective buyers and suppliers; document their sourcing workflow, evidence they can provide, and common disputes.
- Define the request fields required for the pilot: item/specification, quantity, budget or price range, delivery location, deadline, supplier type, and evidence requirements.
- Define exactly what counts as a meaningful opportunity: for example, buyer-facing presentation, shortlist placement, or invitation to quote. Do not combine these event types.
- Decide the initial candidate presentation size and the reputation-band/cohort policy.
- Define how non-response, recipient decline, buyer-unopened recommendations, and withdrawn requests affect opportunity accounting.
- Define the rolling opportunity window and safeguards against repeated or artificial requests.
- Validate the initial reputation dimensions and evidence sources with category experts.
- Decide what external evidence can be accepted and how it is verified.
- Document privacy notices, consent purposes, retention, deletion, and appeal handling.
- Obtain legal/provider advice for payment collection and any escrow-like arrangement.
- Define baseline fairness, matching-quality, safety, and operational metrics.

**Deliverables:** pilot brief; decision log; domain policy; event definitions; data classification and retention plan; risk register; testable acceptance criteria.

**Exit gate:** no unresolved decision that changes eligibility, opportunity counting, evidence validity, consent, or custody of funds.

### Phase 1 — Platform foundation and secure identity

**Goal:** Establish the secure foundation for every later workflow.

Work:
- Implement account registration, authentication, sessions, and account recovery.
- Build the AI-first application shell: persistent conversation list/history, message composer, streaming assistant responses, and responsive conversation layout.
- Define a typed assistant orchestration boundary so the conversational interface calls approved AURACLE capabilities rather than containing business rules itself.
- Add rich response types for clarification prompts, candidate cards, comparisons, evidence summaries, progress/status updates, and explicit action confirmations.
- Persist conversation metadata and messages with user-scoped access, retention controls, and audit-safe references; do not mix assistant conversations with buyer–supplier private threads.
- Provide supporting workspace navigation for profile, catalogue, organisation, reputation, connections, and transactions without making dashboard navigation the default workflow.
- Implement individual and organisation profiles, organisation membership, and least-privilege roles.
- Add account status, profile visibility controls, and domain-scoped discoverability.
- Establish tenant/organisation data boundaries and server-side authorisation.
- Create audit-event infrastructure for sensitive actions.
- Establish database migration, environment configuration, secrets management, backup, and restore procedures.
- Add rate limits, abuse reporting entry points, and basic operational logging.

**Deliverables:** secure account/profile foundation; organisation membership; permission matrix; AI-first conversational application shell; conversation history and orchestration boundary; rich response rendering; audit trail; deployment and recovery baseline.

**Exit gate:** automated tests prove users cannot read or mutate another organisation's private data or perform actions outside their permissions; authenticated users can use the persistent conversation interface and its approved tool boundary.

### Phase 2 — Supplier capabilities, catalogue, and evidence

**Goal:** Make supply searchable and sufficiently structured to evaluate.

Work:
- Establish AURACLE-owned, versioned product taxonomy: categories, product types, synonyms, variants, attributes, and units of measure.
- Build conversational supplier onboarding so sellers describe what they sell, manufacture, stock, source, and can deliver; sellers do not create platform-wide categories.
- Map seller language to canonical catalogue entries; route genuinely new taxonomy proposals to authorised review.
- Store seller offers separately from canonical catalogue entries.
- Separate current inventory from sourcing/production capacity, fulfilment capability, delivery areas, lead times, and time-stamped availability.
- Capture specifications, price/range, currency, minimum order quantity, location, lead time, delivery constraints, and declaration source.
- Require seller review and confirmation of AI-extracted information before activation.
- Separate self-declared fields from independently verified fields.
- Add evidence records and verification status, source, timestamp, expiry/freshness, and reviewer outcome.
- Add listing lifecycle and stale-availability handling.
- Add seller controls for visibility, listing updates, and availability.

**Deliverables:** governed product taxonomy; conversational seller declaration; structured seller offers and supply data; distinct inventory/capability/availability records; evidence and verification workflow.

**Exit gate:** sellers can describe supply naturally, confirm the structured result, and maintain accurate information; AURACLE can distinguish canonical taxonomy from seller claims, current stock from sourcing capacity, and verified facts from declarations.

### Phase 3 — Request intake, intent parsing, and candidate discovery

**Goal:** Turn a buyer's natural-language need into a validated request and a candidate set.

Work:
- Build request creation and lifecycle as a conversation-led workflow initiated from the primary assistant interface.
- Use AI to propose structured fields from natural language, preserving the user's original wording and the confirmed structured request.
- Render clarification questions and request summaries as interactive conversational elements; allow users to correct details without restarting the workflow.
- Keep a dedicated request detail workspace available for reviewing or editing complex structured requirements.
- Validate required fields deterministically and ask the buyer to clarify missing or ambiguous constraints.
- Store the original request and the confirmed structured version.
- Build candidate retrieval by category, specifications, location, capacity, availability, and other relevant attributes.
- Implement hard-requirement filtering separately from soft preference ranking.
- Explain why each candidate qualifies, fails, or has unknown/unverified information.
- Record the matching policy/model version used for each run.

**Deliverables:** conversational buyer request flow; structured intent; clarification interaction; candidate discovery; hard-filter engine; rich, explainable candidate results rendered in the assistant conversation.

**Exit gate:** test cases demonstrate that hard constraints (including quantity, location, deadline, required capability, verification threshold, and exclusions) are never overridden by AI ranking or randomisation.

### Phase 4 — Fair Opportunity v1

**Goal:** Distribute consideration fairly among candidates who have already qualified.

Work:
- Implement an append-only opportunity ledger with distinct event types for exposure, shortlist, invitation/RFQ, response, selection, and transaction.
- Define comparable cohorts using the approved category, geography, capability, evidence, and reputation policy.
- Implement the approved reputation band or qualification tier.
- Prioritise candidates with the lowest meaningful opportunity count within the same eligible cohort.
- Use secure random tie-breaking among equally situated candidates; record enough selection metadata to audit the policy and reproduce the eligible set.
- Prevent clients or candidates from directly changing opportunity counters.
- Handle request cancellation, duplicate requests, non-response, decline, and expiry according to Phase 0 policy.
- Build fairness monitoring for opportunity concentration, new entrants, and free/paid cohorts.

**Deliverables:** Fair Opportunity service; event ledger; selection audit record; fairness dashboard; adversarial test suite.

**Exit gate:** simulations and tests show that unqualified candidates never enter selection, repeated exposure is controlled, ties are unbiased, and opportunity counts cannot be manipulated through client-side calls.

### Phase 5 — Transaction records and transactional reputation v1

**Goal:** Establish reputation from actual, evidenced outcomes rather than popularity.

Work:
- Implement agreement/transaction records with agreed specifications, quantity, price, deadlines, parties, and changes.
- Record delivery or service evidence, inspection, acceptance, partial fulfilment, cancellation, refund, and dispute states.
- Require evidence and authorised state transitions for consequential outcome changes.
- Implement category-specific reputation dimensions, initially including fulfilment reliability, quality conformance, timeliness, quantity accuracy, dispute resolution, and evidence confidence where relevant.
- Store evidence events, source, confidence, policy version, and review state.
- Keep score estimate, evidence count, freshness, and confidence distinct.
- Treat new participants as having limited history, not as proven unreliable.
- Make corrections append-only and auditable; provide an appeal process.
- Validate score behaviour against later outcomes before relying on it for consequential ranking.

**Deliverables:** transaction lifecycle; evidence ledger; reputation calculation v1; private reputation view; appeal/correction workflow.

**Exit gate:** every reputation change can be traced to accepted evidence and a versioned policy; unsupported accusations and mere deal failure do not automatically penalise a participant.

### Phase 6 — Message requests, conversations, and deal rooms

**Goal:** Enable permission-based communication and structured negotiation.

Work:
- Let the requester choose to contact a recommended candidate.
- Generate an AI-suggested editable message; never send it without requester approval.
- Implement recipient accept, decline, or reply-with-question behaviour.
- Create private two-way conversations with participant-scoped access.
- Add transparent optional AI assistance for clarification, summaries, quote comparisons, and next-step suggestions.
- Make AI participation visible to all participants and obtain the required conversation-level consent.
- Add quotations, counteroffers, terms, attachments/evidence references, and agreement confirmation.
- Record explicit commitments separately from verified completion.
- Add blocking, reporting, moderation, notification, and abuse controls.

**Deliverables:** message-request workflow initiated from assistant recommendations; separate private participant messaging; AI copilot with consent; deal-room records; notification and safety controls. The user's AURACLE assistant thread remains distinct from the buyer–supplier conversation.

**Exit gate:** no unapproved outbound message or commitment can be sent; declined requests do not open private conversations; non-participants cannot access conversation data.

### Phase 7 — Transaction orchestration and payment partner

**Goal:** Support real transactions without taking unauthorised custody of funds.

Work:
- Select an authorised payment/escrow provider and approve the legal and operational model for the pilot jurisdiction.
- Define provider adapter boundaries so payment-provider logic does not leak into reputation or matching.
- Implement authenticated, idempotent webhooks and reconciliation.
- Model payment states independently from delivery, acceptance, dispute, refund, and payout states.
- Implement only the payment flows approved by the provider and legal review.
- Add operational exception handling, reconciliation reports, and audit trails.

**Deliverables:** approved provider integration; payment state machine; webhook verification; reconciliation and exception tooling.

**Exit gate:** legal/provider approval is documented; duplicate or forged webhooks cannot move funds or mark an order complete; reconciliation tests pass. Until this gate is met, keep live custody/escrow functionality disabled and use non-custodial/manual pilot workflows where appropriate.

### Phase 8 — Connections, annual reports, and communication reputation

**Goal:** Turn verified relationships and longitudinal evidence into useful retention features without compromising trust.

Work:
- Allow either party to invite the other to become a saved connection after a qualifying successful transaction.
- Require acceptance; provide a persistent direct-message entry point for repeat business.
- Keep connection creation separate from reputation and opportunity scoring.
- Build a private annual Reputation Year in Review with dimension percentages, evidence counts, confidence, trends, and evidence-based improvement guidance.
- Implement conversation-reputation consent separately from AI-assistance consent.
- Keep conversation analysis disabled unless all required participants have received notice and provided the required consent.
- Have AI create evidence proposals only; apply deterministic policy, review, and appeal controls before accepted evidence affects a score.
- Keep communication reputation separate from transaction performance and identity/capability verification.
- Never publish private message bodies; minimise retained content and use opaque source references where possible.

**Deliverables:** mutual connection workflow; persistent connection conversations; annual reputation report; consent controls; communication evidence proposals; review and appeal workflow.

**Exit gate:** consent, revocation, privacy, retention, appeals, and evidence provenance are tested end-to-end. Insufficient evidence is shown as insufficient, never converted into a low score.

### Phase 9 — Pilot, evaluation, and controlled launch

**Goal:** Prove that the system works in one real market before expanding.

Work:
- Run a closed pilot with a defined buyer/supplier cohort.
- Manually review edge cases and compare system decisions with the published policy.
- Measure qualified-match rate, time to first qualified match, quote response, agreement conversion, fulfilment, disputes, and repeat transactions.
- Measure opportunity distribution within comparable cohorts, exposure concentration, new-participant access, and free/paid differences.
- Evaluate reputation predictive validity, score stability, appeal rates, and evidence quality.
- Review security, privacy, abuse, support, reliability, and unit economics.
- Fix failures and repeat the pilot before expanding geography or categories.

**Deliverables:** pilot report; fairness and trust review; incident log; prioritised remediation backlog; launch decision.

**Exit gate:** product, fairness, safety, operational, and legal owners explicitly approve expansion. Growth metrics alone are not sufficient.

### Later expansion — New domains and AI-generated digital presence

Only after the product-sourcing pilot is stable:
- **Professional services:** scopes, milestones, deliverables, acceptance, and service-specific reputation.
- **B2B opportunities:** organisation-level permissions, procurement workflows, recurring supplier relationships, and APIs.
- **Employment/talent:** distinct candidate/employer policies, protected data controls, and domain-specific evidence.
- **Knowledge and mentorship:** expertise evidence, session outcomes, and separate trust rules.
- **Personal connections:** a separately governed product area with independent consent, safety, privacy, matching, and reputation policies. Do not reuse commercial reputation as a compatibility score.

## 6. Cross-cutting engineering requirements

These apply to every phase, not as a final clean-up task.

### Security and privacy
- Enforce authorisation on the server and at the data layer.
- Use least privilege for staff and automated agents.
- Encrypt sensitive data in transit and at rest.
- Keep secrets out of source control and client bundles.
- Audit access to sensitive records and administrative overrides.
- Apply purpose limitation, data minimisation, retention schedules, and deletion workflows.
- Prevent cross-organisation and cross-domain data leakage.

### AI reliability
- Treat model output as untrusted input.
- Validate structured output against schemas.
- Keep model prompts, versions, and policy versions traceable.
- Never let AI bypass hard filters or directly mutate consequential state.
- Provide clear uncertainty and source provenance.
- Add adversarial tests for prompt injection in listings, messages, documents, and evidence.

### Data and auditability
- Use append-only ledgers for opportunity and reputation events.
- Make important state transitions explicit and idempotent.
- Record actor, timestamp, source, policy version, and reason for consequential changes.
- Design reproducible calculations from versioned evidence and policy inputs.
- Separate operational records from derived aggregate scores.

### Quality and operations
- Unit-test policy and scoring functions.
- Integration-test permission boundaries and state transitions.
- Use end-to-end tests for the buyer-to-fulfilled-transaction journey.
- Load-test search, matching, messaging, and event processing.
- Monitor latency, failures, queue backlogs, webhook errors, abuse reports, and cost per successful workflow.
- Maintain backups, restore drills, incident response, and support procedures.

## 7. Release acceptance checklist

A first production pilot is not ready until all of the following are true:

- [ ] One initial category and geography are selected and documented.
- [ ] Buyers can create validated structured requests.
- [ ] Suppliers can maintain capability, capacity, availability, and evidence.
- [ ] Hard requirements are enforced before selection.
- [ ] Recommendations distinguish verified, self-declared, and unknown facts.
- [ ] Fair Opportunity operates only within comparable qualified cohorts.
- [ ] Opportunity events are distinct from exposure, selection, and completed transactions.
- [ ] Lowest-opportunity priority and secure random tie-breaking are tested.
- [ ] Opportunity accounting is server-controlled and auditable.
- [ ] Reputation derives from accepted evidence and has confidence/sample-size treatment.
- [ ] Membership contribution is stored separately, disclosed, and disabled until approved.
- [ ] AI-drafted outreach requires explicit requester approval.
- [ ] Recipient controls and private conversation permissions work.
- [ ] AI conversation assistance is transparent and consent-controlled.
- [ ] AI cannot mark payment, delivery, acceptance, or fulfilment complete.
- [ ] Disputes, appeals, corrections, and administrative actions are auditable.
- [ ] Payment/escrow remains disabled until provider and legal approval.
- [ ] Privacy, security, backup, monitoring, and incident procedures are in place.
- [ ] Pilot metrics and expansion gates have been reviewed.

## 8. Decisions to resolve before implementation reaches them

Maintain these in a decision log; do not bury them as assumptions in code.

| Decision | Required by | Notes |
|---|---|---|
| First product category and geography | Phase 0 | Defines the pilot market and evidence model. |
| Meaningful opportunity event | Phase 0 | Must distinguish presentation, shortlist, and RFQ. |
| Cohort and reputation-band policy | Phase 0 / 4 | Determines who is comparable for fair selection. |
| Number of candidates presented | Phase 0 / 4 | Test buyer usefulness and supplier fairness. |
| Opportunity window and decline/non-response treatment | Phase 0 / 4 | Prevents misleading or manipulable counts. |
| Initial reputation dimensions, weights, and evidence rules | Phase 0 / 5 | Validate against real category outcomes. |
| Membership +1 treatment | Before enabling membership influence | Keep feature-flagged; test free-member fairness and obtain legal review. |
| Accepted external evidence | Phase 0 / 5 | Define source reliability and review requirements. |
| Payment/escrow provider and legal model | Before Phase 7 launch | No direct custody without authorisation. |
| Dispute, inspection, refund, and appeal policy | Phase 0 / 5 / 7 | Must be clear before real transactions. |
| Annual reporting period | Phase 8 | Calendar year or participant anniversary. |
| Post-transaction connection rule | Phase 8 | Mutual invitation and acceptance; connection does not boost scores. |
| Conversation retention and revocation policy | Before Phase 8 analysis | Distinguish consent to AI assistance from consent to reputation analysis. |

## 9. Recommended first implementation sprint

After Phase 0 decisions are documented, start with a thin vertical foundation rather than building every screen:

1. Define the first category's domain schema and hard-requirement policy.
2. Implement secure account, organisation, and supplier profile foundations.
3. Create structured product listings and evidence records.
4. Build buyer request creation and deterministic validation.
5. Build candidate retrieval and hard filtering.
6. Demonstrate the complete discovery flow with seeded test suppliers before adding Fair Opportunity or reputation scoring.

This gives the team a working, testable foundation and prevents fairness or reputation algorithms from being built on top of undefined market data.

## 10. Change management

- Keep this plan aligned with the current README specification.
- Record material architecture and policy choices as decision records (ADRs).
- Update phase status only when its exit gate is met.
- Do not mark a feature complete because its UI exists; verify permissions, data integrity, failure handling, auditability, and acceptance tests.
- Any change to reputation, Fair Opportunity, membership influence, consent, or payment custody requires explicit product-policy review and updated tests.


## 11. AI-generated digital presence

Treat generated storefronts, portfolios, professional profiles, and service pages as a product capability, not as a prerequisite for matching.

The capability should be designed after the identity, profile, catalogue, and evidence foundations exist. It may be delivered in a later release once the platform can reliably distinguish participant-provided facts, verified facts, and AI-generated copy.

Release requirements:
- AURACLE proposes the appropriate presence type based on the participant's goals and confirmed information.
- Draft generation is private and unpublished by default.
- The owner reviews the exact content and per-section visibility before publication.
- Explicit approval is recorded against a content version and visibility configuration.
- Public pages never expose private assistant conversations, private participant messages, internal opportunity history, evidence documents, or transaction details by default.
- Public presence can be unpublished and edited by its owner.
- Private matching remains available without public publication.
- Hosted subdomains may be used initially; custom domains require separate domain, security, abuse, and operational decisions.

Do not treat the presence page as authoritative inventory or reputation data. It is a controlled presentation of information whose source records remain in the platform.
