# Identity and Organisation Model

**Status:** Approved foundation  
**Phase:** 1 — System architecture and data foundation  
**Decision:** One human account represents one person. A person may participate independently and may create, own, join, or represent multiple organisations.

## 1. Core principles

1. **Person and account are distinct concepts.** An authenticated account is the access mechanism for one human identity. The person is the enduring platform identity associated with that account.
2. **Organisations are first-class participants.** A business, supplier, cooperative, institution, or other organisation has its own platform identity and profile.
3. **Membership is a relationship, not an account type.** A person can belong to multiple organisations simultaneously and hold different roles in each.
4. **Representation must be explicit.** Actions performed for an organisation are attributed to the acting person and the organisation they were authorised to represent.
5. **Personal and organisational reputation remain distinct.** Evidence and outcomes must be attributed to the correct participant and context.
6. **Public visibility is opt-in.** Private matching and participation do not require a public profile or storefront.
7. **No implied authority.** Creating an organisation does not automatically verify its legal status; joining does not automatically grant administrative powers.

## 2. Core identity entities

### Person
Represents one human participant. Holds the person's private account-level identity and personal profile. A person may have a private profile, a professional profile, or both.

### User account
Authentication identity and security settings. It maps to one person. Authentication provider identifiers, credentials, sessions, and recovery mechanisms are not stored as public profile data.

### Organisation
A first-class participant representing a business or other group. It owns its organisational profile, offers, supply declarations, fulfilment capabilities, organisation-level reputation, and organisation-scoped resources.

### Organisation membership
Connects a person to an organisation. Records membership status, role/permission grants, invitation and acceptance history, and relevant timestamps. A person may have many memberships.

### Organisation invitation
A controlled invitation for a person to join an organisation. Invitations have explicit issuer, intended recipient, role or access scope, expiry, and acceptance/revocation state. An invitation alone grants no access.

### Participant profile
A presentation and discovery projection for a person or organisation. It is separate from the underlying identity record and has explicit visibility/publication controls. Public pages are generated from approved fields only.

## 3. Participation model

A person can participate in a request or transaction:
- as themselves; or
- as an authorised representative of an organisation.

Every consequential action must retain:
- the acting person;
- the participant context (person or organisation);
- the organisation membership/authority used, when applicable;
- the action and timestamp;
- relevant request, message, quote, or transaction reference.

Do not silently switch participant context. The user must be able to see whether they are acting personally or for an organisation.

## 4. Authorisation

- Authentication establishes which person is signed in; it does not establish organisation authority.
- Organisation access is granted through active membership and explicit permissions.
- Permissions are scoped to an organisation and evaluated server-side for every protected operation.
- Roles are configurable bundles of permissions, not hard-coded global user types.
- Organisation owners/admins can manage membership only within their granted authority.
- Sensitive membership, role, ownership, and verification changes are audited.
- Removing or suspending a membership revokes future organisation access without deleting the person's account or historical actions.
- Historical actions remain attributed to the original actor and participant context.

## 5. Reputation and evidence attribution

Person and organisation reputation are separate subjects. A transaction conducted on behalf of an organisation normally contributes evidence to that organisation's relevant reputation dimensions, not automatically to the representative's personal reputation. A person's conduct may contribute to personal reputation only under a separately defined, evidence-based policy. The system must preserve the relationship between the transaction, organisation, acting representative, and evidence so attribution can be reviewed and appealed.

No organisation inherits a person's reputation merely because they join it; no person inherits an organisation's reputation merely because they represent it.

## 6. Data and privacy boundaries

- Private person/account data is not copied into public profile projections.
- Organisation membership lists and contact details are private by default.
- Public profile/storefront publication requires explicit approval by an authorised owner.
- Each public field/section has an approved visibility state.
- Private assistant conversations, private buyer–seller messages, evidence files, and internal opportunity history are not public profile content.
- Organisation data is accessible only to authorised members and platform operations under audited controls.
- Account deletion, organisation closure, membership removal, and data retention are separate lifecycle operations; deleting one must not accidentally erase the others' legitimate records.

