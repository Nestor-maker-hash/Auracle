# AURACLE — Feature Catalogue

**Document type:** Product feature definitions  
**Product specification:** [README.md — AURACLE Technical Product Specification v0.6](README.md)  
**Build roadmap:** [BUILD-PLAN.md](BUILD-PLAN.md)  
**Status:** Product definition — features describe intended behaviour, not implementation tasks  
**Last updated:** 25 December 2026

---

## 1. Purpose of this document

This document explains the features that make up AURACLE: what each feature is, why it exists, who uses it, how it behaves, what it produces, and the important rules that govern it.

It is deliberately not a technical implementation checklist. It does not prescribe database migrations, API implementation order, UI component tasks, or coding instructions. Those will be documented later in **BUILD-STEPS.md**, after the feature catalogue has been reviewed and agreed.

The README remains the main product and architecture specification. This catalogue turns its capabilities into understandable product units. If a feature definition conflicts with the README, the conflict must be resolved explicitly and both documents updated.

## 2. Product overview

AURACLE helps people and organisations find the right people, products, services, suppliers, and opportunities for a clearly described need.

A user should be able to explain the outcome they want in ordinary language. AURACLE's AI helps understand that request, identifies the requirements that matter, finds candidates, checks who is actually eligible, and presents suitable options. Its Fair Opportunity system helps distribute consideration among comparable qualified candidates instead of repeatedly favouring only the most visible or established participants.

When the requester chooses to proceed, AURACLE supports permission-based introductions, message requests, private conversations, AI-assisted discussion, quotations, negotiation, agreements, and transaction records. Evidence from completed transactions can contribute to category-specific reputation. Participants can understand their own performance through private reputation reports and can build lasting customer or supplier connections after successful work.

AURACLE is an AI-first conversational platform, not a conventional marketplace with a chatbot attached. The primary application experience is a persistent assistant conversation, similar in interaction style to ChatGPT: users describe goals in natural language, and AURACLE responds with explanations, structured questions, candidate cards, comparisons, progress updates, and actionable controls inside the conversation. Supporting workspaces exist for deeper management, but they do not replace the conversational home. AURACLE is not simply a directory, a listing marketplace, a star-rating website, or an autonomous purchasing agent. It combines need understanding, candidate discovery, evidence, fair consideration, communication, and trusted transaction workflows.

## 3. People and organisations using AURACLE

### 3.1 Requester / buyer

A person or organisation that describes a need, reviews candidates, requests information or quotations, communicates, and decides whether to enter an agreement.

### 3.2 Provider / seller

A person or organisation that declares what it can supply, its capacity and availability, provides relevant evidence, responds to requests, and fulfils accepted agreements.

### 3.3 Organisation administrator

A person authorised to manage an organisation's profile, listings, team members, roles, and business activity on AURACLE.

### 3.4 Organisation member

A staff member who can perform permitted activities for an organisation, such as managing listings, responding to requests, or handling transactions.

### 3.5 Platform operations and trust team

Authorised platform personnel who support verification, safety, fraud review, moderation, disputes, appeals, and operational exceptions. Their access is restricted and audited.

### 3.6 Verification and payment partners

External providers that may supply identity, business, credential, payment, safeguarding, or escrow-like services under approved arrangements.

### 3.7 AURACLE AI assistant

The AI capability that helps users express needs, understand results, compare information, draft communications, and navigate workflows. It is an assistant, not an authority that can invent facts, approve users, commit participants, move money, or declare a transaction successful.

---


## Foundational experience — AI-first conversational application

## F-000 — Conversational AI-first application interface

**What it is:** The primary user experience and interaction model for the entire AURACLE application. AURACLE opens as an AI assistant conversation, not as a traditional marketplace dashboard.

**What it does:** Gives users one natural-language place to describe needs, ask questions, continue previous work, inspect recommendations, and initiate permitted actions. The assistant coordinates AURACLE's specialised services and presents their results in a conversational, understandable form.

**Who uses it:** All users. The assistant adapts its available capabilities and context to the user's identity, permissions, active domain, and current workflow.

**Expected behaviour:**
- The default authenticated home is a persistent conversation interface with a clear message composer.
- Users can express requests in ordinary language without first navigating categories, filters, or marketplace forms.
- The assistant can ask contextual follow-up questions, preserve conversation context, and allow users to correct earlier details.
- Responses can contain rich interactive content such as candidate cards, side-by-side comparisons, quotations, evidence summaries, progress indicators, confirmation prompts, and transaction status.
- Users can open, search, rename, archive, and resume prior conversations or work threads, subject to retention and privacy policy.
- The assistant can invoke specialised AURACLE capabilities such as profile management, supplier discovery, eligibility checks, Fair Opportunity, messaging, reputation, and transaction workflows.
- Supporting areas such as profile, catalogue, connections, reputation, organisation settings, and transaction history remain available as dedicated workspaces. They complement the conversation rather than becoming the primary navigation burden.
- The interface clearly distinguishes assistant-generated explanations, user-provided statements, verified system facts, external-source information, and unknown information.
- Consequential actions use explicit confirmation controls within the conversation or the relevant supporting workspace.
- The assistant explains when it cannot complete an action and offers the next safe step.

**Important boundaries:**
- The conversational interface is not itself the source of truth. Authoritative services and records control permissions, eligibility, opportunity accounting, verification, agreements, payments, fulfilment, and reputation.
- The assistant cannot fabricate results, silently change confirmed requirements, send outreach, accept terms, or initiate financial actions without the required approval.
- AURACLE's assistant conversation with a user is distinct from a private buyer–supplier conversation. The latter has its own participants, access controls, and consent rules.
- A chatbot must not be used as a superficial wrapper around a conventional marketplace. Core workflows must be designed to be discoverable and usable through conversation, with dedicated workspaces where structured management is genuinely better.

# 4. Account, identity, and organisation features

## F-001 — User accounts and authentication

**What it is:** The account system through which individuals access AURACLE.

**What it does:** Allows a person to register, sign in, maintain an authenticated session, recover access, and manage account security.

**Who uses it:** All individual users, including buyers, suppliers, organisation members, and platform personnel.

**Expected behaviour:**
- Each account has a distinct identity and status.
- Users can securely sign in and recover access.
- Sensitive account actions require appropriate authentication.
- Optional or required multi-factor authentication can be applied according to risk and policy.
- Suspended, deactivated, or restricted accounts cannot continue actions that their status prohibits.

**Important boundaries:** Authentication proves control of an account; it does not by itself prove a person's legal identity, business ownership, credentials, or supplier capability.

