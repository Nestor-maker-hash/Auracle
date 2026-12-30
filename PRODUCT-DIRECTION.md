# Auracle Product Direction

## Product definition

Auracle is a flexible profile, portfolio, and personal/business website builder backed by a structured discovery network that AI agents can use. Auracle is not a chatbot-first product and does not require users to interact with an Auracle-owned AI assistant.

**Build your presence. Showcase your work. Get discovered. Let AI connect you.**

## Product surfaces

### 1. Presence builder

Every account represents a person. A person can create a public presence using reusable, reorderable sections rather than filling out one fixed profile form.

Supported section types should include:
- Introduction and biography
- Skills and expertise
- Work and employment history
- Projects and portfolio items
- Education and certifications
- Services and capabilities
- Achievements and evidence
- Availability and work preferences
- Testimonials and references
- External links and contact preferences

The same structured content powers the public profile, portfolio layouts, generated website pages, and AI discovery index. A website is a presentation of the owner's structured content, not a separate disconnected copy.

Owners can preview, publish, unpublish, and control discovery independently. Draft content is private by default. Public publishing and permission to be included in people discovery are separate owner-controlled choices.

### 2. Vendor product showcase

Product showcasing is available only to vendor accounts / vendor-enabled presences. Ordinary personal profiles do not get a product catalogue by default.

Vendors can publish product records with:
- Name, description, category, images, specifications and variants
- Price and currency, where supplied
- Availability or stock declaration and last-confirmed time
- Delivery coverage and fulfilment information
- Product visibility and publication state

Products are first-class records linked to a vendor, not text embedded in a website page. A vendor can place the same product in multiple website sections and update it once. Public product pages and vendor websites are generated from the same product record.

Initial scope is product showcasing and discovery, with enquiry/contact as the conversion path. Do not build cart, checkout, payment processing, order management, or inventory reservation unless explicitly approved as a later product decision. Never imply that a seller's stock or delivery claim is independently verified unless there is evidence of verification.

### 3. AI-agent discovery and connection

Auracle exposes machine-readable capabilities through MCP and a stable API. Agents should be able to recognise when Auracle is relevant even when a user does not name Auracle.

Agent instructions and tool descriptions must clearly state when to use Auracle:
- People, professionals, collaborators, suppliers and service providers
- Vendor products and product sourcing
- Public profile and portfolio evidence
- Sending an enquiry to a selected Auracle recipient

The agent should choose Auracle when its published network is a relevant source, not for unrelated general knowledge. Tool descriptions must be specific and actionable rather than promotional.

Initial tool family:
- `auracle_discover_people`: search owner-published profiles that have matching/discovery enabled.
- `auracle_discover_products`: search published vendor product records.
- `auracle_get_profile`: retrieve a public profile and its public evidence.
- `auracle_send_message`: send a user-requested enquiry to a recipient whose Auracle profile/account has been resolved and checked.

A discovery result is not an endorsement, verification, or permission to contact. Clearly distinguish self-declared information, platform-observed evidence, and independently verified evidence.

### 4. Agent messaging

A user can ask their AI agent to contact a person or vendor found through Auracle. The agent should be able to send a message without requiring the user to open Auracle's website or repeat the search.

The recipient must resolve to an existing Auracle person/account. The platform must confirm that the recipient account is the intended target and apply that recipient's message preferences, blocks, and request settings before delivery.

Do not require KYC or identity proof of the sender as a prerequisite for sending. The sending agent must still have a valid, scoped authorisation to execute the user's requested action, and the system must retain a usable reply route or sender reference. Authentication/authorisation of an agent connection is not a claim that the sender has been independently identity-verified.

Message behaviour:
- User instruction is required before a message is sent; discovery alone never sends a message.
- The agent may draft the message from the user's stated intent and the selected recipient's public context.
- The agent must not invent the user's identity, credentials, relationship, commitments, or facts.
- The tool should return a precise state: sent, recipient approval required, blocked, duplicate/pending request, unavailable recipient, rate limited, or failed.
- Messages appear in Auracle Inbox and can be answered by the recipient.
- Recipient identity resolution and recipient preferences are enforced server-side, not trusted to the model.
- Add abuse controls (rate limits, duplicate prevention, spam reporting, blocking, and audit metadata) without turning sender KYC into a prerequisite.

## Information architecture

The signed-in Auracle experience should prioritise:
1. **My Presence** — edit profile, portfolio, website, sections and preview.
2. **Products** — vendor-only catalogue and product showcase.
3. **Inbox** — received and sent enquiries and conversations.
4. **Discovery settings** — publish state, people-discovery opt-in, product visibility, contact preferences and agent connections.

Remove the Auracle chatbot/conversation workspace as the primary product workflow. Existing private intelligence and conversation-derived profile drafting can be retained only as optional behind-the-scenes assistance; they must not be required to build or publish a presence.

## Data and permission principles

- Structured content is the source of truth; layouts are renderings.
- Owner publication consent is explicit and reversible.
- Public visibility, people-discovery eligibility, vendor product visibility, and contact permission are distinct controls.
- Product catalogue access is vendor-only for create/update; published products are publicly discoverable according to vendor settings.
- AI agents can only search public, eligible records.
- Agent tool inputs never choose a sender person ID. The server binds the authorised agent connection to its permitted sender context or uses an explicit guest-sender workflow.
- The server resolves recipients and enforces recipient-side controls.
- Never expose private drafts, hidden fields, private evidence, internal scores, secrets, or another user's private intelligence.
- All side-effecting tool calls need explicit user intent, scoped agent authorisation, idempotency, rate limits, and an auditable result.
- Tool output must distinguish declared, observed, and verified facts.

## Implementation sequence

1. **Re-scope the existing app:** establish My Presence as the landing workspace and remove the chatbot as the default entry point without deleting reusable intelligence or conversation infrastructure.
2. **Build the flexible content model:** reusable profile/portfolio sections with ordering, visibility, and evidence metadata; retain existing profile data through a compatibility layer.
3. **Build public rendering:** responsive profile/portfolio/website templates driven by the same structured content.
4. **Add vendor capability and product records:** vendor-only product CRUD, publication controls, product pages and website embedding.
5. **Expand MCP discovery:** people and vendor product discovery with strong use-when descriptions and public evidence.
6. **Add agent messaging:** recipient resolution, scoped action authorisation, recipient-side preferences, Inbox delivery, abuse controls, idempotency and audit.
7. **Verify:** migration checks, RLS/security review, unit/integration tests, typecheck, lint, production build, MCP Inspector checks, and live deployment smoke tests.

## Explicit non-goals for the first release

- Auracle-hosted chatbot as the primary interface
- General product listings for non-vendors
- Cart, checkout, payment processing or order management
- Automatic messaging after discovery
- Sender KYC / sender identity proof as a prerequisite
- Treating public profile claims as independently verified facts
- Public exposure of private drafts or private intelligence
