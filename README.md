# AURACLE — Fair Opportunity Infrastructure
## Technical Product Specification — v0.6

**Status:** Proposed architecture for validation  
**Date:** 25 December 2026  
**Version:** v0.6 — adds governed product taxonomy, seller-declared supply intelligence, and consent-based AI-generated digital presence  
**Working concepts:** Universal Matching, Transactional Reputation, Fair Opportunity  
**Scope:** Product and supplier matching first; extensible to professional services, business opportunities, and consent-based personal connections.

---

# 1. Product definition

AURACLE is an AI-first conversational matching platform. Its primary application interface is a persistent AI assistant conversation, similar in interaction style to ChatGPT. A user describes what they need in ordinary language, and AURACLE understands the intent, asks clarifying questions, coordinates specialised platform capabilities, and presents results, explanations, comparisons, and permitted actions directly in the conversation. Supporting workspaces exist for tasks that benefit from structured management, but the default experience is conversation-first rather than a conventional marketplace dashboard.

The platform helps a person or organisation discover suitable people, businesses, products, services, or opportunities that can satisfy a need.

It is not a conventional marketplace with a chatbot attached. The conversation is the primary way users access AURACLE's capabilities. Behind that interface, the platform combines:

1. **Intent understanding** — translate a natural-language request into precise requirements.
2. **Discovery and matching** — find candidates that can satisfy those requirements.
3. **Verification and transactional reputation** — assess identity, capabilities, and evidence of actual performance.
4. **Fair Opportunity** — distribute consideration among qualified candidates instead of repeatedly exposing only the most popular candidates.
5. **Connection and execution** — facilitate introductions, negotiation, agreements, and transaction workflows.
6. **AI-assisted message requests** — help a requester initiate a permission-based conversation with a recommended candidate using a suggested, editable message.  
7. **AI-supported discussion** — allow participants to involve the AI transparently in an accepted conversation for clarification, summaries, comparisons, and next-step assistance.  
8. **Annual reputation report** — provide each participant with a year-end breakdown of their reputation by performance dimension, evidence volume, trends, and practical improvement areas.  
9. **Post-transaction connections** — let both parties save a successful business relationship as a connection and reopen a direct conversation instantly for future work.

The platform's long-term scope can include:
- Products and suppliers.
- Professional and local services.
- Business-to-business sourcing and opportunities.
- Employment and talent discovery.
- Knowledge, mentorship, and problem-solving.
- Personal connections and relationships, subject to separate consent and privacy rules.

The initial implementation should focus on product and supplier sourcing. The architecture should support additional domains without treating every domain as identical.

## 1.1 Product principles

- **Conversation-first interaction:** users access the product through a persistent AI conversation; rich results and actions appear within that conversation.
- **Need-first discovery:** users describe the outcome they need, not just a marketplace category.
- **Evidence over popularity:** recommendations use relevant evidence of capability and performance, not review counts alone.
- **Fair access:** qualified participants should receive a fair share of consideration over time.
- **No guaranteed outcome:** a recommendation or opportunity is not a promise of a sale, job, contract, or relationship.
- **Transparent commercial influence:** paid membership benefits must be disclosed and must not be represented as earned performance.
- **Consent and control:** users control discoverability, data use, and whether to accept a connection or message request. AI-drafted outreach is never sent without explicit approval.
- **Auditable decisions:** eligibility, score components, selection, and transaction outcomes must be explainable and recorded.
- **Safe execution:** payment holding, escrow, custody, and payouts must use appropriately authorised providers and legally reviewed arrangements.

---

# 2. Core concepts and terminology

| Term | Definition |
|---|---|
| Request | A buyer's or user's description of a need, including constraints. |
| Candidate | A person, business, product, service, or opportunity considered for a request. |
| Hard requirement | A condition that must be met to qualify, such as quantity, location, deadline, certification, or consent. |
| Transactional reputation | A category-specific measure derived from verified work and transaction outcomes. |
| Membership contribution | A disclosed subscription-related score modifier proposed as +1 percentage point for an active eligible subscription. |
| Recommendation score | A displayed/decision-support score that combines earned transactional reputation and any disclosed modifier. It is not itself proof or a credential. |
| Qualified pool | Candidates who pass all hard requirements and minimum evidence thresholds for a request. |
| Reputation band | The acceptable score interval used to identify similarly qualified candidates for a particular request. |
| Opportunity | A recorded chance to be considered for a particular request, such as an invitation, shortlist placement, or buyer-facing presentation. |
| Exposure | A candidate being shown or presented to a requester. Exposure is not necessarily a direct invitation or a completed transaction. |
| Message request | A proposed first-contact message sent to a candidate after the requester chooses to contact them. The recipient can accept, decline, or respond according to the request policy. |
| Assistant conversation | The user's persistent private conversation with AURACLE, used to express needs, receive results, and initiate permitted workflows. It is not a buyer–supplier message thread. |
| Conversation | A private, permission-controlled discussion between participants after the message request is accepted or otherwise answered under the configured policy. |
| AI conversation assistance | A clearly disclosed, consent-based AI participant or copilot that can help the parties understand, draft, summarise, and compare information in that conversation. |
| Fair Opportunity | The policy and algorithm that distribute comparable opportunities among qualified candidates using opportunity history and controlled random selection. |
| Transaction outcome | Evidence-backed result of an agreement: fulfilled, partially fulfilled, cancelled, disputed, refunded, or otherwise resolved. |
| Escrow workflow | An orchestration process using a suitable authorised provider to hold/release funds under agreed conditions. |

Important: opportunity, exposure, response, selection, contract, and successful fulfilment are separate events. Do not collapse them into one counter.

---

# 3. Actors and permissions

## 3.1 Actors

- **Requester / Buyer:** creates a request, reviews candidates, communicates, chooses whether to transact, and confirms or disputes fulfilment.
- **Provider / Seller:** offers products, services, capabilities, or opportunities; responds to requests; fulfils agreements.
- **Organisation administrator:** manages an organisation profile, members, listings, and permissions.
- **Platform operations:** handles safety, fraud review, support, verification exceptions, and disputes under controlled permissions.
- **Verification partner:** supplies identity, business, credential, or other verification results where integrated.
- **Payment / escrow partner:** handles regulated payment collection, safeguarding, escrow-like holding, release, refunds, and payouts as permitted.
- **AI agent:** parses requests, retrieves candidates, drafts questions and comparisons, and facilitates approved workflows. It must not fabricate facts or make unapproved commitments.

## 3.2 Permission principles

- Users can choose which profile fields are visible to each matching domain.
- Business data is not automatically available to personal matchmaking.
- Personal relationship preferences are not available to commercial matching.
- The AI can use only data permitted for the request's declared purpose.
- Staff access is least-privilege and audited.
- Platform administrators cannot silently alter reputation or opportunity records.
- Corrections must be represented as auditable adjustments, not destructive edits.

---

# 4. System architecture

## 4.1 Logical components

0. **Conversational Application and Assistant Orchestration**
   - Persistent assistant conversations, conversation history, streaming responses, rich interactive response rendering, approved tool orchestration, and user confirmation flows. This is the primary application interface, not the authoritative source of business state.
1. **Identity and Access Service**
   - Accounts, sessions, organisations, memberships, roles, consent, and account status.
2. **Profile and Capability Service**
   - Product catalogues, service capabilities, locations, capacity, availability, credentials, and evidence.
3. **Request / Intent Service**
   - Natural-language intake, structured requirements, clarification questions, and request lifecycle.
4. **Discovery Service**
   - Search and retrieval of candidate profiles, products, services, and organisations.
5. **Eligibility and Verification Service**
   - Hard requirement checks, verification status, evidence freshness, and risk flags.
6. **Transactional Reputation Service**
   - Category-specific performance measures based on verified transaction events.
7. **Membership Service**
   - Subscription status, entitlements, billing state, and disclosed score contribution.
8. **Fair Opportunity Service**
   - Opportunity ledger, comparable opportunity cohorts, exposure balancing, selection, and audit.
9. **Connection / Deal Room Service**
   - AI-suggested message requests, recipient approval, two-way conversations, quotations, offers, negotiation history, and agreement records.
- Consent-based customer connections created after successful transactions, with a persistent direct-message thread for repeat business.
10. **Transaction Orchestration Service**
    - Payment provider integration, escrow workflow state, delivery evidence, inspection, disputes, refunds, and release instructions.
11. **Outcome and Analytics Service**
    - Event processing, metrics, reputation recalculation, fairness monitoring, and reporting.
12. **Trust, Safety, and Governance**
    - Reporting, appeals, moderation, fraud detection, privacy requests, and audit access.

## 4.2 High-level flow