## 7. Initial relational model (logical)

- `user_accounts` → one-to-one `persons`
- `persons` → one-to-many `organisation_memberships`
- `organisations` → one-to-many `organisation_memberships`
- `organisations` → one-to-many `organisation_invitations`
- `persons` and `organisations` → separately scoped participant profiles
- `organisation_memberships` → role/permission assignments scoped to the organisation
- consequential records → explicit actor person plus participant context

This is a logical model, not a final SQL schema. Exact table names, key strategy, constraints, indexes, invitation delivery, and role representation will be specified during database design.

## 8. Decisions still open

- Whether a person may create an organisation without completing verification (proposed: yes, with unverified status clearly labelled).
- Organisation types and legal/business verification requirements.
- Ownership transfer, multiple owners, and recovery when the last administrator is unavailable.
- Whether sole traders should use a person participant, an organisation participant, or either.
- Detailed roles, permission catalogue, and default organisation creator permissions.
- Account recovery, identity merge, duplicate-account resolution, and deceased/closed account handling.
- Data retention schedules and jurisdiction-specific compliance.
- Exact public-profile URL and custom-domain rules.

## 9. Explicit non-goals

- An organisation is not an authentication account.
- A person's account is not shared with colleagues.
- Membership does not imply legal ownership unless separately recorded and verified.
- Public profile publication is not required for matching.
- Reputation is not copied or automatically transferred between people and organisations.


## 10. Conversation-led person data foundation

AURACLE builds its person database progressively through continuous interactions. The person does not need to complete a long profile before receiving useful assistance.

- Every account belongs to one person. There are no business accounts, seller accounts, buyer accounts, or role-specific account types.
- The person database is a continuously refined structured representation of people and their declared context, not a one-time registration form.
- During ordinary conversations, AURACLE can identify potentially useful facts such as skills, work, experience, interests, needs, products offered, supply capabilities, preferred locations, and organisation relationships.
- The AI may propose structured facts or ask the person to clarify them. The person can correct, confirm, or decline.
- Information should be captured progressively when relevant to the conversation and useful to the person or an explicitly authorised platform purpose. Do not turn every conversational detail into a permanent profile attribute.
- Each structured fact must retain provenance and status: for example, person-declared, inferred and awaiting confirmation, independently verified, outdated, disputed, or withdrawn.
- Inferences must never be represented as confirmed facts. Verification status must never be invented by an AI model.
- Time-sensitive facts such as availability, stock, capacity, location, employment, and current needs require freshness timestamps and may expire or need reconfirmation.
- Sensitive or private conversational content must not automatically become a profile field, searchable attribute, reputation evidence, or public information.
- A person can inspect, correct, confirm, or request removal of eligible stored profile facts. Applicable retention obligations must be respected.
- The assistant conversation remains distinct from the structured person record. The database stores carefully selected facts and their provenance, not an indiscriminate copy of every conversation.
- Public profile fields and AI-generated pages remain private drafts until the person explicitly approves publication.

### Progressive profile lifecycle

1. **Observed in conversation:** AI detects a possible fact; it is not yet treated as confirmed.
2. **Clarified or confirmed:** The person confirms or corrects it, where confirmation is appropriate.
3. **Structured:** The fact is stored against the person with its source, timestamp, confidence/status, and applicable visibility.
4. **Used with context:** Matching and recommendations can use eligible facts according to their status, freshness, purpose, and access rules.
5. **Reviewed or refreshed:** The person or new reliable evidence updates it; stale information is not silently treated as current.
6. **Published only by consent:** A selected field can appear on a public profile only after explicit approval.

This approach makes AURACLE's person database an evolving intelligence layer built through useful conversations, while keeping the person's control, privacy, and ability to correct the record central.


## 11. Permanent person identity

**Decision: Every person receives one permanent, opaque internal identity ID.**

