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