## F-002 — Individual and business profiles

**What it is:** A profile describing an individual or an organisation participating in AURACLE.

**What it does:** Gives other users the permitted information they need to understand who a candidate is, what it offers, and whether it may be relevant to a request.

**Who uses it:** Buyers, suppliers, service providers, organisations, and platform reviewers.

**Expected behaviour:**
- A profile can represent an individual or an organisation.
- Profiles can include a display name, description, location or service area, contact preferences, categories, and relevant capabilities.
- Profile fields can be self-declared, verified, or unknown; these states must not be confused.
- The owner can update permitted information and manage visibility.
- A profile may participate in more than one domain only where the owner has enabled the relevant use and the data is appropriate for that domain.

**Important boundaries:** A business profile is not automatically visible in personal matching. Personal information and preferences must not leak into commercial discovery.

## F-003 — Organisation workspaces and team access

**What it is:** A shared workspace through which a business or other organisation manages its AURACLE activity.

**What it does:** Allows authorised team members to maintain the organisation's profile, products, requests, conversations, and transactions without sharing one login.

**Who uses it:** Organisation owners, administrators, procurement staff, sales staff, and other authorised members.

**Expected behaviour:**
- An organisation can invite or add members.
- Each member receives a defined role and permissions.
- Administrators can manage membership within their authority.
- Actions taken on behalf of an organisation identify the acting user.
- Access can be revoked when a member leaves or changes responsibilities.

**Important boundaries:** Organisation membership does not grant unrestricted access to every conversation, financial record, or sensitive document. Permissions are scoped and audited.

## F-004 — Domain-specific discoverability and privacy settings

**What it is:** Controls that determine where a profile can be discovered and which categories of information may be used.

**What it does:** Lets participants choose whether and how their profile participates in specific AURACLE domains.

**Who uses it:** Individuals and organisations.

**Expected behaviour:**
- Users can control discoverability by domain.
- A profile may be visible for product sourcing but not for another domain.
- Data use is limited to the declared purpose of the request.
- Users can change visibility and preferences, subject to records that must lawfully be retained.
- Sensitive profile information is not exposed merely because a profile is discoverable.

**Important boundaries:** Commercial, employment, mentorship, and personal connection domains require separate data-use policies. Consent in one domain does not imply consent in another.

---

# 5. Supplier, product, capability, and evidence features

## F-005 — Supplier onboarding

**What it is:** The guided process through which a person or organisation becomes discoverable as a supplier.

**What it does:** Collects the information needed to understand what the supplier can provide, where it operates, how much it can supply, and how it can be contacted.

**Who uses it:** Manufacturers, distributors, wholesalers, service providers in later domains, and platform reviewers.

**Expected behaviour:**
- Suppliers describe their business and supply categories.
- They declare operating locations, service areas, capacity, availability, and relevant lead times.
- They can provide supporting business or capability information.
- The system distinguishes unverified declarations from verified claims.
- Suppliers can update, pause, or withdraw their participation.

**Important boundaries:** Completing onboarding does not mean every claim is verified or that the supplier is qualified for every request.

## F-006 — Product catalogue and listings

**What it is:** A structured catalogue of products a supplier offers.

**What it does:** Describes the product and its commercial supply conditions so AURACLE can find relevant suppliers for buyer requests.

**Who uses it:** Suppliers, buyers, and platform operations.

**Expected behaviour:**
- A listing can include product name, category, specifications, attributes, images or documents, unit, price or price range, currency, minimum order quantity, available quantity, and status.
- Suppliers can state whether they are a manufacturer, authorised distributor, wholesaler, or another supplier type.
- Listings can be drafted, published, paused, updated, or retired.
- Availability and quantity can be updated as circumstances change.
- Buyers see the date or freshness of relevant supply information where appropriate.

**Important boundaries:** A listing is a supplier declaration unless independently verified. A listing does not guarantee current stock, final pricing, or delivery.

## F-007 — Capability, capacity, and availability

**What it is:** A structured description of what a candidate can actually deliver and under what conditions.

**What it does:** Helps AURACLE distinguish a supplier who can meet a request from one who merely lists a similar product.

**Who uses it:** Suppliers, requesters, and matching services.

**Expected behaviour:**
- Candidates can state capacity, quantity bands, service areas, operating hours or availability windows, lead times, and relevant limitations.
- Capability can be scoped to a product, service, location, or period.
- The system can identify stale or conflicting availability information.
- Candidates can confirm capability for a particular request before a commitment is made.

**Important boundaries:** A capacity declaration is not proof of stock or a delivery promise. Final confirmation belongs in the request and agreement workflow.

## F-008 — Evidence submission and verification status

**What it is:** A way for participants to provide documents or other evidence supporting claims about identity, business status, credentials, product authority, or capability.

**What it does:** Gives requesters a clearer understanding of which claims have supporting evidence and which remain unverified.

**Who uses it:** Participants, verification partners, and authorised platform reviewers.

**Expected behaviour:**
- Evidence is associated with a specific profile, claim, or capability.
- Each item has a source, type, submission time, status, and where applicable an expiry or freshness date.
- Statuses distinguish submitted, pending, verified, partially verified, rejected, expired, or unable to verify.
- A reviewer or integrated partner records the verification result.
- Participants can replace expired or incorrect evidence and challenge errors.

**Important boundaries:** Verification must not be fabricated by AI. Sensitive documents are private and are never displayed as public profile content by default.

## F-009 — Verification and trust indicators

**What it is:** A clear presentation of the verification state of important profile and listing claims.

**What it does:** Helps users assess the strength and limitations of the available evidence before contacting or selecting a candidate.

**Who uses it:** Buyers, suppliers, and platform operations.

**Expected behaviour:**
- Identity, business registration, credentials, product authority, and capability may have separate verification indicators.
- A profile can be partially verified; one verified claim must not make every other claim appear verified.
- Users can see what a verification indicator means and, where appropriate, when it was last checked.
- Expired or withdrawn verification is no longer represented as current.

**Important boundaries:** Verification is not a guarantee of future performance, honesty, stock availability, or transaction success.

---

# 6. Request understanding and matching features

## F-010 — Natural-language need submission

**What it is:** The primary way a requester tells AURACLE what they need using ordinary language.

**What it does:** Lets users describe the desired outcome without first knowing the exact marketplace category or technical filters.

**Who uses it:** Buyers and future requesters in other domains.

**Expected behaviour:**
- A user can describe an item or outcome, quantity, budget, location, deadline, quality expectations, and other constraints in their own words.
- The original wording is preserved as request context.
- A request can be saved as a draft, clarified, submitted, paused, or closed.
- The system identifies missing information that materially affects candidate eligibility.