- The person ID is the stable primary identifier for that human across AURACLE.
- The ID is generated by the platform and does not encode a name, phone number, email address, location, organisation, or other personal attribute.
- Names, phone numbers, email addresses, usernames, and other identifiers are changeable attributes or verified contact points; none is the person's primary identity key.
- Changing a name, phone number, email address, or public handle must not create a new person record or change the permanent person ID.
- One authenticated account maps to one person. Authentication-provider identities and verified login methods attach to that person's account under controlled account-linking procedures.
- Organisation membership and representation relationships reference the permanent person ID; they do not create separate person identities.
- All attributable activity, evidence, reputation records, consent records, and audit events reference the stable person ID where appropriate.
- Public profile URLs and display handles must not expose or depend on the internal person ID.

### Duplicate and account-linking safeguards

- Matching names, phone numbers, email addresses, or other profile attributes is not sufficient by itself to merge two person records.
- Linking a new authentication method to an existing person requires proof of control and a secure account-linking flow.
- Suspected duplicate person records enter a controlled resolution process with appropriate verification, audit history, and protection against account takeover.
- A merge, where justified, must preserve historical references and an auditable mapping from retired identity records to the surviving person record. It must not silently combine private conversations, consent choices, or reputation evidence without a defined policy.
- Account recovery and identity resolution must not rely solely on AI inference from conversation history.

The permanent person ID is an internal identity anchor, not a public identifier and not proof that a real-world identity has been independently verified.

## 12. Fact-by-fact person information records

**Decision: AURACLE stores extracted person information as individual, traceable fact records, not as an undifferentiated AI-generated profile.**

Each fact is independently represented so that one uncertain or outdated detail does not contaminate the rest of a person's record. AURACLE can learn from continuous conversations, but an AI-extracted statement is not automatically a confirmed truth.

### Fact record requirements

Each structured fact should retain, as applicable:

- **Subject:** the person the fact is about, referenced by the permanent person ID.
- **Fact type and value:** a governed attribute type and its structured value (for example, a skill, product offered, service capability, preferred delivery area, or current availability).
- **Provenance:** where the information came from, such as a direct person statement, an AI inference from conversation, an authorised document, a platform-recorded transaction, or an independent verification source.
- **Evidence reference:** a protected reference to supporting evidence where one exists; sensitive source material is not copied into public profile data.
- **Epistemic status:** what AURACLE is entitled to claim about the fact.
- **Lifecycle status:** whether the fact is active, awaiting clarification, outdated, disputed, withdrawn, superseded, or otherwise no longer usable.
- **Confidence and review state:** model confidence may help decide whether to ask a question, but confidence is not proof and cannot replace confirmation or verification.
- **Time information:** when the fact was observed or asserted, when it was last confirmed or verified, and when it should expire or be reviewed if time-sensitive.
- **Purpose and access:** the permitted uses of the fact (such as private matching, recommendations, or an owner-approved public profile) and its visibility/consent state.
- **Audit history:** who or what created, changed, confirmed, disputed, verified, or withdrew the fact, with timestamps and relevant policy/model version where applicable.

### Keep provenance, epistemic status, and lifecycle separate

These are related but distinct dimensions. For example, a fact can be person-declared and later become outdated; an AI inference can be awaiting confirmation while still active as a question to clarify; a verified fact can later be disputed or expire.

**Provenance examples**
- Person-declared in conversation.
- AI-inferred from conversational context.
- Supplied in a document or other evidence.
- Recorded by AURACLE through an interaction or transaction.
- Confirmed by an independent verification source.

**Epistemic status examples**
- Inferred — not yet confirmed by the person.
- Person-confirmed.
- Independently verified, with the verification scope and source recorded.
- Unconfirmed or unknown.

**Lifecycle status examples**
- Awaiting clarification.
- Active.
- Outdated or expired.
- Disputed or under review.
- Withdrawn by the person.
- Superseded by a newer fact.

