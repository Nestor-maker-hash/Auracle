# Public web search discovery connector

Auracle uses Tavily Search as a source-independent public-web discovery index.

## Configuration

Set the server-only environment variable:

```env
TAVILY_API_KEY=your-server-side-key
```

Never expose this key through a `NEXT_PUBLIC_` variable or return it to the browser.

## Search behaviour

- Sends a short capability/role query, not the full conversation.
- Sends only a short capability-derived query, not the full conversation; email addresses, phone numbers, compensation terms, and URLs are stripped before submission.
- Requests basic search results and short excerpts; raw page content and generated answers are disabled.
- Limits each request to five results and applies a request timeout.
- Does not crawl, scrape, or bypass login walls.
- Does not extract email addresses or phone numbers.
- Does not create member accounts or persist external people into Auracle's member tables.

## Evidence and permissions

A search result is only a lead to a possible public profile or professional page. The title and excerpt are attributed to the originating URL, but identity confidence remains low and claims are marked as claimed, not verified.

Tavily's published terms and help documentation permit use in customer-facing commercial applications and allow storage of search outputs. That permission does not grant rights over third-party publisher content. The connector therefore marks publisher-specific discovery permission and subject consent as unknown. Auracle displays these results as unverified leads only; it does not expose contact methods or enable direct messaging from them.

Before relying on a result or contacting a person, a human must review the original page, its terms, the context in which contact details are published, and applicable privacy requirements. Removal/correction requests and do-not-contact requests must be respected.

## Official references

- https://www.tavily.com/terms
- https://help.tavily.com/articles/5880393096-permitted-use-customer-applications
- https://help.tavily.com/articles/1612400809-storing-caching-retaining-output
- https://help.tavily.com/articles/4716869118-attribution-third-party-content-rights
- https://tavilyai.mintlify.app/documentation/api-reference/endpoint/search

## Operational limitations

A missing API key returns a warning and no results. Search coverage and ranking depend on the provider's index. Search results may be organizations, articles, or irrelevant pages rather than people; Auracle must label them as possible leads and independently review them. The connector does not promise complete coverage of the public internet.