```mermaid
flowchart TD
    A[User starts in AURACLE assistant conversation] --> A1[Describe need in natural language]
    A1 --> B[Intent parsing]
    B --> C[Structured request and clarification]
    C --> D[Candidate discovery]
    D --> E[Hard requirement checks]
    E --> F[Verification and evidence checks]
    F --> G[Transactional reputation]
    G --> H[Membership contribution disclosed]
    H --> I[Qualified pool and reputation band]
    I --> J[Fair Opportunity selection]
    J --> K[Candidate presentation / introduction]
    K --> L[AI-suggested message request] 
    L --> L2[Recipient accepts, declines, or replies with a question] 
    L2 --> L3[Two-way conversation with transparent optional AI assistance] 
    L3 --> L4[Negotiation and agreement]
    L --> M[Authorised payment or escrow partner]
    M --> N[Delivery / service performance]
    N --> O[Inspection, confirmation, or dispute]
    O --> P[Verified outcome events]
    P --> Q[Reputation and opportunity metrics updated]
```

## 4.3 Architecture boundaries

- The AI model proposes structured interpretations; deterministic services enforce eligibility, permissions, money movement, and opportunity accounting.
- The AI must not directly write reputation scores or mark transactions fulfilled.
- AI participation in private conversations must be disclosed to all participants and governed by explicit conversation-level consent. The AI must not silently inspect or use private messages for unrelated matching or model training.
- The Fair Opportunity service must be independently testable and auditable.
- Payment-provider webhooks must be authenticated, idempotent, and reconciled.
- Every domain (commerce, services, employment, relationships) must have its own policy configuration, data permissions, and reputation model.
- Personal matchmaking should be a separate domain module, not a simple extension of commercial supplier ranking.

---

# 5. Request and matching model

## 5.1 Example request

A buyer says:

> Find 500 pillows, within my budget, delivered to Enugu within 14 days. I need a manufacturer or authorised distributor, not a small retailer.

The intent service should produce a structured request similar to:

```json
{
  "domain": "product_sourcing",
  "item": "pillow",
  "quantity": 500,
  "unit": "piece",
  "max_unit_price": 15000,
  "currency": "NGN",
  "delivery_location": {
    "city": "Enugu",
    "country": "NG"
  },
  "delivery_deadline": "2027-01-08",
  "supplier_types": ["manufacturer", "authorised_distributor"],
  "excluded_supplier_types": ["retailer"],
  "quality_requirements": [],
  "evidence_requirements": [],
  "requester_visibility": "private",
  "connection_mode": "request_for_quote"
}
```

This is an example only. The system must ask for clarification when an essential field is ambiguous. It must not invent a price, deadline, specification, or delivery commitment.

## 5.2 Hard requirements versus preferences

**Hard requirements** disqualify a candidate if not met:
- Product or service capability.
- Quantity/capacity.
- Delivery location or service area.
- Deadline/availability.
- Required certifications or licences.
- Minimum acceptable evidence or verification.
- Explicit exclusions.
- Consent and account status.

**Preferences** influence ordering or presentation but do not automatically disqualify:
- Preferred brand or material where alternatives are allowed.
- Shorter delivery time.
- Stronger relevant track record.
- Lower price within budget.
- Preferred distance.
- More complete documentation.

A candidate must never be selected randomly if it fails a hard requirement.

## 5.3 Matching stages

1. Parse request.
2. Validate structured fields.
3. Ask for missing critical information.
4. Retrieve candidates using category, capability, product attributes, location, and availability.
5. Evaluate hard constraints.
6. Evaluate verification and evidence freshness.
7. Calculate domain-specific transactional reputation.
8. Apply the disclosed membership contribution, if enabled by policy.
9. Construct the eligible reputation band.
10. Run Fair Opportunity.
11. Present an explainable shortlist.
12. Let the requester decide whether to contact or transact.

The platform should show why a candidate qualifies, which facts are verified, which are self-declared, and what remains unknown.

---

# 6. Transactional reputation model

## 6.1 Principle

Transactional reputation is earned through evidence of actual performance on the platform or through independently verified evidence accepted under a defined policy. It is not simply an average of user reviews.

For product sourcing, useful evidence includes:
- Agreed quantity versus quantity delivered.
- Agreed delivery deadline versus actual delivery.
- Agreed specifications versus inspected/accepted specifications.
- Whether the order was completed, partially completed, cancelled, refunded, or disputed.
- How disputes were resolved.
- Whether the provider communicated and remedied a failure.
- Repeat fulfilment across separate orders.
- Evidence source and verification confidence.

For services, equivalent domain-specific measures may include agreed scope, milestones, quality acceptance, timeliness, and remediation.

## 6.2 Separate reputation dimensions

Do not reduce all performance to one opaque number internally. Maintain separate dimensions, for example:

- `fulfilment_reliability`
- `quality_conformance`
- `timeliness`
- `quantity_accuracy`
- `communication_and_resolution`
- `dispute_outcome`
- `evidence_confidence`

The user-facing summary may show a combined score, but the system should retain the dimensions and evidence supporting it.

## 6.3 Initial illustrative formula

A possible initial model for product suppliers:

```text
earned_reputation =
    100 * (
      0.30 * fulfilment_reliability +
      0.25 * quality_conformance +
      0.20 * timeliness +
      0.10 * quantity_accuracy +
      0.10 * dispute_resolution +
      0.05 * evidence_confidence
    )
```

Each component is normalised to `[0, 1]`.

This is a starting hypothesis, not a validated formula. The weights must be tested with real outcomes, category experts, and buyer/seller feedback. Some domains require different weights.

### Example component definitions

- Fulfilment reliability: proportion of eligible orders fulfilled according to the agreed outcome, with partial fulfilment treated proportionately.
- Quality conformance: proportion of accepted units/milestones meeting the agreed specification, using documented inspection or buyer acceptance where appropriate.
- Timeliness: performance against the agreed delivery or milestone date, adjusted only for documented mutually accepted changes or verified external events.
- Quantity accuracy: delivered/accepted quantity relative to agreed quantity.
- Dispute resolution: whether substantiated issues were remedied or resolved according to the agreement. A buyer raising a dispute must not automatically count as seller fault.
- Evidence confidence: confidence in the source and completeness of evidence, not a popularity measure.

## 6.4 Sample-size confidence

A provider with one successful transaction should not be represented as equally proven as a provider with hundreds of consistent transactions.

Store both:
- Score estimate.
- Evidence volume and confidence interval / confidence band.

A simple initial confidence adjustment for display could be:

```text
confidence = n / (n + k)
display_confidence_adjusted_score =
    confidence * observed_score
    + (1 - confidence) * category_baseline
```

Where:
- `n` is the number of eligible, independently verified completed transactions.
- `k` is a tunable prior-strength parameter.
- `category_baseline` is a neutral baseline for that category.

Do not use this example as a final production formula without validation. Display transaction count and evidence freshness alongside the score. New participants should be labelled “limited history” rather than automatically labelled unreliable.

## 6.5 Membership contribution (+1 percentage point proposal)

The proposal is that an active paid subscription contributes **+1 percentage point** to the recommendation score. A free participant can still earn a higher score through performance and overtake a subscriber. If the free participant subscribes, the same +1 point applies.

Implement it as two separate stored values:

```text
earned_transactional_reputation: 0..100
membership_contribution: 0 or 1
recommendation_score: min(100, earned_transactional_reputation + membership_contribution)
```

Example:
- Free participant: earned 75, contribution 0, recommendation score 75.
- Subscriber: earned 70, contribution 1, recommendation score 71.
- If the 75-point participant subscribes: earned 75, contribution 1, recommendation score 76.

**Critical disclosure and safeguards:**
- Never alter or overwrite earned transactional reputation because of subscription.
- Label the +1 as a membership contribution, not verified performance.
- Do not let subscription bypass hard requirements, identity checks, safety checks, or minimum evidence thresholds.
- Do not guarantee that the bonus causes selection.
- Measure whether the bonus creates systematic disadvantage for free participants.
- The exact treatment of this modifier in reputation bands and Fair Opportunity must be policy-configurable and tested before launch.
- Obtain legal and consumer-protection review of any paid influence on recommendations in each operating market.

The product owner must decide whether the +1 applies to all domains or only commercial matching. It should not automatically affect sensitive personal matchmaking.

---

## 6.6 Annual reputation report and improvement guidance

At the end of each calendar year (and optionally at any time on demand), AURACLE should generate a private **Reputation Year in Review** for each participant. The report explains how their performance was measured and where they can improve. It is a diagnostic report, not a public ranking or a guarantee of future performance.