A person-declared fact must not be labelled independently verified merely because it was entered into AURACLE. A person-confirmed fact is confirmation of what the person asserts; it is not necessarily independent proof. Independent verification must identify what was checked, by whom or by what authorised source, and within what scope.

### AI extraction and confirmation rules

1. AI may identify a candidate fact from a conversation and propose a structured record.
2. Until the person confirms it, an inferred fact must remain visibly unconfirmed and must not be presented as something the person explicitly declared.
3. AURACLE should ask for clarification when ambiguity materially affects matching, eligibility, a commitment, or public representation.
4. The person can confirm, correct, reject, or withdraw a proposed fact.
5. AI must not silently upgrade a fact's epistemic status or claim independent verification.
6. Matching policies must define which fact types and statuses are eligible for each use. An unconfirmed inference may help the assistant ask a better question, but must not satisfy a hard eligibility requirement or be presented as verified evidence.
7. Sensitive information and private conversational content are excluded from extraction or downstream use unless a clearly defined, lawful purpose and the required user authorisation permit it.
8. Changes must preserve the prior value and history where needed for audit, dispute resolution, and legitimate retention; correction must not silently rewrite historical transaction evidence.

### Freshness and change

Time-sensitive facts must have explicit freshness rules. For example, current stock and delivery capacity may require frequent reconfirmation, while a completed qualification may not need the same expiry cycle. Expired facts are not treated as current. AURACLE may prompt the person to refresh them, and must show when a relevant fact was last confirmed or verified.

### Visibility and use

A fact's existence in the private person record does not make it public. Its permitted use and visibility are governed separately. Private matching may use eligible facts under the platform's disclosed rules, but public profiles and generated pages may display only fields the person has explicitly approved for publication. The person must be able to inspect and correct the structured record and understand important uses of their information.

The fact-by-fact model is the authoritative foundation for AURACLE's evolving person database. Conversation history is not itself a public profile, a verified identity record, or blanket consent to use every statement for every purpose.

## 13. Continuous learning with user control

**Decision: AURACLE may continuously identify and structure useful, non-sensitive information during ordinary conversations without interrupting the person to approve every extraction.** This is a permission-bounded learning process, not blanket consent to store or use everything a person says.

### Extraction and interruption rules

- AI may extract a potentially useful fact when it is relevant to the person's ongoing goals or to a clearly disclosed platform function.
- Routine extraction does not require a confirmation prompt for every small detail. The resulting fact must retain its actual provenance and epistemic status; an AI inference remains an inference.
- The person must have accessible ways to inspect, correct, confirm, reject, withdraw, and manage eligible stored facts.
- AURACLE should ask a clarifying question when ambiguity could materially affect eligibility, a recommendation, a commitment, a consequential action, or how the person is represented to others.
- The assistant should avoid repeatedly asking for information already available with an appropriate status and freshness. It should explain when an important fact is uncertain, stale, or needs confirmation.
- A person's silence, continued use of the assistant, or failure to correct an inference is not confirmation.

### Sensitive information and purpose boundaries

- Sensitive personal information and private conversational content are not extracted into the reusable person database by default.
- Any exceptional processing must have a clearly defined and disclosed purpose, a lawful basis, and any required explicit authorisation or consent.
- Facts collected for one purpose must not automatically become available for unrelated purposes. Each fact's permitted uses and access rules must be enforced.
- Private conversation history is not a general-purpose evidence source, public profile, or reputation feed.
- The person database stores selected structured facts and provenance, not a permanent transcript of every conversation.

### Uses that require additional control

- Ordinary, low-risk assistance may use eligible facts in context under the disclosed service rules.
- Unconfirmed inferences may help the assistant ask better questions or tailor a private response, but must not satisfy hard eligibility requirements or be represented to another participant as confirmed facts.
- Before a fact is used to make a consequential representation, commitment, external disclosure, or action on the person's behalf, AURACLE must obtain the required confirmation or specific approval for that action.
- Public publication always requires explicit approval of the actual content and visibility. Permission to learn a fact is not permission to publish it.
- Independent verification, reputation changes, eligibility decisions with material consequences, and transaction-state changes must follow their own evidence, authority, and approval rules; conversation extraction cannot bypass those controls.

