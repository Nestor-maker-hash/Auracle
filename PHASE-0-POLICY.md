# AURACLE Phase 0 — Product and Governance Decisions

**Status:** Baseline decisions for product and engineering design  
**Product:** AURACLE — Fair Opportunity Infrastructure  
**Scope:** Foundational policy decisions; implementation details and numeric scoring formulas remain subject to pilot validation.

This document records the agreed product direction and the proposed operating defaults consolidated during Phase 0. Where a rule is explicitly marked as a baseline or provisional, it must be validated before production launch.

## 1. Product direction

AURACLE is an AI-first, conversation-first platform for discovering and matching people, businesses, suppliers, products, services, capabilities, and opportunities.

The primary interface is a persistent conversation with AURACLE. Users describe what they need in ordinary language. AURACLE clarifies requirements, structures the request, discovers eligible candidates, explains fit, supports comparison, and proposes next steps. Rich results and workflows may appear inside the conversation.

AURACLE is not limited to a single marketplace category. The architecture is universal, while pilots may begin with a focused workflow.

AI may prepare messages, requests, comparisons, agreements, and workflow actions. Consequential actions require the relevant user's approval. AURACLE must never fabricate inventory, verification, payment, fulfilment, agreement, or commitment facts.

## 2. Governed catalogue and seller declarations

AURACLE owns and governs its canonical taxonomy: categories, product types, synonyms, variants, attributes, and units of measure. Sellers do not create arbitrary platform-wide categories.

Sellers describe in natural language what they sell, manufacture, stock, source, distribute, and can deliver. AI maps those declarations to the governed catalogue and proposes structured records for the seller to review and confirm.

If an item is not recognised, AURACLE clarifies the description and checks for an existing equivalent or synonym. A genuinely new canonical category requires authorised AURACLE review; AI cannot independently publish new taxonomy entries.

Keep these records distinct:

- **Catalogue:** what AURACLE recognises.
- **Seller offers:** what a seller declares they offer.
- **Inventory:** quantity physically/currently available.
- **Sourcing or production capacity:** additional quantity the seller may be able to obtain or produce.
- **Fulfilment capability:** delivery areas, capacity, lead times, and limitations.
- **Availability confirmation:** a time-stamped statement with a freshness state.

Never combine stock and sourcing/production capacity and label the total as in-stock. Stale, unknown, or conflicting availability must be labelled accordingly and treated as unknown for eligibility decisions that require confirmed availability. A seller declaration is not independent verification or a guarantee of fulfilment.

## 3. Fair Opportunity framework

Fair Opportunity is a governed consideration system, not a promise of equal outcomes, a guaranteed sale, or a restriction on buyer choice.

### 3.1 Eligibility and qualification

Apply hard eligibility requirements first. Only candidates that satisfy the request's mandatory requirements enter the comparable qualification group. Candidates must be compared within genuinely comparable cohorts; incomparable offers must not be treated as equivalent merely to equalise exposure.

The system may consider fit, relevant evidence, availability freshness, fulfilment capability, and prior opportunity distribution. It must explain material selection factors and retain an auditable record of the policy/version used.

### 3.2 Two separate accounting ledgers

AURACLE maintains two distinct ledgers:

**Ledger A — Discovery exposure**

Records a supplier's buyer-visible discovery exposure. An exposure is recorded when the supplier's profile/card is genuinely presented in the buyer's interface, including a recommended shortlist.

- Merely appearing in an internal candidate pool, hidden search result, or backend ranking does not count.
- Multiple displays to the same buyer for the same request count at most once per supplier.
- The event records the buyer request, supplier, presentation surface, and timestamp.
- Discovery exposure measures visibility, not a commercial request.

**Ledger B — Actionable opportunities**

Records a genuine, actionable commercial approach successfully delivered to a supplier, such as a buyer RFQ, buyer invitation, or approved commercial message request.

- A request counts only when successfully delivered to the recipient; an internally generated or undelivered request does not count.
- For the same buyer, supplier, and underlying request, different delivery mechanisms are deduplicated into one actionable opportunity.
- A genuinely new request may count separately.
- Opening a message, replying, quoting, negotiating, or winning an order does not create additional opportunity counts for the same request.
- Buyer cancellation and supplier decline are recorded as separate outcomes; supplier decline alone does not damage reputation.
- Duplicate, fraudulent, withdrawn, or otherwise invalid requests are separately classified and excluded from ordinary opportunity totals under governed rules.

**Example:** If AURACLE presents three equally qualified suppliers to a buyer, all three receive one discovery-exposure event. If the buyer contacts only one supplier, only that supplier receives an actionable-opportunity event.

### 3.3 Balancing and buyer agency

After hard eligibility and comparable qualification, Fair Opportunity may give consideration to candidates with lower relevant exposure or actionable-opportunity history. When candidates remain within the same acceptable qualification band, use a randomised tie-break rather than automatically preferring a marginally higher score.

