# AURACLE AI Runtime — Implementation Baseline

**Version:** 0.1.0  
**Status:** Runtime foundation committed; provider and domain tools not yet connected  
**Related:** [AI-CONSTITUTION.md](AI-CONSTITUTION.md), [AI-TOOL-CONTRACTS.md](AI-TOOL-CONTRACTS.md), [ARCHITECTURE.md](ARCHITECTURE.md)

## What exists in code

- `lib/ai/types.ts`: provider, message, request-context, tool-call, approval, and tool-result contracts.
- `lib/ai/policy.ts`: version identifiers, request limits, and initial runtime system instructions.
- `lib/ai/provider.ts`: server-side provider registration boundary. It fails explicitly when no provider is configured; it does not generate canned replies.
- `lib/ai/tool-registry.ts`: explicit tool allowlist, schema-parser boundary, system-only exclusion, approval verification hook, and safe error handling.
- `lib/ai/orchestrator.ts`: validates conversation/purpose context, accepts only the latest user message from the caller, expects trusted history to be loaded server-side, bounds message sizes and tool rounds, calls the provider adapter, and routes tool calls through the registry.

## Important current limitations

- No model provider is installed or configured.
- Approval-gated tools are deliberately not executable through an ordinary model-generated tool call yet; a future application approval flow must attach and verify a short-lived approval against the exact action before enabling that path.
- Supabase SSR browser/server clients, cookie refresh proxy, email/password auth actions, and an email-confirmation callback are now present in the repository. They require project URL and publishable key environment variables.
- A person-account resolver and authenticated conversation/message API routes are present. They expect the identity/conversation schema in `docs/IDENTITY-CONVERSATION-DATA-MODEL.md` to be generated as a migration and applied. Until that migration is applied, these endpoints return an explicit identity-not-provisioned response.
- The schema draft has not been applied to a Supabase project and has not yet been security-tested against live accounts.
- The chat UI still uses browser-local history and has not yet been switched to the persistent API.
- No business-domain tools are registered.
- No model provider or streaming transport is connected. The orchestrator must only be called by a server layer that supplies trusted history; do not pass browser-authored assistant/tool history.
- The existing browser conversation history remains local-only.
- This foundation must not be described as a working AI assistant until a provider, authenticated context, persistence, and at least one real read-only domain tool are connected.

## Next implementation sequence

1. Generate and apply the identity/conversation migration, then test RLS with two separate accounts.
2. Switch the chat UI from localStorage to the authenticated persistent conversation API.
3. Choose and configure the first model provider behind the adapter.
4. Add the first read-only tools: governed catalogue lookup and seller supply search.
5. Add structured clarification/request drafts.
6. Add UI streaming and render tool results as typed conversation parts.
7. Add approval-gated tools only after approval binding, audit, and idempotency are tested.

## Safety requirements before exposing an API route

- Never trust actor/person/organisation IDs from the browser or model.
- Resolve actor and active organisation context from the authenticated server session.
- Enforce conversation ownership and purpose on every request.
- Rate-limit and cap request size, history length, output tokens, and tool rounds.
- Keep provider credentials server-only.
- Do not register system-only accounting or policy tools for model invocation.
- Validate tool input and provider output against versioned schemas.
- Do not expose raw provider/tool exceptions to the client.
- Use a durable persistence strategy before claiming conversations sync across devices.

---
**End of document.**