**Example:** "I need 500 pillows from a manufacturer or authorised distributor, delivered to Enugu within two weeks, within my budget."

**Important boundaries:** The system must not invent a budget, deadline, quantity, specification, or commitment that the requester did not provide.

## F-011 — AI intent understanding and structured request creation

**What it is:** The AI capability that interprets a natural-language request and proposes structured requirements.

**What it does:** Converts a user's description into fields that discovery and eligibility services can evaluate consistently.

**Who uses it:** Requesters and the matching system.

**Expected behaviour:**
- AI identifies the domain, item or service, quantity, unit, budget, currency, location, deadline, supplier type, preferences, exclusions, and evidence requirements where present.
- It distinguishes explicit requirements from inferred possibilities.
- It asks clarifying questions when essential details are missing or ambiguous.
- The requester can review and correct the structured version before discovery.
- The confirmed request is the basis for matching.

**Important boundaries:** AI interpretation is a proposal until confirmed. It must not silently convert a guess into a hard requirement or commercial commitment.

## F-012 — Request clarification assistant

**What it is:** A guided question-and-answer interaction that resolves missing or ambiguous request details.

**What it does:** Improves matching quality by asking only for information that materially changes eligibility, price, or fulfilment.

**Who uses it:** Requesters.

**Expected behaviour:**
- The assistant identifies which fields are missing, conflicting, or unclear.
- Questions are contextual and understandable.
- The requester can answer, revise an earlier answer, or explicitly leave an optional preference unspecified.
- The assistant explains when an unanswered field prevents reliable matching.
- The request can proceed with partial information only when the remaining fields are not essential.

**Important boundaries:** Clarification must not pressure a requester to disclose unnecessary sensitive information.

## F-013 — Candidate discovery and search

**What it is:** The capability that finds profiles, products, suppliers, and other candidates relevant to a confirmed request.

**What it does:** Retrieves potential matches from AURACLE's available catalogue and permitted external or partner sources, where such integrations are approved.

**Who uses it:** Requesters and matching services.

**Expected behaviour:**
- Discovery uses relevant category, product attributes, capabilities, location, capacity, availability, and request constraints.
- Search can use structured fields and semantic similarity.
- Candidate retrieval is separate from final eligibility.
- The system can report when no suitable candidate is found and identify which constraints limited the search.
- Results are scoped to permitted and discoverable profiles.

**Important boundaries:** Appearing in search results does not mean a candidate has passed all requirements or has been selected by Fair Opportunity.

## F-014 — Hard requirement eligibility checks

**What it is:** The deterministic evaluation that decides whether a candidate satisfies the request's mandatory conditions.

**What it does:** Prevents attractive but unsuitable candidates from entering the qualified pool.

**Who uses it:** Requesters indirectly; platform policy and matching services directly.

**Expected behaviour:**
- Checks can include capability, product specification, quantity/capacity, service area, deadline, required certification, verification threshold, explicit exclusions, account status, and consent.
- Each requirement produces a pass, fail, or unknown result with a reason.
- A candidate that fails a hard requirement is excluded from selection.
- Unknown critical information is not silently treated as a pass.
- Soft preferences are handled separately and cannot override hard failures.

**Important boundaries:** Random selection and reputation cannot rescue a candidate who fails a hard requirement.

## F-015 — Candidate fit and preference evaluation

**What it is:** The evaluation of preferences after hard eligibility has been established.

**What it does:** Helps distinguish candidates who all qualify but differ in useful ways, such as price, delivery speed, preferred materials, or documentation completeness.

**Who uses it:** Requesters and matching services.

**Expected behaviour:**
- The system evaluates only preferences relevant to the request.
- It explains meaningful trade-offs rather than hiding them in an opaque score.
- Preference weights can be configured by domain and policy.
- The requester can change preferences and see how that changes the candidate set.

**Important boundaries:** Preference ranking must not be confused with qualification or Fair Opportunity eligibility.

## F-016 — Explainable recommendations and candidate comparison

**What it is:** The presentation of qualified candidates with clear explanations and comparable information.

**What it does:** Helps the requester understand why each candidate is relevant, what evidence supports the claims, and what still needs confirmation.

**Who uses it:** Requesters.

**Expected behaviour:**
- Candidate cards or comparison views show relevant capability, price information where available, location, availability, verification state, reputation dimensions, evidence volume, and unknowns.
- The system explains why a candidate passed the request's requirements.
- Verified facts are distinguished from self-declared claims and AI-generated summaries.
- Buyers can compare quotations and key constraints side by side.
- The requester remains responsible for choosing whom to contact or engage.

**Important boundaries:** A recommendation is not a guarantee, endorsement, or promise of a successful transaction.

---

# 7. Fair Opportunity features

## F-017 — Comparable candidate cohorts

**What it is:** The grouping of candidates who are sufficiently similar for opportunity distribution to be meaningful.

**What it does:** Ensures that opportunity balancing compares like with like rather than unrelated providers.

**Who uses it:** Fair Opportunity policy and matching services.

**Expected behaviour:**
- Cohorts may consider domain, category, product specification, geography, capacity, request type, availability, and verification or eligibility tier.
- Cohort rules are versioned and explainable.
- A candidate is compared only with candidates who could reasonably satisfy similar requests.
- The cohort is recalculated when request requirements or candidate availability change.

**Important boundaries:** A pillow supplier and a software developer must not share an opportunity counter merely because both have AURACLE accounts.

## F-018 — Opportunity history and event ledger

**What it is:** The record of meaningful chances a candidate has received to be considered for relevant requests.

**What it does:** Supplies the history Fair Opportunity uses to identify participants who have received fewer comparable opportunities.

**Who uses it:** Fair Opportunity services, authorised operations, and fairness analytics.

**Expected behaviour:**
- Distinguishes eligibility, presentation, invitation, profile opening, response, shortlist, negotiation, agreement, and completed transaction.
- The policy explicitly defines which event counts as a distributable opportunity.
- Opportunity records are tied to a request, candidate, cohort, event type, time, and policy version.
- Corrections are audited.
- Users cannot directly edit their opportunity counts.

**Important boundaries:** An internal algorithmic impression is not automatically a meaningful opportunity. An opportunity is not a sale or guaranteed outcome.

## F-019 — Fair Opportunity selection

**What it is:** The selection policy that distributes consideration among qualified candidates in a comparable cohort.

**What it does:** Reduces repeated concentration of exposure among a small group of already-visible providers.

