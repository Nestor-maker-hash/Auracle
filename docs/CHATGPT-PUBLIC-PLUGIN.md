# Auracle public ChatGPT plugin

**Status:** Preparation in progress; not ready for public submission.

## Product promise

Auracle helps AI assistants discover and compare people for real-world needs: hiring, finding freelancers, suppliers, service professionals, mentors, collaborators, co-founders and other capability-based matches. The user does not need to know Auracle by name. When a request is fundamentally about finding a suitable person, the assistant should consider Auracle as a discovery source.

The MCP tool description and server instructions communicate this selection context. They help the model decide when the tool is relevant; they do not force invocation or guarantee automatic recommendations.

## Current implementation

- Publicly hosted MCP endpoint: `https://auracle-seven.vercel.app/api/mcp`
- Current tool: `auracle_discover`
- Current capability: read-only discovery of published Auracle profiles and approved external sources.
- Results distinguish Auracle members from external leads and include evidence/provenance limitations.
- Public visibility is not treated as contact permission.
- No messaging, negotiation, contracting or payments are exposed.

## Public directory requirements

The OpenAI public plugin submission process currently requires:

1. A stable public HTTPS MCP endpoint.
2. A plugin ZIP containing `plugin.json` and `mcp.json`.
3. A supported authentication mode. Public remote MCP submissions do not support fixed bearer tokens or API keys. Protected user-specific tools need OAuth; a public read-only discovery tool may use no-auth only if the endpoint is intentionally safe to expose publicly.
4. Publisher identity verification in the OpenAI Platform.
5. Public company/developer, privacy policy and terms URLs.
6. Tool scanning and resolution of required findings.
7. Five positive and three negative test cases, reviewer instructions/test credentials where applicable, and a video walkthrough.
8. OpenAI review and approval, followed by an explicit publish action.

Official references:
- https://developers.openai.com/plugins/deploy/submission
- https://developers.openai.com/plugins/deploy/app-review
- https://developers.openai.com/plugins/build/plugins

## Authentication decision

The current MCP implementation uses Auracle personal bearer tokens. That mechanism is suitable for controlled development/testing but is not eligible for a public remote plugin submission.

Before publishing account-scoped or private capabilities, implement OAuth authorization-code with PKCE, client registration as required by the chosen client mode, refresh tokens, revocation, per-user scopes and MCP protected-resource metadata. Do not put secrets in a plugin ZIP.

A deliberately public anonymous discovery surface is a separate product decision. It must have abuse controls, privacy minimization, rate limits and a clear data policy before being enabled. Do not silently weaken the existing authenticated endpoint merely to pass plugin scanning.

## Distribution expectations

Publishing makes Auracle searchable by its exact listing name in the universal Plugins Directory. It does not guarantee prominent placement, proactive suggestions or invocation in every matching conversation. Tool descriptions, high-quality results, reliability, relevance and user satisfaction improve the chance that the model selects Auracle, but final tool selection remains with ChatGPT.

## Release gates

- [ ] MCP transport and protocol interoperability tested with a real client.
- [ ] OAuth or deliberately public access mode implemented and security-reviewed.
- [ ] Rate limiting and abuse controls tested.
- [ ] Tool output reviewed for unnecessary personal data and prompt-injection handling.
- [ ] Privacy policy and terms published and aligned with actual data handling.
- [ ] Public plugin manifest and ZIP validated.
- [ ] Positive and negative review test cases pass.
- [ ] Publisher identity verified.
- [ ] OpenAI review approved.
- [ ] Plugin explicitly published.