The buyer remains free to inspect, compare, and contact any candidate. Fair Opportunity must not force a purchase or prevent a buyer from choosing a candidate outside the initial shortlist.

**Provisional accounting window:** use a configurable rolling 90-day window as the initial balancing baseline. Retain longer-term and lifetime records for audit and analysis. Validate the window and balancing behaviour with pilot data before fixing production policy.

The system should retain enough information to reproduce and audit a selection, including policy/version, eligible cohort, relevant ledger state, and randomisation record.

## 4. Reputation and evidence

Reputation is evidence-based and domain-specific, not a generic popularity score. For the product-supplier domain, track independent dimensions:

1. Reliability — honouring accepted commitments.
2. Product quality — meeting agreed specifications.
3. Delivery — meeting agreed delivery terms.
4. Communication — clarity, responsiveness, and honesty.
5. Order accuracy — correct products, quantities, and documentation.
6. Problem resolution — fair and effective handling of issues.

Platform-recorded transactions are the strongest evidence source. Independently corroborated external transactions may support assessments under defined evidence rules. Self-reported claims and unverified testimonials do not independently change reputation.

Disputed allegations must not automatically lower a score. New participants with insufficient evidence are labelled **insufficient evidence**, not assigned a zero. Controls must address collusion, fabricated transactions, retaliatory feedback, and duplicate evidence. Participants need correction and appeal routes.

Every reputation change must be traceable to its evidence, calculation version, and applicable policy. Annual reputation reports should show dimensions, trends, evidence volume, and reporting period.

Do not finalise numeric weights or thresholds before pilot evidence and testing. Any membership-related contribution must remain separate from earned reputation, be clearly disclosed, and undergo fairness review; it must never be represented as earned performance. Exclude such a contribution from the initial release unless separately approved after testing.

## 5. Privacy, consent, and public presence

New accounts and generated public-presence drafts are private by default.

Assistant conversations and buyer-supplier message bodies are private to their participants. Private messages are never made public as reputation evidence. Conversation-based reputation is a separate, optional feature requiring explicit consent; AI may propose evidence from permitted interactions but cannot automatically change reputation.

AURACLE may generate a storefront, catalogue, professional profile, portfolio, service page, or other suitable digital presence from information supplied by its owner. The owner must review and explicitly approve the actual content and visibility before publication.

Owners control visibility by field or section and can revise, unpublish, or request deletion, subject to legitimate legal retention obligations. Public pages must distinguish owner-declared claims, independently verified facts, and AI-generated descriptions. AI must not invent credentials, clients, projects, testimonials, stock, or outcomes.

Private matching must remain available without a public page. Public presence is a presentation layer, not the authoritative record for inventory, verification, reputation, or transaction state. Evidence documents and sensitive administrative access remain access-controlled and logged.

Define retention periods, export/correction/deletion workflows, and lawful exceptions before launch.

## 6. Messaging, connections, and consent

AURACLE may suggest a message request when outreach could help complete a match. The sender reviews and approves it; the recipient receives a request and chooses whether to engage. A message request does not silently create an unrestricted connection.

After a successful interaction or transaction, either participant may request to add the other as a connection. The other participant's consent is required before a persistent connection is established. Connected participants may then use direct messaging, with appropriate blocking and reporting controls.

## 7. Payments and transaction boundaries

For the initial release, AURACLE coordinates transaction workflows but does not hold customer funds or operate an internal wallet or escrow.

AURACLE may support quotes, accepted terms, milestones, order records, and transaction status. Payments should be handled by appropriately authorised external payment providers, preferably directly between buyer and seller unless a compliant arrangement is separately approved.

Payment status must come from provider-confirmed events or be clearly labelled as manually evidenced. Payment and delivery are separate states; payment alone does not prove fulfilment. Any future custody, wallet, or escrow capability requires separate legal, provider, operational, and risk approval.

## 8. Governance and launch gates

Before production launch, define and test:

- Taxonomy admission, change control, restricted categories, and appeal procedures.
- Evidence standards, dispute handling, anti-collusion controls, and reputation appeals.
- Fair Opportunity cohort definitions, deduplication, balancing windows, auditability, and abuse controls.
- Data retention, consent records, access controls, deletion exceptions, and incident response.
- Public-page moderation, impersonation reporting, takedown, and ownership verification.
- Payment-provider responsibilities and legal/operational boundaries.

No AI-generated claim or recommendation overrides a hard safety, eligibility, privacy, or consent rule.

## 9. Decisions intentionally deferred

The following are not fixed by this Phase 0 baseline:

- Numeric reputation weights, thresholds, and minimum evidence volumes.
- Final Fair Opportunity formula and the precise rolling-window duration after pilot validation.
- Membership contribution to any displayed reputation-related metric.
- Escrow, wallet, or funds custody.
- Broad public launch categories and geographic sequencing.
- Custom domains and advanced public-presence features.

These require evidence, testing, and explicit approval rather than assumptions.