**Who uses it:** Requesters benefit from broader qualified choice; providers receive a fairer chance to be considered.

**Expected behaviour:**
1. Hard requirements and safety checks are applied first.
2. The eligible reputation band or tier is determined by the approved policy.
3. Comparable cohorts are established.
4. Candidates with the lowest meaningful opportunity count in the applicable window receive priority.
5. Secure random selection resolves ties among equally situated candidates.
6. A configured number of candidates is presented.
7. The selection and policy inputs are recorded for audit.

**Important boundaries:** Fair Opportunity distributes consideration, not contracts, income, sales, or guaranteed selection. A small score difference must not automatically dominate once candidates are within the approved comparable band.

## F-020 — Fair Opportunity transparency and fairness monitoring

**What it is:** The explanation and monitoring layer for opportunity distribution.

**What it does:** Helps AURACLE detect whether the selection policy is working as intended or creating new disadvantages.

**Who uses it:** Platform operations, product governance, and authorised auditors.

**Expected behaviour:**
- Tracks opportunity distribution within comparable cohorts.
- Monitors qualified participants who never receive consideration.
- Measures exposure concentration, time between opportunities, and new-participant access.
- Compares outcomes across relevant membership cohorts to identify unintended paid/free differences.
- Records selection policy versions and supports investigation of unusual patterns.

**Important boundaries:** Equal opportunity counts alone do not prove fairness. The platform must also monitor quality, outcomes, exclusion, and potential discriminatory effects. Private candidate data and internal risk signals are not exposed to other candidates.

---

# 8. Reputation and membership features

## F-021 — Evidence-based transactional reputation

**What it is:** A category-specific assessment of a participant's demonstrated performance in actual transactions.

**What it does:** Helps requesters understand how reliably a provider has fulfilled comparable agreements.

**Who uses it:** Buyers, providers, matching services, and authorised trust operations.

**Expected behaviour:**
- Reputation is based on accepted evidence from platform-recorded transactions or independently verified evidence permitted by policy.
- Product-sourcing dimensions can include fulfilment reliability, quality conformance, timeliness, quantity accuracy, dispute resolution, and evidence confidence.
- Each dimension has an evidence count, confidence context, and applicable policy version.
- Partial fulfilment, cancellation, refunds, disputes, and remediation are treated according to documented rules.
- A new participant with little history is shown as having limited evidence, not automatically as unreliable.

**Important boundaries:** Star ratings, popularity, message volume, subscription, and unsupported accusations do not establish transactional performance.

## F-022 — Reputation confidence and evidence history

**What it is:** The context that explains how much confidence users should place in a reputation result.

**What it does:** Prevents a small number of transactions from appearing as conclusive as a large, consistent evidence history.

**Who uses it:** Participants, requesters, and authorised reviewers.

**Expected behaviour:**
- Shows eligible transaction/evidence volume and freshness.
- Distinguishes score estimate from confidence or evidence sufficiency.
- Preserves the policy version used for each calculation.
- Makes material corrections and appeals traceable.
- Labels insufficient evidence clearly rather than treating missing data as poor performance.

**Important boundaries:** A high confidence label is not a guarantee of future performance. Confidence must not be fabricated from profile completeness or popularity.

## F-023 — Reputation appeals and corrections

**What it is:** The process through which participants challenge inaccurate evidence or an unfair interpretation.

**What it does:** Gives affected participants a fair way to correct records that could influence their reputation or future consideration.

**Who uses it:** Buyers, providers, and authorised review personnel.

**Expected behaviour:**
- A participant can view the relevant evidence summary and submit an appeal.
- The appeal records the reason and supporting information.
- A reviewer assesses the matter under a documented policy.
- The original record is preserved; accepted corrections create linked superseding or compensating events.
- The participant can see the outcome and applicable policy explanation.

**Important boundaries:** A complaint is not proof of fault. Consequential adverse findings must not be made solely by an AI model.

## F-024 — Membership and subscription entitlements

**What it is:** The paid membership system for software access and organisation capabilities.

**What it does:** Provides subscription-based product features such as richer profiles, additional listings, team access, analytics, procurement workflows, API access, and enterprise controls.

**Who uses it:** Individual professionals, suppliers, and organisations.

**Expected behaviour:**
- Users can view plans, entitlements, billing status, and renewal/cancellation information.
- Access to paid capabilities follows the active subscription state.
- Subscription status is kept separate from identity verification and earned reputation.
- Billing state changes are confirmed through the configured payment provider.

**Important boundaries:** Subscriptions primarily pay for software capabilities, not trust, guaranteed opportunities, or positive reviews.

## F-025 — Disclosed membership recommendation contribution

**What it is:** The proposed separate +1 percentage-point contribution for an eligible active subscription.

**What it does:** If approved and enabled, it adds a small, disclosed modifier to a recommendation score without changing earned transactional reputation.

**Who uses it:** Eligible subscribers and requesters who view recommendation explanations.

**Expected behaviour:**
- Earned reputation and membership contribution are stored and displayed separately.
- The contribution is feature-flagged and policy-configurable.
- A free participant can have a higher recommendation score than a subscriber through earned performance.
- The modifier is disclosed in relevant recommendation explanations.
- Fairness impact is measured across comparable free and paid participants.

**Important boundaries:** The proposal is not an approved universal rule. It must not bypass hard requirements, verification, safety, minimum evidence, or personal-domain policies. It cannot guarantee selection and requires product, legal, and fairness review before activation.

---

# 9. Messaging, AI conversation, and relationship features

## F-026 — AI-suggested message request

**What it is:** An optional first-contact workflow suggested by the AI when a candidate appears relevant or the requester wants to make contact.

**What it does:** Helps the requester begin a clear, contextual conversation without exposing private contact details or sending unsolicited messages automatically.

**Who uses it:** Requesters and candidate recipients.

**Expected behaviour:**
- AI explains why contacting the candidate may be useful.
- It can draft an editable message containing relevant request details and questions.
- The requester reviews and explicitly approves the message before sending.
- The recipient receives a message request and can accept, decline, or reply with a question.
- The sender can see the request status.
- Rate limits, blocking, reporting, and anti-spam protections apply.

**Important boundaries:** An AI suggestion is not a sent message. A message request is not an offer, contract, purchase order, or Fair Opportunity event unless a separately defined policy says otherwise.

## F-027 — Recipient message-request inbox and controls

**What it is:** The recipient-facing area for reviewing requests to start a conversation.

**What it does:** Gives recipients control over who can initiate contact and whether they want to engage.