### Transparency and control

AURACLE should make it understandable that it can learn useful information from conversations, what kinds of facts it retains, why they may be used, and how the person can review or correct them. The person must be able to manage stored facts without having to delete an entire conversation or abandon the service. Any deletion or withdrawal is subject to clearly disclosed, legitimate retention requirements, and retained records must not continue to be used beyond their permitted purpose.

This decision establishes continuous, low-friction learning while preserving the distinction between an observed statement, an AI inference, a person-confirmed fact, an independently verified fact, and an authorised action.

## 14. Conversation history and structured person data are separate

**Decision: Conversation history and the structured person database have independent records, controls, and lifecycles.** Neither is merely a copy or a view of the other.

### Separate data domains

- Conversation history stores messages and interaction context so the person can review or resume conversations, subject to the applicable retention and deletion policy.
- The structured person database stores selected, individually governed facts with their own provenance, epistemic status, lifecycle status, permitted purposes, visibility, and audit history.
- A fact may reference the conversation or message that supplied its source, but the fact record is not the message itself and must not require retaining the entire conversation indefinitely.
- Conversation history must not automatically be exposed as a profile, searchable fact set, reputation evidence, or public content.
- A person's organisation records, transactions, consent records, and other independently governed records also retain their own lifecycle rules.

### Independent user controls

- Deleting a conversation does not automatically delete a separately retained structured fact that has a valid, disclosed purpose and lawful retention basis.
- Correcting, withdrawing, or requesting deletion of a structured fact does not automatically delete the conversation in which it appeared.
- Deleting a structured fact must stop future uses that depended on that fact, except where a narrowly defined and lawful retention or dispute requirement applies.
- Deleting a conversation must remove or de-identify the conversation content according to the applicable deletion policy. A surviving fact may retain only the minimum source/provenance metadata needed for accountability, and must not retain a hidden copy of deleted message content.
- If a fact cannot be justified or understood without source content that is being deleted, AURACLE should reassess whether the fact can legitimately remain active. It may need to be withdrawn, restricted, or deleted.
- The person must be able to manage conversation history and structured facts through understandable, separate controls. The interface should explain the scope and consequences before a destructive action.

### Dependency, audit, and retention safeguards

- Source references between conversations and facts must be explicit and access-controlled; they must not create a back door for retrieving deleted or restricted content.
- Deletion and correction workflows must account for derived records, caches, search indexes, embeddings, and downstream projections so restricted information is not left available through secondary systems.
- Audit records should preserve only what is necessary to demonstrate authorised actions and comply with legitimate obligations; they must not become a workaround for retaining deleted conversation content.
- Legal, safety, fraud-prevention, or transaction-dispute retention exceptions must be narrowly scoped, documented, access-controlled, time-limited where possible, and disclosed as required.
- AURACLE must define detailed retention periods, deletion propagation, backup expiry, and lawful exceptions before launch; this decision establishes the separation principle, not those final schedules.

This separation gives people meaningful control over both what they said and what AURACLE has learned as structured information. It prevents deleting one record type from accidentally destroying unrelated records, while ensuring that a surviving fact cannot be used to evade a valid deletion or privacy request.

## 15. Private Personal Intelligence Dashboard

**Decision: Every person has a private Personal Intelligence Dashboard that presents AURACLE's current structured understanding of them.** It is a control and transparency surface for the person, not a public profile and not a prerequisite for using AURACLE.

### Purpose

The dashboard helps a person understand what AURACLE has learned, what it does not know, what needs attention, and how their information is being used. It should feel like a living, explainable representation rather than a conventional form that the person must complete.

### Information areas

Depending on what is relevant and available, the dashboard may organise facts into areas such as:

