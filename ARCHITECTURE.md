# AURACLE — System Architecture Baseline

**Status:** Approved architectural direction for initial implementation  
**Date:** 25 December 2026  
**Product specification:** [README.md](README.md)  
**Product and governance decisions:** [PHASE-0-POLICY.md](PHASE-0-POLICY.md)  
**AI behaviour:** [AI-CONSTITUTION.md](AI-CONSTITUTION.md)  
**AI tool boundaries:** [AI-TOOL-CONTRACTS.md](AI-TOOL-CONTRACTS.md)  
**Runtime implementation status:** [AI-RUNTIME-IMPLEMENTATION.md](AI-RUNTIME-IMPLEMENTATION.md)  
**Build roadmap:** [BUILD-PLAN.md](BUILD-PLAN.md)

This document records the initial system architecture selected for AURACLE. It is an implementation baseline, not a claim that the infrastructure has already been deployed.

## 1. Architectural decision

AURACLE will begin as a **modular monolith with a separate AI orchestration boundary**.

The application will have clearly defined domain modules and service interfaces, but those modules will initially run within one deployable application and use one PostgreSQL platform. We will not introduce independently deployed microservices until scale, team ownership, reliability, or operational requirements justify doing so.

The AI layer coordinates approved platform capabilities. It does not own authoritative business state or enforce business policy.

## 2. Initial technology foundation

| Layer | Initial choice | Architectural boundary |
|---|---|---|
| Web application and server runtime | Next.js + TypeScript | Application UI, server routes, orchestration adapters |
| Database | PostgreSQL through Supabase | Authoritative business records and transactional invariants |
| Authentication | Supabase Auth | Identity and session foundation |
| File storage | Supabase Storage | Private evidence and user-approved public assets |
| Search | PostgreSQL full-text search; vector search where justified | Search/indexing is not the source of truth |
| AI | Provider-independent model adapter | Models are replaceable; tools are platform-owned |
| Hosting | Vercel | Deployable application runtime |
| Background processing | Durable queue and worker | Retries, idempotency, asynchronous events |
| Monitoring | Structured logs, error tracking, metrics, audit events | Operational observability and accountability |

The durable queue implementation and exact worker hosting arrangement remain a separate technical choice. Do not assume that an in-process task or a short-lived web request is a durable background job.

## 3. Logical system layers

### 3.1 Conversational application

The primary user experience is a persistent AURACLE assistant conversation. It supports streaming responses, conversation history, clarification prompts, structured request confirmation, candidate cards, comparisons, evidence summaries, progress updates, and explicit action confirmations.

Supporting workspaces provide structured management where needed, but do not replace the conversation-first home.

### 3.2 AI orchestration boundary

The orchestration layer:
- interprets natural-language input and proposes structured intent;
- asks clarifying questions when material information is missing;
- selects from explicitly registered platform tools;
- retrieves only data authorised for the current user and purpose;
- explains results returned by platform services;
- drafts messages and other proposed content;
- requests explicit confirmation before consequential actions.

The orchestration layer must not directly:
- bypass authorisation or tenant boundaries;
- declare a supplier eligible when deterministic checks reject them;
- modify exposure or actionable-opportunity ledgers;
- write reputation scores or resolve appeals;
- fabricate inventory, verification, payment, agreement, or fulfilment facts;
- send messages or make commitments without required approval.

Model-provider calls must be isolated behind an AURACLE-owned adapter. Tool schemas, policy checks, and business services remain owned by AURACLE.

### 3.3 Domain modules

Initial logical modules:

1. Identity, organisations, memberships, and access control.
2. Profiles, visibility, and capabilities.
3. Governed catalogue and seller supply.
4. Request intake and structured intent.
5. Candidate discovery and retrieval.
6. Eligibility, verification, and evidence.
7. Fair Opportunity accounting and selection.
8. Transactional reputation and appeals.
9. Message requests, private conversations, and connections.
10. Quotes, agreements, transaction records, and payment-provider adapters.
11. Notifications, reporting, and analytics.
12. Trust, safety, governance, and audit.

These are code and data boundaries inside the modular monolith, not an instruction to create twelve microservices.

## 4. Authoritative data and event flow

PostgreSQL is the authoritative source for platform business state. Search indexes, vector embeddings, caches, AI context, analytics projections, and public pages are derived representations. They must be rebuildable or reconciled from authorised source records.

Critical state transitions are performed by server-side domain services and database transactions. Asynchronous work uses durable jobs/events with retries and idempotency.

Examples:
- A supplier card actually presented to a buyer creates one discovery-exposure event per supplier per buyer request.
- A commercial request successfully delivered creates one actionable-opportunity event after deduplication.
- A verified transaction outcome may trigger a versioned reputation recalculation.
- A confirmed supply declaration may trigger search-index updates.
- A consent change may disable processing that depended on the withdrawn purpose.

Do not count an event merely because an AI generated a suggestion or a backend search considered a candidate. Record the actual qualifying business event.

## 5. Data and privacy boundaries