**Who uses it:** Suppliers, buyers, and other AURACLE participants.

**Expected behaviour:**
- Recipients can review the sender's permitted profile information and the request context.
- They can accept, decline, or ask a question.
- Declining does not reduce reputation or Fair Opportunity standing.
- Recipients can block or report unwanted contact.
- Expired, withdrawn, declined, and accepted requests have clear states.

**Important boundaries:** A message request must not reveal hidden phone numbers, email addresses, private profile fields, or unrelated conversation history.

## F-028 — Private two-way conversations

**What it is:** A participant-scoped messaging space created after a message request is accepted or answered under the configured policy.

**What it does:** Allows buyers and providers to exchange questions, documents, quotations, and negotiation messages.

**Who uses it:** The participants in the conversation and authorised safety personnel under restricted access.

**Expected behaviour:**
- Only conversation participants can access the private thread.
- Messages identify whether they were written by a user, AI, or system.
- Participants can report, block, mute, or leave according to policy.
- Attachments and evidence references are handled securely.
- Conversation access and moderation actions are auditable.

**Important boundaries:** Private conversations are not visible to other candidates, unrelated organisation members, or the public. Staff access is limited and logged.

## F-029 — Transparent AI conversation assistant

**What it is:** An optional AI copilot available inside an accepted conversation.

**What it does:** Helps participants understand and progress a discussion by clarifying requirements, drafting replies, summarising messages, extracting quotations, comparing terms, and identifying unanswered questions.

**Who uses it:** Participants who have enabled AI assistance under the applicable consent policy.

**Expected behaviour:**
- The interface clearly indicates when AI assistance is enabled and what context it can access.
- Participants receive the required notice and consent controls.
- AI can distinguish participant statements from independently verified facts.
- AI suggestions are reviewable and editable.
- Participants remain responsible for sending messages and accepting terms.
- Where policy allows, participants can continue without AI assistance.

**Important boundaries:** AI cannot invent stock, prices, credentials, payment status, delivery promises, or agreement terms. It cannot send messages, accept offers, place orders, or trigger payments without the relevant explicit approval.

## F-030 — Quotations, offers, and negotiation

**What it is:** The structured commercial discussion that turns an initial conversation into proposed terms.

**What it does:** Helps parties compare and revise price, quantity, specifications, delivery, deadlines, inspection, and other conditions.

**Who uses it:** Buyers and providers.

**Expected behaviour:**
- Providers can submit quotations.
- Buyers can request clarification or revisions.
- Parties can compare versions and see what changed.
- AI can summarise differences and highlight missing terms.
- A proposed agreement becomes binding only through the applicable explicit acceptance process.
- The final agreed terms are versioned and retained.

**Important boundaries:** AI-generated summaries are not the agreement. No party is committed merely because AI drafted or compared an offer.

## F-031 — Deal room and agreement record

**What it is:** A shared, structured space for the terms and records associated with a proposed transaction.

**What it does:** Gives both parties one place to review the agreed scope and track progress from agreement to outcome.

**Who uses it:** Buyer, seller, and permitted organisation members.

**Expected behaviour:**
- Stores the parties, agreed products/services, quantity, price, currency, delivery location, deadlines, inspection/acceptance terms, and changes.
- Both parties accept the same version of the terms.
- Changes after agreement are recorded as amendments with actor and timestamp.
- The deal links to the related request and conversation where appropriate.

**Important boundaries:** A deal record is distinct from payment confirmation and fulfilment. Agreement does not mean the transaction has been completed.

## F-032 — Post-transaction customer and supplier connections

**What it is:** A mutual relationship feature offered after a qualifying successful transaction.

**What it does:** Lets a buyer and supplier save one another for future work and reopen a direct conversation without starting from scratch.

**Who uses it:** Transaction participants.

**Expected behaviour:**
- After a qualifying successful transaction, either party can invite the other to become a connection.
- The recipient must accept.
- An active connection provides a persistent direct-message entry point.
- Either party can mute, block, or remove the connection under policy.
- The connection can retain relevant relationship context without exposing unrelated private data.

**Important boundaries:** A connection is not automatically created by a transaction. Creating connections does not increase reputation or Fair Opportunity priority.

---

# 10. Transaction, fulfilment, and dispute features

## F-033 — Transaction lifecycle and status tracking

**What it is:** The record of a deal as it progresses through payment, fulfilment, delivery, acceptance, and resolution.

**What it does:** Gives both parties a shared view of transaction progress and the evidence required at each stage.

**Who uses it:** Buyers, sellers, payment partners, and authorised operations.

**Expected behaviour:**
- Statuses distinguish draft, terms agreed, awaiting funding, funding pending, funded, fulfilment in progress, delivery submitted, inspection/acceptance, release pending, released, cancelled, disputed, refunded, and other exception states.
- Each transition has an authorised actor or trusted event source.
- Status history is retained.
- Payment state is distinct from fulfilment and acceptance state.

**Important boundaries:** A client redirect or user claim cannot prove that money was received or released. A transaction marked funded is not automatically fulfilled.

## F-034 — Payment-provider integration

**What it is:** The connection between AURACLE and an appropriately authorised payment provider.

**What it does:** Supports approved payment collection, payment confirmation, refunds, payouts, and reconciliation workflows.

**Who uses it:** Buyers, sellers, AURACLE operations, and payment partners.

**Expected behaviour:**
- The provider handles regulated payment operations within its authorisation.
- AURACLE stores provider references and the minimum necessary payment metadata.
- Authenticated provider events update payment state.
- Duplicate or replayed events are handled safely.
- Failed, delayed, and inconsistent payment events can be reconciled.

**Important boundaries:** AURACLE must not claim to hold or safeguard customer funds unless the legal and operational structure authorises it. The payment integration remains disabled until provider and jurisdictional review are complete.

## F-035 — Delivery and fulfilment evidence

**What it is:** The record of what the provider actually delivered or performed against the agreed terms.

**What it does:** Gives both parties evidence to confirm whether the provider met the agreed quantity, quality, timing, and scope.

**Who uses it:** Providers, buyers, and authorised reviewers.

**Expected behaviour:**
- Providers submit delivery or milestone information and supporting evidence.
- Records can include quantities, timestamps, documents, images, and other permitted evidence references.
- Partial fulfilment is represented accurately.
- Changes to delivery dates or scope are recorded with the parties' agreement where required.

**Important boundaries:** A provider's submission is evidence to be assessed, not automatic buyer acceptance or proof that all terms were met.

## F-036 — Inspection and acceptance

**What it is:** The buyer's ability to confirm whether delivered goods or completed services meet the agreed terms.