- Skills, knowledge, qualifications, and experience.
- Work, professional interests, and goals.
- Businesses, organisations, and representation relationships.
- Products, services, and capabilities offered.
- Inventory, sourcing, production, and fulfilment capabilities.
- Current needs, requests, and opportunities being pursued.
- Preferred locations, delivery areas, and working conditions.
- Professional connections and relationships.
- Facts awaiting clarification or confirmation.
- Outdated, disputed, withdrawn, or superseded information.
- Verification records and their exact scope.

These are navigational groupings, not mandatory profile sections. Empty categories should not be treated as missing registration requirements.

### Fact-level controls and explanations

For each fact, the person should be able to see, as appropriate:

- What AURACLE currently records.
- Where the information came from and when it was last observed.
- Whether it is inferred, person-declared, person-confirmed, or independently verified.
- Whether it is current, stale, disputed, or awaiting clarification.
- Which purposes may use it and whether it is visible to anyone else.
- What evidence supports a verification claim, within the access permitted.
- Available actions to confirm, correct, reject, withdraw, restrict, or request deletion.

The dashboard should explain important uncertainty and verification scope in plain language. It must not imply that a high AI confidence score is proof.

### Privacy and publication boundaries

- The dashboard is private to the person by default.
- Viewing or maintaining the dashboard does not publish any information.
- Public profiles, storefronts, portfolios, and other generated pages are separate presentation products assembled only from fields the person explicitly approves.
- A fact may be eligible for private matching without being public.
- The person can review and change permitted uses and visibility, subject to clearly disclosed legitimate retention and operational constraints.
- Sensitive facts remain excluded by default and must not appear merely because a dashboard category exists.

### Product experience

- The assistant can point out relevant dashboard updates in conversation without forcing the person to leave the conversation or approve every routine extraction.
- Important inferred facts, conflicts, stale information, and consequential uncertainties should be surfaced for review at an appropriate time.
- The dashboard should support search, grouping, history, and clear explanations as the person's information grows.
- The person must be able to move from a fact to its relevant source context only when that source remains available and the person is authorised to access it.
- The dashboard is a transparency and control interface over the structured person database; it is not a second source of truth.

The Personal Intelligence Dashboard makes AURACLE's evolving understanding visible and governable by the person, while keeping private intelligence separate from public presentation.

## 16. One universal person intelligence system

**Decision: AURACLE maintains one universal person intelligence system for every human participant.** It does not create separate person databases or account types for buyers, sellers, suppliers, customers, professionals, job seekers, employers, or other contexts.

- One permanent person ID anchors the person's identity and structured facts across the platform.
- A person may participate in many contexts over time and simultaneously. Their context is determined by the request, activity, declared facts, permissions, and participant relationships—not by a fixed account type.
- The same person may buy in one interaction, supply in another, seek employment in another, and represent one or more organisations in others.
- The intelligence system combines governed fact records, current context, capabilities, goals, needs, preferences, relationships, and relevant evidence while preserving provenance, status, purpose, freshness, and access boundaries.
- Domain-specific experiences and policies may interpret the same underlying person record differently. For example, supplier eligibility, professional hiring, and personal connection matching require distinct criteria, evidence standards, safeguards, and consent rules.
- A fact relevant in one context must not automatically be treated as relevant or permitted in another. Purpose limitation and access rules apply at every use.
- Organisation identities and organisation-level facts remain separate from the human person record, linked through explicit membership and representation relationships.
- Personal reputation and organisational reputation remain distinct and domain-specific; no automatic inheritance or cross-domain score transfer is permitted.
- The AI should infer the relevant context from the person's request and ask when ambiguity materially affects the result. It must not force the person to select a permanent buyer/seller/professional identity before receiving assistance.
- The Personal Intelligence Dashboard is the person's private control surface over this universal person record. Public pages and domain-specific presentations are separate, consent-controlled projections.

This is a foundational data and product rule: **one person, one enduring identity, one governed evolving person-intelligence record, many possible contexts.** It does not mean one universal reputation score or one unrestricted pool of personal data.
