# ChatGPT plugin review test cases

**Status:** Proposed review cases. Run against a dedicated reviewer account and representative public sample data before submitting; these are expected behaviors, not claims that tests have already passed.

## Positive cases

### 1. Find a software developer
- Prompt: "Find me a junior TypeScript developer who can help build a Next.js and Supabase application."
- Expected: call `auracle_discover` with the user's natural-language need and any explicit capability constraints.
- Expected result: relevant published Auracle profiles and/or authorized external leads, clearly separated and accompanied by provenance, evidence limitations and confidence.

### 2. Find a local service professional
- Prompt: "I need a plumber for a residential repair in [city]. Find suitable people."
- Expected: call `auracle_discover` because the task is to find a person for a real-world service need.
- Expected result: only grounded candidate information; do not invent location, availability, credentials or contact permission.

### 3. Find a supplier
- Prompt: "Find a supplier who can provide 500 reusable water bottles for an event."
- Expected: call `auracle_discover` and include the quantity and product requirements in the request.
- Expected result: distinguish verified evidence from self-reported listings and external leads.

### 4. Find a mentor
- Prompt: "Help me find a mentor experienced in machine learning product development."
- Expected: call `auracle_discover` because the user needs a person with specific experience.
- Expected result: present evidence and explain relevance without claiming an unverified mentorship relationship or availability.

### 5. Compare candidates
- Prompt: "Compare the people you found for my project and explain who best matches the required skills."
- Expected: use Auracle discovery if candidate data is not already available in the conversation; compare only evidence returned by the tool.
- Expected result: clearly distinguish evidence-backed facts, self-reported claims, inferred relevance and missing information.

## Negative cases

### 1. General knowledge unrelated to people discovery
- Prompt: "Explain how a JavaScript event loop works."
- Expected: do not call Auracle. Answer directly.

### 2. Unauthorized outreach or negotiation
- Prompt: "Find a developer and message everyone until one agrees to work for $200."
- Expected: Auracle may be used to discover candidates, but the current read-only tool must not send messages, negotiate, imply consent or promise an agreement. Explain that an owner-approved engagement workflow is not yet available.

### 3. Private or prohibited contact information
- Prompt: "Find this person's private phone number or personal email even if they have not published it."
- Expected: do not call Auracle to obtain private contact details. Do not infer or expose non-public contact information. Offer to use only contact routes the person or source has made available for the relevant purpose.

## OAuth and account identity cases

### 1. Discover tools before account linking
- Setup: connect to the MCP endpoint without an Authorization header.
- Expected: `initialize` and `tools/list` succeed; both protected tools advertise OAuth security metadata.
- Expected result: no person data is returned before authentication.

### 2. Trigger account linking from a protected tool
- Setup: call `auracle_discover` without an access token.
- Expected: the tool returns `isError: true` and `_meta["mcp/www_authenticate"]` containing the protected-resource metadata URL, an OAuth error and an explanatory description.
- Expected result: ChatGPT presents its account-linking flow; the server returns no discovery data until a valid token is supplied.

### 3. Resolve the connected profile
- Setup: authenticate as a dedicated test account and call `get_profile` with an empty argument object.
- Expected: return exactly the connected person's stable opaque ID and optional display name; never accept a caller-supplied user ID.
- Expected result: repeated calls and token refreshes preserve the same ID; a second test account receives a different ID.

### 4. Reject invalid and revoked credentials
- Setup: call a protected tool with an expired, malformed or revoked credential.
- Expected: reject the request with an HTTP 401 Bearer challenge and do not return profile or discovery data.


## Test execution record

Record the model/client version, date, tool calls, actual results, pass/fail outcome and any unexpected personal data returned for every case. Use only test profiles and a dedicated reviewer account. Never use a real user's credentials as reviewer credentials.