**What it does:** Records accepted quantities, rejected items, deficiencies, and any remaining obligations.

**Who uses it:** Buyers and authorised inspectors or reviewers where applicable.

**Expected behaviour:**
- Buyers can accept, partially accept, or raise an issue according to the agreement.
- Inspection periods and criteria are visible before the transaction proceeds.
- Acceptance is linked to the agreed specification and submitted evidence.
- The acceptance event is timestamped and auditable.

**Important boundaries:** Silence is not automatically acceptance unless a lawful, clearly agreed policy provides for a specific acceptance window and safeguards.

## F-037 — Dispute handling and resolution

**What it is:** The process for resolving disagreements about payment, quality, quantity, delivery, service scope, or other transaction obligations.

**What it does:** Gives parties a structured way to submit evidence, respond, and obtain a documented resolution.

**Who uses it:** Buyers, providers, and authorised dispute reviewers.

**Expected behaviour:**
- A party can open a dispute with a reason and supporting evidence.
- The other party can respond with relevant evidence.
- The process tracks status, deadlines, decisions, and any appeal.
- Resolutions can include release, refund, partial refund, remediation, or another agreed/provider-supported outcome.
- Decisions and changes are recorded.

**Important boundaries:** Opening a dispute is not proof of fault. AI can organise evidence but cannot make the final consequential determination by itself.

## F-038 — Refund, release, and transaction reconciliation

**What it is:** The controlled handling of payment outcomes after acceptance, cancellation, or dispute resolution.

**What it does:** Ensures transaction records agree with provider-confirmed funding, release, refund, and payout events.

**Who uses it:** Payment providers, AURACLE operations, buyers, sellers, and permitted finance personnel.

**Expected behaviour:**
- Release conditions are defined and agreed before funding.
- Refund and release instructions follow approved provider capabilities and legal arrangements.
- Provider events are reconciled against AURACLE transaction records.
- Exceptions are flagged for authorised review.
- The full event history remains available for audit.

**Important boundaries:** AURACLE must not invent release conditions after funds are committed or independently move funds outside the authorised provider arrangement.

---

# 11. Reputation reporting and conversation intelligence features

## F-039 — Annual Reputation Year in Review

**What it is:** A private annual report explaining a participant's reputation across applicable domains and performance dimensions.

**What it does:** Helps a participant understand what they did well, where they can improve, how their performance changed, and what evidence supports the assessment.

**Who uses it:** Individual and organisation participants, with organisation visibility governed by role and policy.

**Expected behaviour:**
- Reports show earned transactional reputation separately from any membership contribution.
- Applicable dimensions receive percentages only when supported by sufficient evidence.
- Each dimension includes evidence count, confidence, and reporting period.
- The report compares the participant with their own previous period where comparable evidence exists.
- It identifies strengths and improvement opportunities with evidence-linked explanations.
- Appeals, corrections, exclusions, and policy changes that materially affect interpretation are disclosed.
- Reports are private by default; the participant chooses whether to share a limited summary.

**Important boundaries:** A low evidence count is not a low score. AI cannot invent explanations or improvement advice that is not supported by recorded evidence.

## F-040 — Communication reputation from eligible conversations

**What it is:** A separate reputation evidence stream based on relevant communication behaviour in conversations where the required notice and consent conditions are met.

**What it does:** May help assess observable business communication practices such as responsiveness, clarity, transparency, professional conduct, follow-through, and issue communication.

**Who uses it:** Participants who have consented under the applicable policy, reputation services, and authorised reviewers.

**Expected behaviour:**
- Consent for AI assistance is separate from consent for reputation analysis.
- Each participant receives clear notice and controls.
- Analysis is scoped to the conversation's declared domain and purpose.
- AI proposes evidence with source references, context, confidence, and an explanation.
- Deterministic policy and required human review govern whether evidence is accepted.
- Participants can view and appeal evidence interpretations.
- Accepted evidence is append-only and corrections supersede prior events.
- Annual reports identify conversation-derived evidence separately from transaction-derived evidence.

**Important boundaries:** Conversation content alone cannot prove delivery, payment, fulfilment, or contractual completion. Private message bodies are not public reputation evidence. No analysis occurs without the required consent.

## F-041 — Conversation consent and data controls

**What it is:** The purpose-specific permission system governing AI access to conversations and use of conversation-derived evidence.

**What it does:** Gives participants meaningful control over whether AI may assist in a thread and whether eligible communication evidence may be assessed for reputation.

**Who uses it:** All conversation participants and authorised privacy operations.

**Expected behaviour:**
- AI-assistance and reputation-analysis purposes have separate consent states.
- Each participant's consent is recorded independently with notice and policy version.
- The current consent state is visible.
- Revocation stops future processing according to the published policy.
- Retention and deletion rules govern derived data, subject to lawful security, dispute, and audit obligations.
- Only the minimum relevant evidence is retained where possible.

**Important boundaries:** One participant cannot consent on behalf of another. Consent to one purpose does not authorise unrelated matching, advertising, or model training.

---

# 12. Platform operations, safety, and governance features

## F-042 — Platform administration and operational review

**What it is:** Restricted tools for authorised staff to operate and protect the platform.

**What it does:** Supports account review, verification exceptions, listing moderation, support, fraud investigation, and operational interventions.

**Who uses it:** Authorised platform operations and trust personnel.

**Expected behaviour:**
- Staff access follows least privilege.
- Sensitive access and administrative actions are logged.
- Reviewers can inspect permitted evidence and workflow history.
- Administrative corrections require a reason and leave an audit trail.
- Platform staff cannot silently rewrite reputation or opportunity history.

**Important boundaries:** Administrative access is not unrestricted access to every private message, document, or financial record.

## F-043 — Reporting, blocking, and abuse prevention

**What it is:** User-facing and operational protections against spam, harassment, fraud, impersonation, and misuse.

**What it does:** Lets participants report unsafe conduct and gives the platform tools to limit abuse.

**Who uses it:** All users and authorised trust personnel.

**Expected behaviour:**
- Users can report profiles, listings, message requests, conversations, or transactions.
- Users can block or restrict unwanted contact.
- Message requests and other high-risk actions are rate-limited.
- Reports are triaged and reviewed under documented policies.
- Enforcement actions are recorded and can be appealed where appropriate.

**Important boundaries:** Abuse reports are allegations, not automatic proof. Enforcement must follow evidence and review policy.

## F-044 — Notifications and workflow alerts

**What it is:** The notification system that informs users about important activity in their AURACLE workflows.