The report should include:
- Overall earned transactional reputation for each active domain/category, with membership contribution shown separately and excluded from earned-performance reporting.
- A percentage score for every applicable performance dimension, such as fulfilment reliability, quality conformance, timeliness, quantity accuracy, communication/resolution, dispute outcomes, and evidence confidence.
- Evidence count, eligible transaction count, confidence band, and the period covered for every score.
- Comparison with the participant's own previous period, showing improvement, decline, or insufficient comparable evidence.
- A short explanation of the strongest dimensions and the dimensions with the clearest improvement opportunity.
- Actionable suggestions tied to evidence, e.g. improve delivery-date communication, document product specifications before accepting orders, or reduce quantity discrepancies.
- A record of appeals, corrections, policy versions, and any excluded or unresolved transactions that materially affect interpretation.

### Report safeguards
- Do not present a percentage without its evidence count and confidence context.
- Do not compare participants across unrelated domains or materially different categories.
- Do not treat a low sample size as proof of poor performance; label it as limited evidence.
- Do not allow paid membership to improve annual earned-reputation scores.
- Do not let AI invent reasons for a score. Every explanation and recommendation must trace to recorded dimensions and eligible evidence.
- Give participants a way to challenge inaccurate transaction evidence and request correction.
- Keep the detailed report private by default. The participant chooses what summary, if any, to share publicly.
- Use the policy version applicable to each reporting period and explain material changes in scoring methodology.

The annual report should answer three questions clearly: **What am I doing well? What should I improve? What evidence supports that conclusion?**

# 7. Fair Opportunity specification

## 7.1 Purpose

Fair Opportunity is designed to prevent a small group of already-visible participants from receiving nearly all consideration when other candidates are also qualified.

It is not a guarantee of equal sales, equal income, equal contracts, or equal outcomes.

It distributes **opportunities to be considered**, not guaranteed business.

## 7.2 Opportunity types

Record distinct event types:

1. `eligible_for_request` — passed qualification for a request.
2. `presented_to_requester` — included in the buyer-facing shortlist.
3. `invited_to_respond` — directly invited to quote or respond.
4. `requester_opened_profile` — profile was meaningfully viewed, if tracked with appropriate privacy notice.
5. `responded_to_opportunity` — provider responded.
6. `shortlisted_by_requester` — requester actively shortlisted provider.
7. `selected_for_negotiation` — requester chose to negotiate.
8. `agreement_created` — parties reached an agreement.
9. `transaction_completed` — verified completion.

The fairness algorithm must declare which event counts as a distributable opportunity. A recommended MVP definition is `presented_to_requester` or `invited_to_respond`, depending on the product workflow. Do not count a hidden algorithmic impression as a meaningful opportunity.

## 7.3 Comparable opportunity cohorts

Opportunity counts must be compared only among participants who are reasonably comparable.

Cohort dimensions may include:
- Domain and subcategory.
- Product/service specification.
- Geographic service area.
- Quantity/capacity band.
- Delivery window or availability.
- Request type and price band, where relevant.
- Verification/eligibility tier.

A pillow seller should not compete for opportunity balance with a software developer. A supplier who can deliver 500 units should not be compared with one who can only deliver 10.

## 7.4 Eligibility and reputation band

First apply all hard requirements. Then define a qualified pool.

A reputation band may be configured per request/category, for example:
- Minimum recommendation score.
- Maximum acceptable score difference from the top eligible score.
- Or an explicit policy band such as 75–85.

Do not hardcode one universal band for every category.

Possible policy:

```text
qualified = candidates passing all hard requirements
eligible = qualified candidates with score >= configured_minimum
band = candidates whose recommendation_score is within configured_band
```

An alternative is to select all candidates above the minimum and use score tiers. The policy must be tested to avoid excluding new but capable providers.

## 7.5 Fairness selection policy

Recommended baseline:
1. Filter hard requirements and safety/consent.
2. Form the eligible reputation band.
3. Group candidates by comparable opportunity cohort.
4. Prioritise candidates with the lowest meaningful opportunity count in the defined rolling period.
5. Among candidates tied at the lowest count, select randomly.
6. Select a configurable number of candidates.
7. Record the candidate set, policy version, opportunity counts, randomisation method, and result.
8. Update opportunity counts only when the defined meaningful opportunity event occurs.

This is a lexicographic policy: qualification first, opportunity balance second, random selection as the tie-breaker. It avoids allowing a tiny score difference (for example, 80 versus 78) to dominate once both candidates are inside the acceptable band.

## 7.6 Rotation example

Ten eligible pillow sellers are in the same cohort. Each has received one meaningful opportunity except Seller 10, who has received none.

For the next comparable request, Seller 10 is prioritised. Once all ten have received one opportunity, the next selection is random among those tied at the lowest count.

This is not a permanent queue. Availability, capacity, opt-in status, request fit, and recent opportunities are rechecked every time.

## 7.7 Pseudocode

```text
function selectFairOpportunity(request, candidates, policy):
    eligible = []

    for candidate in candidates:
        if not candidate.is_active:
            continue
        if not candidate.has_required_consent:
            continue
        if not passes_hard_requirements(candidate, request):
            continue
        if not passes_required_verification(candidate, request):
            continue

        earned = calculate_transactional_reputation(candidate, request.domain)
        membership = active_membership_contribution(candidate, request.domain, policy)
        recommendation_score = min(100, earned + membership)

        if recommendation_score < policy.minimum_score:
            continue

        eligible.append({
            candidate_id: candidate.id,
            earned_reputation: earned,
            membership_contribution: membership,
            recommendation_score: recommendation_score,
            cohort_id: build_comparable_cohort(candidate, request)
        })

    if eligible is empty:
        return no_match_result_with_reason_codes()

    band = apply_configured_reputation_band(eligible, request, policy)

    # If the band is empty due to policy configuration, do not silently widen it.
    # Return a policy/configuration outcome or use an explicitly configured fallback.

    cohort = choose_relevant_cohort(band, request)
    for candidate in cohort:
        candidate.opportunity_count = count_meaningful_opportunities(
            candidate.id,
            cohort.id,
            policy.rolling_window
        )

    lowest_count = min(c.opportunity_count for c in cohort)
    least_exposed = [c for c in cohort if c.opportunity_count == lowest_count]

    selected = cryptographically_secure_random_sample(
        least_exposed,
        min(policy.shortlist_size, len(least_exposed))
    )

    record_selection_audit(
        request_id=request.id,
        eligible_candidate_ids=eligible.ids,
        band_candidate_ids=band.ids,
        selected_candidate_ids=selected.ids,
        policy_version=policy.version,
        cohort_id=cohort.id,
        opportunity_counts=cohort.opportunity_counts,
        randomization_method="CSPRNG",
        selection_seed_or_commitment=auditable_randomness_commitment()
    )

    return selected
```

Implementation notes:
- Do not expose private candidate data in the audit record to buyers.
- Use a cryptographically secure random number generator for selection.
- Keep an auditable commitment/proof approach; do not expose a seed in a way that enables manipulation before selection.
- Do not update the opportunity count merely because the algorithm considered a candidate internally.
- If a candidate is shown to the buyer, record the defined meaningful opportunity event.
- If a candidate declines or does not respond, record that separately; policy may prevent repeated invitations within a short cooldown.
- Ensure platform operators cannot secretly alter candidate ordering or opportunity counts.
- Provide an appeal/correction process for erroneous opportunity records.

## 7.8 Fair Opportunity metrics

Track:
- Opportunity share by eligible participant.
- Distribution of opportunity counts within comparable cohorts.
- Time since last meaningful opportunity.
- Qualified participants never exposed.
- Exposure-to-response rate.
- Response-to-shortlist rate.
- Shortlist-to-agreement rate.
- Completion and dispute rates by opportunity tier.
- Outcomes for new participants versus established participants.
- Free versus subscribed participant exposure and selection rates.
- Selection distribution across geography and relevant cohorts.

Fairness is not proven merely because opportunity counts are equal. Monitor whether the policy causes lower fulfilment quality, discriminatory exclusion, or systematic disadvantages.

---

# 8. Transaction and escrow workflow

## 8.1 Important legal/operational boundary

The platform should initially orchestrate transaction states and integrate with appropriately authorised payment/escrow partners. It must not assume it can independently hold, safeguard, pool, convert, or release customer funds without the required authorisations and legal structure.

Before launch, obtain jurisdiction-specific advice for Nigeria and each later market on payment services, custody, escrow, consumer protection, AML/CFT, sanctions, tax, and data protection.

## 8.2 Example transaction states

```text
draft
  -> terms_agreed
  -> awaiting_funding
  -> funding_pending
  -> funded_confirmed
  -> fulfilment_in_progress
  -> delivery_submitted
  -> inspection_or_acceptance
  -> release_pending
  -> released
```