- AURACLE assistant conversations are separate from buyer–supplier conversations.
- Private messages are accessible only to their participants and authorised safety operations under controlled, audited procedures.
- Public storefronts, profiles, and portfolios are generated from approved public projections, not unrestricted reads of private records.
- Evidence files are private by default and use purpose-bound access.
- Organisation-scoped data requires server-side membership and permission checks.
- Domain-specific data permissions prevent commercial data from leaking into unrelated personal matching.
- AI tools receive only the minimum data required for their authorised task.

## 6. Security and enforcement

- Enforce authentication, authorisation, and tenant boundaries on the server and at the database layer.
- Enable and test Row Level Security on exposed user-data tables.
- Never place service-role credentials or provider secrets in browser code.
- Keep privileged operations behind narrowly scoped server-side functions and explicit permission checks.
- Treat model output, user-submitted content, uploaded files, and retrieved text as untrusted input.
- Validate all structured AI output against versioned schemas and deterministic domain rules.
- Use idempotency keys for retryable consequential operations.
- Record audit events for sensitive access, consent changes, policy decisions, opportunity accounting, reputation changes, transaction transitions, and administrative actions.

## 7. Search and retrieval

Begin with PostgreSQL-backed structured filters and full-text search. Use vector retrieval only where semantic matching materially improves discovery, such as mapping natural-language descriptions to governed catalogue terms or retrieving semantically similar capabilities.

Search results are candidate suggestions, not eligibility decisions. Every candidate must pass current deterministic eligibility and availability checks before presentation.

Search indexes and embeddings must be scoped to permitted data and must not become a side channel around access controls.

## 8. Background processing

Use durable asynchronous processing for work that must survive request termination, including:
- event delivery and projection updates;
- notification dispatch;
- search indexing and embedding generation;
- reputation recalculation;
- reconciliation and scheduled freshness checks;
- report generation.

Jobs must be idempotent, retryable, observable, and safe under duplicate delivery. Critical database state transitions should commit with an outbox/event record in the same transaction where appropriate, so a process crash cannot silently lose the event.

The exact queue product, worker runtime, and deployment topology will be selected after workload and hosting constraints are reviewed.

## 9. Portability and provider boundaries

Avoid leaking provider-specific assumptions into domain logic.

- AI models are accessed through an AURACLE model adapter.
- Payment providers are accessed through payment adapters.
- Verification providers are accessed through verification adapters.
- Storage access is mediated through application-owned policies and signed access flows.
- Search and vector capabilities sit behind repository interfaces where practical.

Portability does not mean building abstraction for every theoretical provider. Introduce an adapter where it protects a real business boundary or makes replacement practical.

## 10. Initial end-to-end workflow

The first product-sourcing workflow follows this sequence:

1. User describes a need in the AURACLE conversation.
2. AI proposes structured requirements and asks necessary clarifying questions.
3. User confirms the request.
4. Discovery retrieves possible suppliers.
5. Deterministic eligibility and evidence checks filter candidates.
6. Fair Opportunity selects among comparable qualified candidates using the approved policy.
7. The interface renders buyer-visible candidate cards and records actual discovery exposure.
8. Buyer chooses whether to contact a supplier.
9. AURACLE drafts a message request; sender approves it.
10. Successful delivery records an actionable opportunity.
11. Recipient accepts, declines, or responds under the message-request policy.
12. If accepted, a private participant conversation or deal room is opened.
13. Quotes, terms, agreements, payment evidence, delivery, acceptance, and disputes are recorded through controlled transitions.
14. Accepted transaction evidence may update the relevant reputation dimensions.

Each stage must be independently testable and auditable.

## 11. AI runtime implementation boundary

The first runtime foundation lives under `lib/ai/`:
- Shared types define provider messages, tool calls, server-owned request context, approvals, and tool results.
- A provider registry keeps model-specific code outside domain services.
- A tool registry exposes only explicitly registered, non-system-only tools to the model.
- The orchestrator validates conversation and purpose context, bounds message/tool rounds, and routes tool calls through the registry.
- Approval-gated tools require a server-verified approval; system-only tools cannot be invoked by the model.

This is infrastructure scaffolding, not a live AI integration. No model provider, authenticated person context, persistent conversation store, or business-domain tool is connected yet. See [AI-RUNTIME-IMPLEMENTATION.md](AI-RUNTIME-IMPLEMENTATION.md) for the exact implementation status and next steps.

## 12. Initial end-to-end workflow readiness

The first product-sourcing workflow is not considered live until:
1. Authentication resolves the permanent person ID server-side.
2. Conversation persistence and ownership checks are implemented.
3. A provider adapter is configured and model calls are bounded.
4. At least one real read-only catalogue/supply tool is connected.
5. Tool schemas and results are validated.
6. Hard eligibility and availability checks are enforced by backend services.
7. UI renders actual tool results and clearly labels unknown/stale information.
8. Approval and audit controls exist before any external side effect.

## 13. Architecture decisions still open

The following are intentionally deferred to detailed design:
- exact durable queue and worker technology;
- schema and migration organisation;
- exact AI model/provider selection and model-routing policy;
- conversation memory/context strategy and retention;
- vector extension and embedding model selection;
- deployment environments, secrets, backups, and recovery objectives;
- initial pilot category, geography, and cohort;
- detailed API/tool contracts and event schemas.

Do not silently resolve these choices in application code. Record and approve them as the relevant design work proceeds.