**What it does:** Keeps participants informed when action is needed or a relevant status changes.

**Who uses it:** Buyers, suppliers, organisation members, and platform operations.

**Expected behaviour:**
- Notifications may cover message requests, replies, quotations, agreement changes, transaction events, delivery submissions, disputes, verification status, connection invitations, and annual reports.
- Users can manage permitted notification preferences.
- Sensitive content is not unnecessarily exposed in lock-screen or email previews.
- Notifications link to the authorised workflow and respect access permissions.

**Important boundaries:** A notification is not proof that an underlying payment, delivery, or acceptance event occurred; the authoritative workflow record remains the source of truth.

## F-045 — Audit trail and policy history

**What it is:** The record of important actions, decisions, and policy versions across AURACLE.

**What it does:** Makes consequential platform activity traceable and supports investigations, appeals, compliance, and reproducibility.

**Who uses it:** Authorised operations, auditors, and governance personnel; participants see the records relevant to their own activity.

**Expected behaviour:**
- Records actor, action, resource, time, reason, and relevant policy/version references.
- Covers verification decisions, opportunity selection, reputation events, consent changes, transaction transitions, disputes, and administrative overrides.
- Corrections are linked to earlier events rather than silently replacing them.
- Access to audit data is itself controlled and logged.

**Important boundaries:** Audit logs must not become a backdoor for exposing private message content or sensitive documents.

## F-046 — Analytics and fairness dashboards

**What it is:** Operational and product reporting for understanding platform performance and fairness.

**What it does:** Helps AURACLE identify whether matching is useful, opportunities are distributed as intended, reputation is meaningful, and transactions are completing safely.

**Who uses it:** Product owners, authorised operations, and governance personnel.

**Expected behaviour:**
- Matching metrics include qualified-match rate, time to first qualified match, response rate, and agreement conversion.
- Fairness metrics include opportunity distribution within cohorts, exposure concentration, new participant access, and free/paid differences.
- Reputation metrics include evidence sufficiency, score stability, appeal rates, and predictive validity.
- Transaction metrics include fulfilment, disputes, refunds, and reconciliation.
- Reports can be filtered by domain, category, period, and relevant cohort.

**Important boundaries:** Engagement or transaction volume alone is not success. Metrics must not expose private participant data to unauthorised viewers.

---

# 13. Future domain features

These are part of AURACLE's long-term direction, not automatic MVP scope. Each requires its own product rules, privacy controls, eligibility model, and reputation policy.

## F-047 — Professional and local services matching

**What it is:** Need-first discovery for people or businesses offering services.

**What it does:** Matches a request to providers based on service scope, location, availability, credentials, milestones, price, and evidence of relevant performance.

**Expected behaviour:**
- Service providers describe scope, service area, availability, credentials, and capacity.
- Requesters describe the desired outcome, budget, location, and deadline.
- Agreements can define milestones and acceptance criteria.
- Reputation dimensions reflect service delivery rather than product quantity.

**Important boundaries:** Product-supplier reputation must not be reused without adaptation as service reputation.

## F-048 — Business-to-business sourcing and opportunities

**What it is:** Organisation-focused matching for procurement, supplier relationships, and business opportunities.

**What it does:** Helps companies discover suppliers, buyers, distributors, partners, and relevant commercial opportunities.

**Expected behaviour:**
- Supports organisation-level requests, teams, permissions, procurement workflows, and recurring relationships.
- Allows authorised members to act on behalf of their organisation.
- Maintains organisation and individual accountability.
- Can support enterprise analytics and API access.

**Important boundaries:** Organisation-level visibility must not expose confidential procurement, pricing, or negotiation data to unauthorised members or other organisations.

## F-049 — Employment and talent discovery

**What it is:** A separate domain for matching employers or clients with people who have relevant skills and experience.

**What it does:** Helps describe roles or work needs, identify qualified candidates, and support permission-based introductions.

**Expected behaviour:** Uses role requirements, skills, experience, availability, location or remote constraints, and evidence appropriate to the role.

**Important boundaries:** Employment decisions require domain-specific fairness, privacy, anti-discrimination, and human decision controls. Commercial supplier reputation is not an employment suitability score.

## F-050 — Knowledge, mentorship, and problem-solving

**What it is:** Matching people seeking expertise with people able to provide knowledge, guidance, or mentorship.

**What it does:** Helps users describe a problem or learning goal and find relevant, willing experts or mentors.

**Expected behaviour:** Uses topic, experience, availability, preferred format, and relevant evidence; supports introductions and agreed sessions.

**Important boundaries:** The system must communicate uncertainty about expertise and must not represent informal guidance as regulated professional advice.

## F-051 — Personal connections and relationships

**What it is:** A separate, consent-based matching domain for personal connections.

**What it does:** Allows a user to describe the type of connection or compatibility they seek and discover people who have opted into that domain.

**Expected behaviour:**
- Uses a separate profile and preference model.
- Provides strict discoverability, consent, safety, blocking, and reporting controls.
- Keeps commercial transaction records and business reputation out of personal compatibility decisions unless a future, explicit, independently reviewed policy establishes a lawful and appropriate use.
- Makes introductions permission-based.

**Important boundaries:** Personal matching is explicitly outside the initial product-sourcing MVP. It must not inherit commercial messaging permissions, reputation weights, or profile data by default.

---

## F-052 — AURACLE-governed product taxonomy

**What it is:** The platform-owned canonical classification system for products, product types, variants, attributes, synonyms, and units of measure.

**What it does:** Keeps product information consistent and searchable across sellers, buyers, and AI-assisted matching.

**Who uses it:** Platform taxonomy administrators, sellers indirectly, buyers, and matching services.

**Expected behaviour:**
- AURACLE maintains the canonical taxonomy and its version history.
- Sellers describe what they sell; they do not create arbitrary platform-wide categories.
- AI maps seller language and synonyms to existing taxonomy entries and asks clarifying questions when needed.
- AI checks for duplicates and may propose taxonomy additions or corrections.
- Only authorised platform review can approve a new canonical category, product type, attribute, or unit.
- The taxonomy supports expansion across product domains; a pilot category is a rollout choice, not a permanent architecture limit.
- Restricted or unsupported products can be governed centrally.

**Important boundaries:** AI suggestions and seller declarations do not change the canonical taxonomy until approved. Taxonomy approval is not product verification.

## F-053 — Conversational seller supply declaration

**What it is:** A conversational onboarding and update capability through which a seller describes their business, products, stock, sourcing, production, and fulfilment capabilities.

**What it does:** Makes supply information easy to provide while ensuring it is stored in consistent structured records.