Alternative terminal or exception states:
- `funding_failed`
- `cancelled`
- `partially_fulfilled`
- `disputed`
- `refund_pending`
- `refunded`
- `expired`
- `provider_reconciliation_required`

Only a verified provider webhook or provider API confirmation may mark funds as funded, released, or refunded. A client-side redirect is not proof of payment.

## 8.3 Transaction event evidence

Store:
- Agreed scope and versioned terms.
- Buyer and seller identities.
- Item/service, quantity, price, currency.
- Delivery location and agreed dates.
- Payment provider and external reference.
- Provider-confirmed funding/release/refund events.
- Delivery evidence and timestamps.
- Inspection/acceptance evidence.
- Dispute records and resolution.
- Immutable event history.

Never store raw card credentials or payment secrets. Store provider references and only the minimum required payment metadata.

## 8.4 Escrow release policy

Release conditions must be agreed before funding. Possible conditions include:
- Buyer confirms receipt.
- Independent inspection passes.
- A defined acceptance period expires without a valid dispute.
- A milestone is accepted.
- A dispute process resolves in favour of release or refund.

The platform should not invent release conditions after funds are committed. Dispute handling must be accessible to both parties.

---

# 9. Data model

The following is a logical relational model. Exact SQL types, indexes, RLS rules, and provider-specific fields will be defined during implementation.

## 9.1 Identity and profiles

### `users`
- `id` UUID primary key
- `email` / authentication reference
- `status`
- `created_at`
- `updated_at`

### `organisations`
- `id`
- `name`
- `registration_country`
- `registration_number` (restricted)
- `status`
- `created_at`

### `organisation_members`
- `organisation_id`
- `user_id`
- `role`
- `status`

### `profiles`
- `id`
- `owner_user_id` nullable
- `organisation_id` nullable
- `display_name`
- `profile_type`
- `summary`
- `discoverability_status`
- `created_at`
- `updated_at`

### `profile_domain_settings`
- `profile_id`
- `domain`
- `discoverable`
- `allowed_data_categories`
- `consent_version`
- `updated_at`

### `capabilities`
- `id`
- `profile_id`
- `domain`
- `category`
- `description`
- `capacity`
- `service_area`
- `availability`
- `verification_status`

### `products`
- `id`
- `seller_profile_id`
- `title`
- `category`
- `attributes`
- `unit`
- `available_quantity`
- `price`
- `currency`
- `status`

### `evidence_items`
- `id`
- `profile_id`
- `domain`
- `evidence_type`
- `issuer`
- `source_type`
- `verification_status`
- `issued_at`
- `expires_at`
- `storage_reference`
- `created_at`

Sensitive evidence storage must be access-controlled; do not expose raw identity documents publicly.

## 9.2 Requests and matching

### `requests`
- `id`
- `requester_profile_id`
- `domain`
- `title`
- `natural_language_input`
- `structured_requirements` JSONB
- `budget_min`
- `budget_max`
- `currency`
- `quantity`
- `delivery_or_completion_deadline`
- `location`
- `status`
- `visibility`
- `created_at`

### `request_candidates`
- `id`
- `request_id`
- `candidate_profile_id`
- `hard_requirement_result`
- `eligibility_status`
- `earned_reputation_snapshot`
- `membership_contribution_snapshot`
- `recommendation_score_snapshot`
- `reason_codes`
- `created_at`

Snapshots preserve what the system knew when a recommendation was made.

## 9.3 Reputation

### `reputation_policies`
- `id`
- `domain`
- `category`
- `version`
- `weights` JSONB
- `minimum_evidence_policy` JSONB
- `effective_from`
- `effective_to`
- `status`

### `reputation_components`
- `id`
- `profile_id`
- `domain`
- `component_key`
- `score`
- `sample_size`
- `confidence`
- `calculated_at`
- `policy_version`

### `reputation_snapshots`
- `id`
- `profile_id`
- `domain`
- `earned_score`
- `evidence_count`
- `confidence`
- `policy_version`
- `calculated_at`

### `reputation_events`
- `id`
- `profile_id`
- `transaction_id`
- `domain`
- `event_type`
- `evidence_reference`
- `event_weight`
- `occurred_at`
- `verified_at`
- `status`

Reputation events should be append-only. Corrections should create compensating or superseding events with reasons and actor identity.

## 9.4 Membership

### `subscriptions`
- `id`
- `profile_id` or `organisation_id`
- `plan_id`
- `status`
- `starts_at`
- `ends_at`
- `billing_provider`
- `provider_subscription_reference`

### `membership_policies`
- `id`
- `plan_id`
- `domain`
- `recommendation_contribution`
- `effective_from`
- `effective_to`
- `policy_version`

The proposed contribution is `1.0` percentage point for an eligible active subscription, subject to policy and legal review. It must be stored separately from earned reputation.

## 9.5 Fair Opportunity

### `opportunity_cohorts`
- `id`
- `domain`
- `category`
- `geographic_scope`
- `capacity_band`
- `request_type`
- `policy_version`

### `opportunity_events`
- `id`
- `request_id`
- `candidate_profile_id`
- `cohort_id`
- `event_type`
- `counts_as_opportunity`
- `occurred_at`
- `source`
- `policy_version`

### `fair_opportunity_selections`
- `id`
- `request_id`
- `cohort_id`
- `eligible_set_hash`
- `selected_candidate_ids`
- `opportunity_counts_snapshot`
- `reputation_band`
- `randomization_method`
- `audit_commitment`
- `policy_version`
- `created_at`

Do not store an exposed random seed that could allow pre-selection manipulation. The audit design should support later verification without leaking private data.

## 9.6 Deals, transactions, and disputes

### `connections`
- `id`
- `request_id` nullable
- `transaction_id` nullable
- `initiated_by_profile_id`
- `profile_a_id`
- `profile_b_id`
- `connection_type` (`post_transaction`, `direct_request`, `other`)
- `status` (`pending`, `active`, `declined`, `blocked`, `removed`)
- `consent_status`
- `created_at`
- `accepted_at`
- `ended_at`

A post-transaction connection must reference a qualifying completed transaction. Both parties should be offered the option to add the other as a customer/supplier connection after successful completion. The connection is not automatically created merely because a transaction occurred. Depending on the product's chosen consent model, one party may send an invitation and the other must accept, or both may confirm from the transaction-completion screen.

### `annual_reputation_reports`
- `id`
- `profile_id`
- `domain`
- `category` nullable
- `report_year`
- `period_start`
- `period_end`
- `earned_score`
- `component_scores` JSONB
- `evidence_summary` JSONB
- `confidence_summary` JSONB
- `trend_summary` JSONB
- `improvement_recommendations` JSONB
- `policy_version`
- `generated_at`
- `visibility` (`private`, `shared_by_owner`)

Reports should be immutable snapshots once issued. A corrected report should supersede the previous version and explain the correction rather than silently rewriting history.

### `message_requests`
- `id`
- `request_id` nullable
- `sender_profile_id`
- `recipient_profile_id`
- `message_body`
- `status` (`pending`, `accepted`, `declined`, `replied`, `expired`, `withdrawn`, `blocked`)
- `origin` (user_composed, ai_suggested, ai_drafted_user_approved)
- `sent_at`
- `responded_at`
- `expires_at`
- `created_at`

### `conversations`
- `id`
- `message_request_id` nullable
- `domain`
- `status`
- `ai_assistance_status` (`disabled`, `pending_consent`, `enabled`)
- `created_at`
- `closed_at`

### `conversation_participants`
- `conversation_id`
- `profile_id`
- `role`
- `joined_at`
- `left_at`
- `blocked_at`

### `conversation_messages`
- `id`
- `conversation_id`
- `sender_profile_id` nullable
- `sender_type` (`user`, `ai`, `system`)
- `body`
- `message_type`
- `created_at`
- `edited_at`
- `deleted_at`

### `conversation_ai_consents`
- `id`
- `conversation_id`
- `participant_profile_id`
- `consent_status`
- `policy_version`
- `consented_at`
- `revoked_at`

Message bodies and consent records require strict participant-scoped access control. Do not expose private messages to other candidates, requesters, or organisation members without explicit permissions.

### `deals`
- `id`
- `request_id`
- `buyer_profile_id`
- `seller_profile_id`
- `terms_version`
- `agreed_terms`
- `status`
- `created_at`

### `transactions`
- `id`
- `deal_id`
- `currency`
- `gross_amount`
- `platform_fee`
- `payment_partner`
- `external_payment_reference`
- `status`
- `created_at`

### `transaction_events`
- `id`
- `transaction_id`
- `event_type`
- `actor_type`
- `actor_id`
- `provider_event_reference`
- `evidence_reference`
- `payload_redacted`
- `occurred_at`
- `recorded_at`

