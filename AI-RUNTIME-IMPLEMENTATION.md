# AURACLE AI Runtime — Implementation Baseline

**Version:** 0.2.0  
**Status:** Authenticated conversation storage and Groq-backed assistant replies are connected. Domain tools and token streaming remain future work.  
**Related:** [AI-CONSTITUTION.md](AI-CONSTITUTION.md), [AI-TOOL-CONTRACTS.md](AI-TOOL-CONTRACTS.md), [ARCHITECTURE.md](ARCHITECTURE.md)

## What exists in code

- `lib/ai/types.ts`: provider, message, request-context, tool-call, approval, and tool-result contracts.
- `lib/ai/policy.ts`: version identifiers, request limits, and initial runtime system instructions.
- `lib/ai/provider.ts`: server-side provider registration boundary.
- `lib/ai/groq-provider.ts`: Groq Chat Completions adapter using `GROQ_API_KEY` and optional `GROQ_MODEL` (defaults to `openai/gpt-oss-120b`).
- `lib/supabase/admin.ts`: server-only privileged Supabase client for assistant-message persistence.
- `lib/ai/tool-registry.ts`: explicit tool allowlist, schema-parser boundary, system-only exclusion, approval verification hook, and safe error handling.
- `lib/ai/orchestrator.ts`: validates conversation/purpose context, accepts only the latest user message from the caller, expects trusted history to be loaded server-side, bounds message sizes and tool rounds, calls the provider adapter, and routes tool calls through the registry.
- The authenticated message POST route loads conversation history through the user's RLS-scoped client, stores the user message, invokes the orchestrator, and persists the assistant response only after verifying conversation ownership.

## Current limitations

- Assistant responses are request/response, not token-streamed yet.
- No business-domain tools are registered. The model cannot search the catalogue, suppliers, people, opportunities, or perform platform actions yet.
- The first integration currently supports conversational reasoning and clarification only. Do not describe matching or transactions as live.
- Approval-gated tools remain unavailable until exact-action approval binding, audit, and idempotency are implemented and tested.
- Structured person-fact extraction, confirmation, correction, visibility controls, and public-profile publishing are not implemented by this runtime connection.
- The identity and conversation tables are deployed to the AURACLE Supabase project, and account isolation has been tested through separate accounts.

## Next implementation sequence

1. Verify Groq responses and assistant-message persistence with multiple accounts.
2. Add read-only governed catalogue and seller-supply lookup tools.
3. Add structured clarification and request drafts.
4. Add token streaming and typed rendering for tool results.
5. Add fact extraction with provenance, confirmation, correction, purpose, and visibility controls.
6. Add approval-gated actions only after approval binding, audit, and idempotency are tested.

## Safety requirements

- Never trust actor/person/organisation IDs from the browser or model.
- Resolve actor/person context from the authenticated server session.
- Enforce conversation ownership on every request.
- Load model history from the owned conversation on the server; never accept browser-authored assistant/tool history.
- Keep `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` server-only. Never prefix either with `NEXT_PUBLIC_` or commit `.env.local`.
- The service-role/secret client may only be used after the authenticated RLS client verifies conversation ownership.
- Do not register system-only accounting or policy tools for model invocation.
- Validate tool input and provider output against versioned schemas.
- Do not expose raw provider/tool exceptions to the client.
- Add rate limiting and per-account usage controls before public launch.

---
**End of document.**