**Who uses it:** Individual sellers, business owners, organisation members, and platform operations.

**Expected behaviour:**
- Sellers can describe products, variants, specifications, quantities, units, prices, minimum orders, locations, delivery areas, lead times, and limitations in ordinary language.
- AI proposes structured records mapped to AURACLE's taxonomy.
- The seller can review, correct, and confirm extracted information before it becomes an active declaration.
- Sellers can declare whether they currently stock, manufacture, source, distribute, or can deliver a product.
- The assistant can request missing information only where it materially affects understanding or matching.
- Sellers can update information conversationally or through structured workspaces.
- The original declaration and confirmed structured version remain traceable.

**Important boundaries:** AI extraction is a proposal until confirmed. Seller declarations are not independent verification or a commitment to fulfil a future request.

## F-054 — Inventory, sourcing capacity, and availability freshness

**What it is:** Separate records for current stock, additional sourcing or production capacity, fulfilment capability, and time-sensitive availability.

**What it does:** Prevents AURACLE from confusing stock on hand with what a seller may be able to source or produce later.

**Who uses it:** Sellers, buyers, matching services, and platform operations.

**Expected behaviour:**
- Current stock quantity and unit are stored separately from sourcing or production capacity.
- Delivery areas, fulfilment capacity, lead times, and limitations are stored independently of product inventory.
- Availability has a confirmation timestamp and configurable freshness state.
- Stale, unknown, conflicting, or unconfirmed values are labelled and cannot silently pass critical eligibility checks.
- Matching can request a fresh confirmation before presenting a seller as currently able to fulfil.
- Changes preserve an audit history.

**Important boundaries:** A declared quantity is not guaranteed stock. Sourcing capacity is not current inventory. Final availability and delivery terms require request-specific confirmation and agreement.

## F-055 — AI-generated digital presence

**What it is:** An AI-assisted capability that turns participant-approved information into an appropriate digital storefront, portfolio, professional profile, service page, or other presence.

**What it does:** Helps participants become understandable and discoverable without requiring them to independently design and maintain a website.

**Who uses it:** Individuals, businesses, professionals, creators, producers, and organisation administrators.

**Expected behaviour:**
- AURACLE can propose a presence type and structure based on the participant's stated goals and confirmed information.
- Generated sections may include business or professional introduction, products, services, capabilities, work samples, project portfolio, credentials, locations, availability, and contact/request actions where appropriate.
- Participants can preview, edit, approve, and choose visibility by section or field.
- Every generated presence is private and unpublished by default.
- Explicit owner approval is required before public publication and must apply to the actual content and visibility settings.
- Owners can unpublish, revise, or request deletion, subject to legitimate retention obligations.
- Public pages distinguish self-declared claims, independently verified facts, and AI-generated descriptions.
- Private matching remains possible without a public page.
- Public pages can use an AURACLE-hosted subdomain; custom domains are a later capability subject to domain and operational decisions.

**Important boundaries:** AI must not invent credentials, clients, projects, testimonials, verification, inventory, or performance claims. Public presence does not replace authoritative profile, inventory, evidence, reputation, or transaction records.

# 14. Shared product behaviour and user safeguards

The following rules apply across features:

- **Conversation-first interaction:** The assistant is the primary application interface; supporting workspaces complement it.
- **User approval:** AI-drafted outreach, agreements, and consequential actions require the relevant user's explicit approval.
- **Source clarity:** The interface distinguishes user declarations, verified facts, AI summaries, and unknown information.
- **No fabricated state:** AI cannot claim that a person is verified, a payment succeeded, goods were delivered, or an agreement was accepted without authoritative evidence.
- **Purpose limitation:** Profile, request, transaction, and conversation data is used only for permitted purposes.
- **Domain separation:** Data and reputation from one domain do not silently flow into another.
- **Fair access:** Only qualified candidates participate in Fair Opportunity; opportunity history is not a substitute for capability.
- **Reputation integrity:** Reputation derives from accepted evidence, includes confidence context, and can be appealed.
- **Membership transparency:** Paid benefits are disclosed separately from earned reputation and never guarantee selection.
- **Privacy by default:** Private conversations, evidence documents, and transaction details are accessible only to authorised participants and staff.
- **Human accountability:** Participants make their own commercial decisions; humans review consequential disputes and adverse determinations.
- **Auditable history:** Important state changes and corrections preserve their history.

## 15. Feature catalogue and release scope

| Feature group | Feature IDs | Initial product-sourcing release |
|---|---|---|
| Conversational application interface | F-000 | Primary application experience; foundational |
| Accounts and organisations | F-001–F-004 | Foundation |
| Supplier and evidence | F-005–F-009, F-052–F-054 | Core; taxonomy governed by AURACLE |
| Request and matching | F-010–F-016 | Core |
| Fair Opportunity | F-017–F-020 | Core differentiator |
| Reputation and membership | F-021–F-025 | Reputation core; membership modifier remains gated |
| Messaging and deal room | F-026–F-032 | Message requests and private communication; deal capabilities staged |
| Transactions | F-033–F-038 | Transaction records and evidence; payment custody gated |
| Reporting and conversation intelligence | F-039–F-041 | Annual report and conversation reputation staged behind consent and evidence gates |
| Operations and governance | F-042–F-046 | Essential controls and monitoring |
| Future domains | F-047–F-051 | Domain expansion staged |\n| Governed catalogue and generated presence | F-052–F-055 | Foundational supply intelligence; public presence staged behind owner consent |\n| Governed catalogue and generated presence | F-052–F-055 | Taxonomy and supply intelligence foundational; public presence staged behind owner consent |

The release scope is a product-level guide, not a technical schedule. Exact sequencing and implementation dependencies belong in BUILD-PLAN.md and the later BUILD-STEPS.md.

## 16. Relationship to future build documentation

The documentation set has distinct responsibilities:

- **README.md:** product vision, principles, architecture, core models, policy, and technical specification.
- **F-000:** establishes the AI-first conversational application experience across all product features.
- **FEATURES.md (this document):** what each feature is, why it exists, who uses it, how it behaves, and its boundaries.
- **BUILD-PLAN.md:** broad release phases and overall implementation order.
- **BUILD-STEPS.md (to be created after feature review):** the detailed technical work required to deliver each approved feature, including dependencies, data model changes, APIs, UI, permissions, tests, and acceptance criteria.

Do not begin treating a feature as implementation-ready merely because it appears in this catalogue. Its behaviour, edge cases, policy, and acceptance expectations must first be reviewed and agreed.