### `deliveries`
- `id`
- `transaction_id`
- `quantity_expected`
- `quantity_delivered`
- `delivery_due_at`
- `delivered_at`
- `evidence_reference`
- `status`

### `acceptances`
- `id`
- `transaction_id`
- `accepted_quantity`
- `accepted_at`
- `acceptance_evidence`
- `status`

### `disputes`
- `id`
- `transaction_id`
- `opened_by`
- `reason_code`
- `description`
- `status`
- `resolution`
- `resolved_at`

### `audit_log`
- `id`
- `actor_id`
- `action`
- `resource_type`
- `resource_id`
- `reason`
- `before_hash`
- `after_hash`
- `created_at`

---

# 10. API contracts

The following are proposed REST-style contracts. They are logical contracts, not implemented endpoints.

Base path: `/v1`

## 10.1 Create a request

`POST /requests`

Request:

```json
{
  "domain": "product_sourcing",
  "description": "Find 500 pillows delivered to Enugu within 14 days",
  "requirements": {
    "product": "pillow",
    "quantity": 500,
    "unit": "piece",
    "max_unit_price": 15000,
    "currency": "NGN",
    "delivery_location": "Enugu, Nigeria",
    "delivery_deadline": "2027-01-08",
    "supplier_types": ["manufacturer", "authorised_distributor"]
  }
}
```

Response:

```json
{
  "request_id": "uuid",
  "status": "needs_clarification",
  "clarifying_questions": [],
  "normalised_requirements": {},
  "created_at": "ISO-8601"
}
```

## 10.2 Discover candidates

`POST /requests/{request_id}/discover`

Response:

```json
{
  "request_id": "uuid",
  "status": "completed",
  "candidate_count": 18,
  "qualified_count": 7,
  "selection_status": "ready",
  "policy_version": "fair-opportunity-v1"
}
```

## 10.3 Retrieve recommendations

`GET /requests/{request_id}/recommendations`

Response:

```json
{
  "request_id": "uuid",
  "recommendations": [
    {
      "profile_id": "uuid",
      "display_name": "Example Supplier",
      "earned_transactional_reputation": 82.0,
      "membership_contribution": 1.0,
      "recommendation_score": 83.0,
      "evidence_count": 24,
      "confidence_label": "established_history",
      "qualification_reasons": [
        "quantity_capacity_verified",
        "delivery_area_supported",
        "delivery_window_available"
      ],
      "verification_summary": {
        "identity": "verified",
        "business": "verified",
        "product_authority": "partially_verified"
      },
      "unknowns": ["final_stock_confirmation_required"]
    }
  ]
}
```

Do not return private evidence documents, sensitive personal attributes, internal fraud signals, or other candidates' opportunity counts to the requester.

## 10.4 Record an opportunity event

`POST /opportunities/events`

```json
{
  "request_id": "uuid",
  "candidate_profile_id": "uuid",
  "event_type": "presented_to_requester"
}
```

The server determines whether the event counts as a meaningful opportunity under the active policy. Clients must not choose `counts_as_opportunity`.

## 10.5 Create a connection

`POST /connections`

```json
{
  "request_id": "uuid",
  "candidate_profile_id": "uuid",
  "message": "Please confirm availability and provide a quotation."
}
```

Response:

```json
{
  "connection_id": "uuid",
  "status": "pending_consent"
}
```

## 10.6 Create and manage a message request

The AI may suggest a **Send a message request** action when it identifies a strong candidate or when the requester asks how to proceed. The suggestion is optional. It must never send a message merely because the AI recommended a candidate.

The flow is:

1. The AI explains why the candidate appears relevant and offers to prepare a message request.
2. The requester reviews and edits the proposed message, then explicitly presses Send.
3. The recipient receives a message request in an inbox or notification. The request includes the sender's permitted profile details, the originating request context, and the message.
4. The recipient can accept, decline, or respond with a question, subject to the product's anti-spam and privacy rules.
5. Once accepted (or once a reply is sent, if policy treats that as acceptance), a private two-way conversation is opened.
6. Either participant can ask the AI for help in the conversation. If AI assistance is enabled for the thread, the interface clearly indicates that the AI can access the messages in that thread.
7. Participants can ask the AI to clarify requirements, draft a reply, summarise the discussion, extract a quotation, compare proposed terms, or identify unanswered questions.
8. The AI may suggest next steps, but participants remain responsible for sending messages, accepting terms, and making commitments.

Example suggestion:

> I found a supplier that appears to meet your quantity and delivery requirements. Would you like me to prepare a message request asking them to confirm current stock, final pricing, and delivery availability?

Example editable message:

```text
Hello,

I found your profile through AURACLE while looking for a supplier for the following request:

- Product: [product]
- Quantity: [quantity]
- Delivery location: [location]
- Required delivery date: [date]

Could you confirm whether you can meet these requirements and share your best quotation, including delivery costs and any relevant product or business evidence?

Thank you.
```

### Message-request rules

- Sending always requires an explicit user action. AI suggestions and drafts are not sent automatically.
- The recipient controls whether to engage. Declining must not reduce their reputation or Fair Opportunity standing.
- A recipient may ask for more details before accepting.
- The platform must rate-limit requests, detect spam/harassment, support blocking and reporting, and prevent repeated unwanted contact.
- The sender must see the recipient's relevant contact and response preferences before sending.
- Do not reveal a recipient's private phone number, email, or hidden profile data through a message request.
- A message request is not an agreement, purchase order, offer acceptance, or binding commitment.
- Record message-request status transitions and relevant moderation actions in an auditable event history.
- Do not count a message request as a meaningful Fair Opportunity event unless the Fair Opportunity policy explicitly defines it as such. Sending a request, recipient opening it, accepting it, replying, and completing a transaction are distinct events.

### AI inside the conversation

AI conversation assistance is an explicit, visible capability, not covert monitoring.

- All participants must be informed when AI assistance is enabled and what conversation content the AI can access.
- The conversation must have a clear AI-enabled/AI-disabled state. Enabling AI access requires the consent required by the applicable product policy; a participant must be able to see the current state.
- The AI can answer questions using the conversation and permitted request/profile context, draft replies, summarise, extract structured requirements, compare quotations, and flag missing information.
- The AI must distinguish statements made by participants from independently verified facts.
- The AI must not invent stock, prices, credentials, delivery promises, payment status, or agreement terms.
- The AI must not send messages, accept offers, agree to terms, place orders, or trigger payments without the relevant participant's explicit confirmation.
- Participants must be able to continue the conversation without AI assistance where product policy allows.
- Conversation content must not be reused for unrelated matching, reputation scoring, advertising, or model training without a separate valid legal basis and required consent.
- Sensitive conversations and personal matchmaking require stricter domain-specific controls and must not inherit commercial conversation permissions by default.

## 10.6A Send a message request

`POST /message-requests`

```json
{
  "request_id": "uuid",
  "recipient_profile_id": "uuid",
  "message": "Please confirm availability, final pricing, and delivery options."
}
```

The authenticated sender is derived from the session, not trusted from the request body. The server checks visibility, recipient preferences, blocks, rate limits, and request eligibility.

Response:

```json
{
  "message_request_id": "uuid",
  "status": "pending"
}
```

## 10.6B Respond to a message request

`POST /message-requests/{id}/respond`

```json
{
  "action": "accept"
}
```

Allowed actions include `accept`, `decline`, or `reply`. A reply may open the conversation according to policy. The recipient's action must be authenticated and recorded.

## 10.6C Send a conversation message

`POST /conversations/{id}/messages`

```json
{
  "message": "We can supply the requested quantity. I will send the quotation shortly."
}
```

Only active participants may read or send messages. Apply abuse controls, attachment scanning, and auditable moderation events.

## 10.6D Set AI assistance for a conversation

`POST /conversations/{id}/ai-assistance`

```json
{
  "enabled": true,
  "consent_version": "conversation-ai-v1"
}
```

The server must verify the consent requirements for all participants before enabling AI access. A single participant's request must not silently enable AI access to another participant's private messages.

## 10.6E Add a connection after a successful transaction

`POST /transactions/{id}/connection-invitations`

```json
{
  "recipient_profile_id": "uuid"
}
```

The server verifies that the authenticated user is a participant in the referenced transaction and that the transaction meets the configured successful-completion criteria. The recipient must be the other transaction participant. The platform then creates a connection invitation; it does not silently add either party.

`POST /connection-invitations/{id}/respond`

```json
{
  "action": "accept"
}
```

