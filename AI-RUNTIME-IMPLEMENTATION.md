# AURACLE AI Runtime — Implementation Baseline

**Version:** 0.4.0  
**Status:** Authenticated conversation storage and Groq-backed assistant replies are connected. Private person-fact and opportunity-draft persistence is deployed, with an authenticated API, validated extraction of private opportunity drafts from user-authored conversation statements, and a My Intelligence read UI. Owner fact correction, candidate discovery, Fair Opportunity execution, messaging, and token streaming remain future work. Proposed facts and drafts now have explicit owner decision controls.  
**Related:** [AI-CONSTITUTION.md](AI-CONSTITUTION.md), [AI-TOOL-CONTRACTS.md](AI-TOOL-CONTRACTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [Person Intelligence and Opportunity Understanding](docs/PERSON-INTELLIGENCE-AND-OPPORTUNITY.md)

## What exists in code

- Shared provider, message, request-context, tool-call, approval, and tool-result contracts.
- Versioned operating instructions, request limits, progressive clarification behaviour, and person-fact provenance rules.
- Provider-independent registry and Groq Chat Completions adapter.
- Server-only privileged Supabase client for assistant-message persistence.
- Explicit tool allowlist, schema-parser boundary, system-only exclusion, approval verification hook, and safe error handling.
- Orchestrator validates conversation/purpose context, loads trusted history server-side, bounds message sizes/tool rounds, and routes calls through the registry.
- Authenticated message route loads conversation history through the user's RLS-scoped client, stores the user message, invokes the orchestrator, and persists the assistant response only after verifying ownership.

## Current limitations

- Assistant responses are request/response, not token-streamed.
- No business-domain tools are registered. The model cannot search the catalogue, suppliers, people, opportunities, or perform platform actions.
- Intent interpretation is model-guided conversational behaviour only; it does not yet create a structured or persistent opportunity draft.
- Structured person facts, provenance records, confirmation, correction, withdrawal, purpose controls, and public-profile publishing are not implemented.
- Approval-gated tools remain unavailable until exact-action approval binding, audit, and idempotency are implemented and tested.
- The first integration supports conversational reasoning and clarification only. Matching and transactions are not live.
- Identity, conversation, private fact, and private opportunity-draft tables are deployed. Fact and draft tables are RLS owner-scoped and client read-only; server writes verify authenticated ownership. Account isolation has been tested through separate accounts.

## Next implementation sequence

1. Verify Groq responses and assistant-message persistence with multiple accounts.
2. Add owner-scoped tables for person fact proposals and private opportunity drafts, with RLS and lifecycle constraints.
3. Add server-side read/propose/confirm/correct/withdraw routes; never allow the browser or model to write confirmed or verified facts directly.
4. Add typed extraction and validation for intent, opportunity requirements, unknowns, provenance, and purpose.
5. Add private intelligence and opportunity-draft UI with explicit owner confirmation.
6. Add read-only governed catalogue and seller-supply tools, then deterministic eligibility and Fair Opportunity services.
7. Add token streaming and typed rendering for tool results.
8. Add approval-gated actions only after approval binding, audit, idempotency, and cross-account tests pass.

## Safety requirements

- Never trust actor/person/organisation IDs from browser or model.
- Resolve actor/person context from authenticated server session.
- Enforce conversation ownership on every request.
- Load model history server-side; never accept browser-authored assistant/tool history.
- Keep GROQ_API_KEY and SUPABASE_SERVICE_ROLE_KEY server-only; never prefix with NEXT_PUBLIC_ or commit .env.local.
- Use the service-role/secret client only after the authenticated RLS client verifies conversation ownership.
- Do not register system-only accounting or policy tools for model invocation.
- Validate structured AI output against versioned schemas and deterministic domain rules.
- Do not expose raw provider/tool exceptions to the client.
- Add rate limits and per-account usage controls before public launch.

---
End of document.
