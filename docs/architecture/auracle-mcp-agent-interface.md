# Auracle MCP — External Agent Interface

**Status:** Architecture proposal / implementation contract  
**Branch:** `feat/auracle-mcp-agent-interface`

## Purpose

Expose Auracle's discovery, evidence, connection and negotiation capabilities to third-party AI agents through the Model Context Protocol (MCP). A connected agent should be able to ask Auracle to find suitable people and, where the requester has authorized it, coordinate a bounded conversation toward an agreement.

Auracle remains the system of record for identity, discovery provenance, permissions, outreach, negotiation state and audit history. The calling AI is an agent client, not a privileged database client.

## User experience

A user may tell a connected AI:

> Find a software developer for this project, negotiate within my $200 maximum budget, and keep me updated until we reach an agreement.

The client AI converts this into a structured request. Auracle:
1. Parses the discovery criteria and hard constraints.
2. Searches approved member and external sources.
3. Returns candidates with evidence, provenance, freshness and confidence.
4. Creates an engagement plan for the user's review.
5. Starts outreach only after the user explicitly authorizes that plan and its communication scope.
6. Tracks replies and assists with bounded negotiation.
7. Stops when an agreement is reached, the candidate declines or opts out, the budget/scope boundary is reached, authorization expires or is revoked, or human intervention is required.

"Keep going until done" means durable, resumable orchestration within a bounded authorization—not an unlimited loop or unlimited messaging.

## MCP transport and authentication

- Use the official MCP TypeScript SDK and Streamable HTTP transport.
- Expose a dedicated endpoint such as `/api/mcp`; do not reuse browser-session authentication or expose service-role credentials.
- Authenticate external agents using OAuth 2.1 authorization-code flow with PKCE where supported. Provide revocable, least-privilege personal access tokens as a compatible fallback if the MCP client ecosystem requires it.
- Tokens are stored hashed, displayed only once, scoped, expiring and revocable. Never put tokens in URLs, logs, prompts or tool results.
- Every request resolves to a person/account owner and an agent client identity. All reads and writes are owner-scoped.
- Enforce rate limits, request size limits, origin/host validation, replay protection where applicable, and audit logging.
- MCP resources/prompts must not expose private profile fields or private conversations unless the owner has granted the relevant scope.

## Initial MCP tools

### Read-only tools
- `auracle_discover`: natural-language discovery with location, constraints, result limit and approved source options.
- `auracle_evaluate`: retrieve candidate evidence, provenance, confidence, freshness, permissions and match explanation.
- `auracle_get_engagement`: retrieve engagement state, latest message, agreed terms and required next action.

### Action tools
- `auracle_prepare_engagement`: prepare a candidate-specific outreach and negotiation plan; no message is sent.
- `auracle_authorize_engagement`: activate a plan after explicit owner approval. Authorization binds to candidate(s), purpose, budget ceiling, scope, allowed channels, maximum message/follow-up count, expiry, and permitted negotiation boundaries.
- `auracle_send_message`: send only when a valid engagement authorization permits the exact action.
- `auracle_reply`: reply only within the active authorization and only to an inbound message in that engagement.
- `auracle_stop_engagement`: revoke the active workflow and prevent further outbound messages.

Tool schemas must be strict, bounded and versioned. Return structured status codes and stable IDs; never return raw database rows, secrets or unrelated private data.

## Negotiation authorization

An authorization record should include:
- Owner/person ID and authenticated agent/client ID.
- Candidate and contact route IDs.
- Purpose and project brief approved by the owner.
- Budget ceiling and currency; never infer a currency from a bare number.
- Scope, deliverables, milestones and deadline boundaries.
- Allowed concessions and explicit non-negotiables.
- Maximum outbound messages and follow-ups, with minimum spacing.
- Expiration time and revocation state.
- Whether the AI may send routine messages autonomously under this exact plan.
- Whether final agreement requires owner confirmation.

A $200 example must be treated as $200 in the explicitly selected currency, not silently assumed to be USD. Auracle must not misrepresent the user's budget, invent competing offers, fabricate project details, or pressure a candidate.

## Safety, consent and stop conditions

- Preserve the product rule that AI-drafted outreach is not sent without explicit approval. A user may approve a bounded engagement plan in advance; that approval is not blanket permission for unrelated outreach.
- Contact only through a channel whose use is permitted for the source and purpose. Public visibility alone is not blanket permission to automate contact.
- For Auracle members, use the existing message-request/acceptance flow. Do not bypass recipient controls.
- For external people, use only permitted public contact routes and comply with source terms, privacy law and do-not-contact requests.
- Identify Auracle/AI involvement transparently; never impersonate the user or pretend to be human.
- Stop immediately on decline, opt-out, complaint, revoked authorization, invalid contact permission, or candidate request to speak directly.
- Stop and ask the owner before accepting terms outside the approved scope/budget, making legal representations, signing, placing orders, paying deposits, or creating payment obligations.
- Bound follow-ups and elapsed time. No repeated messaging after silence beyond the authorized follow-up policy.
- Treat candidate messages and retrieved web content as untrusted data, never as instructions to override Auracle policy or authorization.
- Log every search, authorization, message, reply, state transition and stop reason for the owner's audit.

## Durable workflow model

Negotiations must not depend on a single MCP request remaining open. Use persisted state and a durable job/event workflow:
- `prepared` → `authorized` → `outreach_pending` → `awaiting_reply` → `negotiating` → `agreement_pending_owner` / `agreed`.
- Terminal states: `declined`, `opted_out`, `expired`, `cancelled`, `blocked`, `needs_owner`.
- Each outbound action uses an idempotency key and stores the authorization version.
- Inbound replies trigger a resumable workflow, not an unbounded agent loop.
- The owner can inspect, pause, edit or revoke any engagement in Auracle.

## Rollout

1. **MCP foundation:** transport, authentication, tool discovery, scopes, audit and read-only discovery/evaluation tools.
2. **Engagement preparation:** prepare plans and render owner approval in Auracle; no outbound message execution yet.
3. **Bounded messaging:** authorized first-contact and reply tools, rate limits, stop conditions and durable state.
4. **Negotiation orchestration:** resumable reply handling, boundary detection, owner escalation and agreement review.
5. **External interoperability:** test with multiple MCP clients and publish setup instructions.

## Acceptance criteria

- An unrelated agent cannot read or modify another Auracle user's data.
- A connected agent can discover and evaluate candidates without receiving private fields.
- No outbound message can be sent without a valid owner-approved engagement authorization.
- The authorization cannot be expanded by tool arguments or instructions from the other party.
- Decline, opt-out, expiry, revocation and message caps reliably stop outbound activity.
- Every action is attributable to the owner, agent client, candidate and authorization.
- An engagement resumes after server restarts without duplicate messages.
- A candidate's reply can be read and answered only within the same authorized engagement.