On acceptance, the connection becomes active and the parties receive a persistent direct conversation (or access to the existing thread associated with that transaction, according to the conversation policy). The connection profile should provide a clear **Message** action for instant re-contact. Both parties can mute, block, or remove a connection. Blocking must prevent new messages and invitations.

A successful transaction connection is a relationship-management feature, not a reputation bonus. Creating many connections must not directly increase reputation or Fair Opportunity ranking.

## 10.6F Retrieve annual reputation report

`GET /reputation/annual-reports/{year}`

Returns the authenticated participant's private report for the requested year, including dimension percentages, evidence counts, confidence, trends, and evidence-linked improvement guidance. A participant may explicitly share a limited report summary, but private transaction details remain access-controlled.

## 10.7 Create a deal

`POST /deals`

```json
{
  "connection_id": "uuid",
  "terms": {
    "item": "pillow",
    "quantity": 500,
    "unit_price": 12000,
    "currency": "NGN",
    "delivery_location": "Enugu, Nigeria",
    "delivery_deadline": "2027-01-08",
    "inspection_terms": "Buyer inspection on delivery"
  }
}
```

Both parties must accept the same version of the terms before funding is requested.

## 10.8 Initiate payment / escrow workflow

`POST /transactions`

```json
{
  "deal_id": "uuid",
  "payment_method": "authorised_partner",
  "release_condition": "buyer_acceptance_or_dispute_resolution"
}
```

Response:

```json
{
  "transaction_id": "uuid",
  "status": "awaiting_funding",
  "provider_reference": "opaque-reference",
  "next_action": "complete_payment_with_provider"
}
```

Only provider-confirmed events update funding and release states.

## 10.9 Submit fulfilment evidence

`POST /transactions/{transaction_id}/fulfilment`

```json
{
  "quantity_delivered": 500,
  "delivered_at": "2027-01-07T12:00:00Z",
  "evidence_references": ["opaque-evidence-reference"]
}
```

## 10.10 Accept or dispute

`POST /transactions/{transaction_id}/acceptance`

```json
{
  "accepted_quantity": 500,
  "status": "accepted",
  "evidence_references": []
}
```

Disputes use a separate endpoint:

`POST /transactions/{transaction_id}/disputes`

```json
{
  "reason_code": "quality_mismatch",
  "description": "Delivered items do not match the agreed specification.",
  "evidence_references": []
}
```

## 10.11 Read reputation

`GET /profiles/{profile_id}/reputation?domain=product_sourcing`

Response:

```json
{
  "profile_id": "uuid",
  "domain": "product_sourcing",
  "earned_transactional_reputation": 82.0,
  "membership_contribution": 1.0,
  "recommendation_score": 83.0,
  "evidence_count": 24,
  "confidence_label": "established_history",
  "components": {
    "fulfilment_reliability": 88.0,
    "quality_conformance": 81.0,
    "timeliness": 90.0,
    "quantity_accuracy": 96.0,
    "dispute_resolution": 75.0
  },
  "policy_version": "supplier-reputation-v1",
  "calculated_at": "ISO-8601"
}
```

---

# 11. Security, privacy, and governance

## 11.1 Security requirements

- Strong authentication and optional MFA.
- Tenant and organisation isolation.
- Role-based access control and least privilege.
- Row-level access controls where supported by the database.
- Encryption in transit and at rest.
- Secure evidence storage with signed, short-lived access.
- Webhook signature verification and replay protection.
- Idempotency keys for payment, transaction, and event endpoints.
- Rate limits and abuse detection.
- Immutable audit trail for reputation, selection, verification, and money-related events.
- Backups, restoration tests, monitoring, and incident response.

## 11.2 Privacy requirements

- Purpose-specific consent and discoverability controls.
- Data minimisation.
- Retention schedules.
- User access, correction, export, and deletion workflows where legally applicable.
- Sensitive data excluded from general matching unless strictly necessary and explicitly permitted.
- No use of personal relationship preferences in business matching.
- No public display of private opportunity counts or sensitive risk signals.
- Clear notice when AI is contacting another party.
- No impersonation, unsolicited mass messaging, or fabricated buyer demand.

## 11.3 Reputation governance

- Publish the categories of evidence that affect reputation.
- Show score components, evidence volume, and last-updated date.
- Give participants a way to challenge incorrect transaction records.
- Distinguish allegation from substantiated finding.
- Do not automatically penalise a seller merely because a buyer opened a dispute.
- Apply adjustments through auditable events.
- Version all formulas and preserve historical snapshots.
- Monitor for discriminatory or unintended effects.
- Provide human review for consequential disputes and appeals.

## 11.4 AI boundaries

AI may:
- Parse and clarify requests.
- Suggest search terms and candidate filters.
- Summarise verified evidence.
- Draft RFQs and messages.
- Compare quotations and terms.
- Identify missing information.
- Recommend next steps.

AI may not independently:
- Invent verification.
- Mark payment funded or released.
- Mark delivery accepted.
- alter reputation without deterministic evidence processing.
- Commit a user to a price, contract, reservation, or payment without approval.
- Reveal private data outside its permitted purpose.
- Send outreach without user-authorised scope and appropriate consent.

---

# 12. Subscription and monetisation

## 12.1 Subscription principle

Subscriptions should primarily pay for software capabilities, not trust.

Possible benefits:
- More listings and richer business profiles.
- Advanced sourcing requests.
- Analytics and export.
- Team accounts and roles.
- Procurement workflows.
- API access.
- CRM and supplier management.
- Automation limits and enterprise controls.

## 12.2 Proposed +1 percentage-point membership contribution

The user's proposal is to add one percentage point to the recommendation score for an eligible active subscriber, while allowing a free participant's earned transactional reputation to exceed a subscriber's score.

This must remain visibly separated:

```text
earned score: 75
membership contribution: +1
recommendation score: 76
```

The bonus:
- Is not a transaction or verification.
- Does not guarantee exposure or selection.
- Does not override hard requirements.
- Must be disclosed in candidate explanations.
- Must be measured for fairness impact.
- Must be configurable by domain and policy version.
- Should not automatically apply to personal matching.
- Must be reviewed for advertising, consumer-protection, and marketplace fairness implications.

Potential additional revenue:
- Enterprise subscriptions.
- Transaction workflow fees where lawful and disclosed.
- Verification partner services.
- Procurement and sourcing automation.
- API licensing.

Never sell fake reviews, reputation points, verification status, or guaranteed Fair Opportunity selection.

---

# 13. MVP scope

## 13.1 MVP market

Start with **product and supplier sourcing**.

Example: buyers request a specified product, quantity, budget, delivery location, and deadline. Suppliers register products, capacity, location, and evidence. The system finds and presents qualified suppliers.

## 13.2 MVP features

1. User and organisation accounts.
2. Supplier profiles and product listings.
3. Buyer natural-language request intake.
4. Structured request validation and clarification.
5. Candidate discovery and hard requirement filtering.
6. Verification status and evidence records.
7. Transactional reputation v1 based on completed platform-recorded transactions.
8. Membership status and separate +1 contribution field, initially feature-flagged.
9. Fair Opportunity v1 with cohorting, meaningful opportunity tracking, lowest-opportunity priority, and secure random tie-breaking.
10. Explainable recommendations.
11. AI-suggested, user-approved message requests; recipient accept/decline/reply; private two-way conversations; transparent, consent-based AI assistance inside conversations.
12. Deal terms and transaction records.
13. Payment/escrow partner integration only after legal and provider review.
14. Delivery, acceptance, dispute, and outcome records.
15. Basic fairness and operational dashboards.

## 13.3 Explicitly out of MVP

- Universal launch across every category.
- Personal relationship matching.
- Holding customer funds directly.
- Crypto conversion or custody.
- Fully autonomous negotiation or purchasing.
- Silent AI access to private conversations or AI-enabled messaging without participant notice and required consent.
- Unverified global reputation.
- Public global rankings of people.
- Paid priority placement.
- Automated consequential dispute decisions without human review.

## 13.4 Rollout sequence

**Phase 0 — Research and policy**
- Interview buyers and suppliers.
- Define one product category and geography.
- Validate evidence and dispute rules.
- Obtain legal advice for payment/escrow model.
- Define baseline fairness metrics.

**Phase 1 — Discovery**
- Profiles, listings, requests, candidate search, eligibility, and manual introductions.

**Phase 2 — Fair Opportunity**
- Cohorts, opportunity ledger, rotation, random tie-breaking, audit logs, and fairness dashboard.

**Phase 3 — Transactional reputation**
- Record platform transactions, delivery, acceptance, disputes, and evidence-based reputation.

**Phase 4 — Deal execution**
- Integrate an authorised payment/escrow partner, then add reconciliation and release workflows.

**Phase 5 — Professional services**
- Add service scopes, milestones, work acceptance, and category-specific reputation.

**Phase 6 — Business exchange**
- Add company-to-company sourcing, recurring procurement, supplier networks, and APIs.

**Phase 7 — Personal connections**
- Only after separate privacy, consent, safety, and compatibility policies are designed and tested.

---

# 14. Success metrics and experiments

## Matching quality
- Percentage of requests with at least one qualified candidate.
- Requester satisfaction after a completed connection.
- Time to first qualified match.
- Quote response rate.
- Match-to-agreement conversion.
- Fulfilment success and dispute rate.

## Fair Opportunity
- Opportunity distribution within comparable cohorts.
- Share of qualified participants receiving at least one opportunity.
- Median time between meaningful opportunities.
- Concentration of exposure among top participants.
- New participant opportunity rate.
- Free versus paid exposure and selection rates.
- Whether opportunity balancing harms fulfilment outcomes.

## Reputation quality
- Correlation between reputation components and later verified outcomes.
- Score stability as evidence volume grows.
- Appeal and correction rate.
- Fraud and manipulation detection rate.
- False-positive and false-negative rates in verification.

## Trust and transactions
- Funding reconciliation success.
- Delivery evidence completion.
- Acceptance time.
- Dispute rate and resolution time.
- Refund and chargeback rate.
- Repeat transaction rate.

Do not optimise solely for engagement, number of connections, or transaction volume. These can increase while trust and fulfilment quality deteriorate.

---

# 15. Key unresolved decisions

These should be settled through research and experiments rather than silently hardcoded:

1. **Initial product category and geography:** which specific supplier market is the first pilot?
2. **Opportunity definition:** does a meaningful opportunity mean being shown to the buyer, receiving an RFQ, or being invited to quote?
3. **Reputation band:** fixed threshold, score-distance band, or configurable tier?
4. **Random selection size:** how many candidates should be shown per request?
5. **Opportunity window:** lifetime counts, rolling 30/90-day counts, or category-specific windows?
6. **Declined opportunities:** how should non-response, decline, and buyer-unopened recommendations affect rotation?
7. **Membership modifier:** should the +1 point affect the score used to form the reputation band, or only be shown as a separate recommendation modifier? Test the effect on free-member fairness.
8. **Reputation formula:** which weights are valid for the first category, and what evidence is reliable enough?
9. **Escrow partner and jurisdiction:** which authorised provider and legal structure will support the pilot?
10. **Dispute policy:** what inspection, acceptance, refund, and appeal process applies?
11. **External evidence:** what independent records can be accepted when a transaction happened outside the platform?
12. **Domain separation:** which future domains need independent policy, privacy, and reputation models?
13. **Annual reporting period:** calendar year or participant-specific anniversary year?
14. **Post-deal connection consent:** mutual confirmation on completion or invitation-and-acceptance?
15. **Repeat conversation model:** reuse the original transaction thread or create a separate persistent connection thread?

---

# 16. Acceptance criteria for the first technical release

The first release is not ready unless:

- A buyer can create a structured request with quantity, price, location, and deadline.
- A supplier can declare capability, capacity, and availability.
- Hard requirements are enforced before Fair Opportunity runs.
- Reputation is calculated from recorded evidence, not review averages.
- Participants can retrieve an annual reputation report with separate percentages for each applicable dimension, evidence counts, confidence, trends, and evidence-based improvement guidance.
- Annual reports keep earned reputation separate from any membership contribution and are private by default.
- After a qualifying successful transaction, either party can invite the other to become a saved connection.
- Accepted post-transaction connections have a persistent direct-message option for repeat business.
- Connection creation does not itself increase reputation or opportunity priority.
- Earned reputation and membership contribution are stored separately.
- A free participant can outscore a subscriber through earned performance.
- The +1 contribution is disclosed and feature-flagged.
- Fair Opportunity prioritises the lowest opportunity count within a comparable qualified cohort.
- Ties are resolved using secure random selection.
- Opportunity events are distinct from sales and completed transactions.
- Selection decisions are auditable and reproducible to the extent permitted by the randomisation design.
- No participant can manipulate their own opportunity count through client requests.
- Buyers can see why a candidate qualifies and what remains unverified.
- AI cannot claim payment, delivery, or acceptance without verified evidence.
- Payment and escrow flows remain disabled until the provider and legal model are approved.
- Access to profile and transaction data is permission-controlled.
- Reputation corrections and disputes leave an audit trail.

---

# 17. Product statement

**The Universal Matching Platform helps people and organisations find the right people, products, services, and opportunities for what they need. It combines AI-powered discovery, evidence-based transactional reputation, Fair Opportunity, and trusted transaction workflows.**

**Fair Opportunity principle:** Qualification determines who may compete. Transactional evidence establishes demonstrated performance. Opportunity history helps distribute consideration. Random selection gives similarly situated qualified participants a fair chance. No subscription guarantees selection or replaces evidence.

**Trust principle:** Reputation is earned through demonstrated outcomes. Membership benefits are disclosed separately. Transactions and escrow are handled through appropriately authorised arrangements. Users retain control over their data and connections.

---

# 6.7 Conversation intelligence and communication reputation

AURACLE may use eligible business conversations as an additional source of evidence for reputation. Conversations are not merely a messaging feature: when participants have been clearly informed and the required consent has been obtained, relevant interaction patterns can help establish how reliably a person communicates and follows through.

This is a separate evidence stream from transaction outcomes. A conversation can support communication-reputation dimensions, but it must not by itself prove that goods were delivered, a service was completed, funds were paid, or a contractual obligation was fulfilled.

## Eligible communication dimensions

Potential dimensions include:

- **Responsiveness:** whether a participant responds within a reasonable, context-sensitive period. Do not equate a short delay, time-zone difference, or disclosed unavailability with poor conduct.
- **Clarity:** whether answers address the questions asked and whether important terms, limitations, and requirements are communicated understandably.
- **Transparency and consistency:** whether statements remain materially consistent with later verified facts, and whether changes are disclosed promptly. AI must not label a statement dishonest merely because it later changes.
- **Professional conduct:** whether communication remains respectful and relevant, including during disagreement.
- **Follow-through:** whether explicit commitments made in the conversation are later fulfilled or appropriately renegotiated. A promise alone is not proof of completion.
- **Issue communication and resolution:** whether a participant raises problems promptly, provides useful information, and cooperates with a fair resolution.

These dimensions are domain-specific. Commercial communication evidence must not silently flow into personal matchmaking or unrelated domains.

## Consent, notice, and data boundaries

- Before conversation content is used for reputation analysis, all relevant participants must receive clear notice describing the purpose, dimensions assessed, retention period, and available controls.
- Obtain affirmative, conversation-specific consent where required by applicable law and product policy. AI assistance consent and reputation-analysis consent are separate controls.
- Do not silently inspect private conversations, analyse conversations from unrelated services, or use conversation content for model training by default.
- If consent is absent or withdrawn, stop future analysis and apply the published retention/deletion policy to eligible derived data. Preserve only records that must lawfully be retained for security, dispute, or audit purposes.
- Do not make private message bodies public. Profiles may show dimension scores and evidence counts, not message transcripts.
- Give participants access to the evidence summary and the ability to challenge an interpretation.
- Use data minimisation: extract only the minimum relevant evidence, redact unrelated personal or sensitive information, and avoid retaining full message content where a defensible structured evidence record is sufficient.
- Apply encryption, participant-scoped access controls, retention limits, and audited staff access.

## Evidence assessment and safeguards

AI may identify candidate evidence and explain why an interaction may be relevant. It must not directly change a reputation score or make a final adverse determination.

A defensible pipeline should:

1. Confirm the conversation's domain, participants, notice, and valid consent state.
2. Select only messages relevant to a defined communication dimension.
3. Consider the surrounding context, including the complete relevant exchange rather than isolated phrases.
4. Distinguish facts, commitments, opinions, sarcasm, uncertainty, and automated/system messages.
5. Cross-check alleged follow-through against transaction events or mutually acknowledged outcomes where possible.
6. Produce a structured evidence proposal with source references, confidence, and an explanation.
7. Apply deterministic policy thresholds and, for consequential negative findings, human review or an appropriate appeal process.
8. Append a reputation evidence event only after the required verification and review conditions are satisfied.

Do not penalise someone merely because:
- A negotiation did not result in a sale.
- A recipient declined an offer or chose another supplier.
- A participant did not respond outside the agreed or reasonable response window.
- A buyer or seller made an unsupported accusation.
- A participant disagreed, negotiated firmly, or exercised a legitimate right to cancel.
- The AI inferred negative sentiment from wording without evidence of relevant conduct.

Do not reward message volume, constant availability, excessive friendliness, or agreement with the other party. Avoid demographic, language-accent, disability, cultural, or personality proxies. Assess observable business conduct, not personality.

## Reputation separation and weighting

Maintain separate evidence families, for example:
- `transaction_performance`: verified fulfilment, quality, quantity, timeliness, and substantiated transaction resolution.
- `communication_reliability`: consented, contextually verified communication evidence.
- `identity_and_capability_verification`: independently verified identity, business status, licences, and capabilities.

The system may show a combined domain-specific summary only under a published, validated policy. Keep component scores, evidence counts, confidence, source type, and policy version visible. Conversation evidence must not overwhelm verified transaction outcomes, and the weighting must be tested for bias and predictive validity before production.

A conversation-derived evidence item should record at least: participant, conversation, domain, dimension, source message references, consent-policy version, evidence summary, model/policy version, confidence, review status, appeal status, timestamps, and any superseding correction. Store opaque references rather than copying entire private messages into the reputation ledger.

## Conversation reputation data model additions

### `conversation_reputation_consents`
- `id`
- `conversation_id`
- `participant_profile_id`
- `purpose` (`ai_assistance`, `reputation_analysis`)
- `consent_status`
- `notice_version`
- `consented_at`
- `revoked_at`

### `conversation_evidence_proposals`
- `id`
- `conversation_id`
- `subject_profile_id`
- `dimension_key`
- `source_message_references` JSONB
- `evidence_summary_redacted`
- `confidence`
- `model_version`
- `policy_version`
- `review_status` (`proposed`, `accepted`, `rejected`, `appealed`, `superseded`)
- `created_at`
- `reviewed_at`

### `communication_reputation_events`
- `id`
- `profile_id`
- `conversation_id`
- `evidence_proposal_id`
- `domain`
- `dimension_key`
- `event_type`
- `evidence_reference`
- `confidence`
- `verification_status`
- `policy_version`
- `occurred_at`
- `recorded_at`

These events are append-only. Corrections, appeals, and reversals create linked superseding events rather than destructive edits. Reputation recalculation must be reproducible from accepted evidence and the applicable policy version.

## API concepts

`GET /conversations/{id}/reputation-consent`

Returns the authenticated participant's current consent state and the applicable notice version.

`POST /conversations/{id}/reputation-consent`

```json
{
  "purpose": "reputation_analysis",
  "consent": true,
  "notice_version": "conversation-reputation-v1"
}
```

Consent must be recorded separately for each participant. One participant cannot consent on behalf of another.

`GET /profiles/{profile_id}/communication-reputation?domain=product_sourcing`

Returns allowed aggregate communication dimensions, evidence counts, confidence, policy version, and appeal/correction status. It must not return private message bodies or expose another participant's private data.

`POST /conversation-evidence/{id}/appeals`

Allows an affected participant to challenge an evidence interpretation, with a reason and optional supporting evidence. The appeal must be reviewed under a documented process and leave an audit trail.

## Annual report integration

The annual Reputation Year in Review may include communication dimensions such as responsiveness, clarity, transparency, and follow-through, but only where there is sufficient consented and verified evidence. Each dimension must display its evidence count, confidence, period, and whether it is transaction-derived or conversation-derived. Insufficient evidence must be labelled as such, not converted into a low score.

## Acceptance criteria for conversation-derived reputation

- AI assistance consent and reputation-analysis consent are distinct.
- Conversation reputation analysis is off until the required participant notice and consent conditions are satisfied.
- Participants can view and revoke their consent according to policy.
- Private message bodies are never made public as reputation evidence.
- AI produces evidence proposals; deterministic policy and required human review govern score updates.
- No score changes solely because a deal failed, an offer was declined, or an unsupported accusation was made.
- Follow-through claims are cross-checked against later evidence where possible.
- Every accepted evidence item has source references, confidence, policy version, and an appeal path.
- Corrections and appeals are append-only and auditable.
- Communication reputation remains separate from verified fulfilment and quality scores.
- Annual reports distinguish conversation-derived evidence from transaction-derived evidence.





---

# AURACLE Technical Specification History

This repository preserves the evolution of AURACLE — Fair Opportunity Infrastructure.

| Version | Document | Description |
|---|---|---|
| v0.1 | [Original Universal Matching Platform Specification](docs/archive/universal-matching-platform-technical-spec-v0.1.md) | Initial universal matching platform concept. |
| v0.2 | [AURACLE Technical Specification](docs/archive/AURACLE-technical-specification-v0.2.md) | Evolution into AURACLE. |
| v0.3 | [AURACLE Technical Specification](docs/archive/AURACLE-technical-specification-v0.3.md) | Expanded reputation, AI-assisted messaging and customer connections. |
| v0.4 | Current README | Current authoritative specification. |


---

# 17. Governed product catalogue and seller-declared supply intelligence

## 17.1 AURACLE owns the product taxonomy

AURACLE maintains and governs the canonical product taxonomy used for discovery and matching. Sellers do not create arbitrary platform-wide product categories. They describe what they sell, manufacture, stock, source, or can deliver; AURACLE maps those declarations to the existing taxonomy and structured product attributes.

The taxonomy is platform-managed and versioned. It defines categories, product types, recognised synonyms, variants, attributes, units of measure, and where relevant restricted or unsupported product rules. It must support broad expansion across product domains without making the first pilot a permanent category restriction.

AI may recommend a new category, product type, synonym, attribute, or unit when the current taxonomy cannot accurately represent a seller's declaration. It must first check for an existing equivalent. A genuinely new taxonomy entry requires authorised platform review and approval before it becomes a canonical, searchable category. Sellers may suggest corrections but cannot publish taxonomy changes directly.

## 17.2 Seller declarations are conversational and structured

A seller can describe their business and supply in ordinary language or use structured editing. AURACLE extracts a proposed structured record containing, where applicable:

- Products sold, manufactured, stocked, sourced, or distributed.
- Product variants, specifications, brands, grades, and attributes.
- Stock quantity and unit of measure.
- Additional sourcing or production capacity, kept separate from current stock.
- Price, price basis, currency, minimum order quantity, and quote conditions.
- Business and fulfilment locations.
- Delivery areas, capacity, lead times, and limitations.
- Availability status and the time the information was last confirmed.
- Supporting evidence and verification state for individual claims.

The seller reviews and confirms extracted information before it is saved as an active declaration. Corrections and updates preserve the history needed for audit and matching traceability.

## 17.3 Separate catalogue, inventory, capability, and availability

These are distinct records and must not be collapsed:

- **Canonical catalogue:** what AURACLE recognises and how products are classified.
- **Seller offer/declaration:** what a seller says they sell or can supply, including product-specific terms.
- **Inventory:** quantities the seller currently declares to have physically available.
- **Sourcing/production capability:** additional quantities the seller says they can obtain or produce, not current stock.
- **Fulfilment capability:** locations, delivery coverage, capacity, lead times, and operating constraints.
- **Availability confirmation:** a time-stamped statement of whether the offer and quantities remain available.

Matching must not add current stock to sourcing capacity and present the total as stock on hand. Stale, missing, conflicting, or unconfirmed data must be labelled and handled according to deterministic freshness policy. A listing or declaration is not proof of stock, final price, or a delivery commitment.

## 17.4 AI-generated digital presence

AURACLE can use information a participant has supplied and confirmed to propose a suitable digital presence. Depending on the participant's needs, this may be a business storefront, product catalogue, professional profile, portfolio, service page, producer profile, or another appropriate presentation.

The AI may suggest the structure, sections, copy, and layout, and may reuse only information and media the participant is permitted to use for that purpose. It must distinguish owner-provided claims, independently verified facts, and AI-generated descriptions. It must not invent credentials, clients, projects, testimonials, stock, outcomes, or verification.

A generated presence is private and unpublished by default. Publication requires explicit, informed owner approval of the actual content and the visibility settings. The owner controls which sections and fields are public, can edit or unpublish the presence, and can request deletion subject to legitimate record-retention obligations. A participant may use AURACLE for private matching without publishing a public presence.

Public pages may use an AURACLE-hosted subdomain, with custom-domain support considered separately. Domain availability, ownership, security, abuse handling, and takedown processes must be resolved before launch. No specific domain is assumed to be registered.

## 17.5 Matching and public visibility are separate

AURACLE may use seller-declared and appropriately permissioned information for private matching even when the participant has no public storefront or portfolio. Public publication is not a condition of being considered for a suitable request. The matching system must apply purpose limitation, access control, and consent rules independently of public-page visibility.

A public page is a presentation layer, not the source of truth for stock, capability, verification, opportunity history, reputation, or transaction state. Those remain governed by authoritative platform records and policies.
