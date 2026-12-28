# Wikidata discovery connector

Auracle's first enabled external discovery source is Wikidata.

## Why this source

Wikidata's structured data is released under CC0 and its official data-access guidance permits reuse. The connector uses the public Wikidata entity search API to resolve an occupation/capability, then makes a narrowly scoped SPARQL query for human records with that occupation.

Official references:

- https://www.wikidata.org/wiki/Wikidata:Data_access
- https://www.wikidata.org/wiki/Wikidata:Licensing
- https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service

## Runtime configuration

Set this server-side environment variable:

```env
AURACLE_CONTACT_EMAIL=operations@example.com
```

Use a monitored Auracle contact address, not the example value. The connector will fail closed and make no network requests when this variable is absent. It is used in the HTTP User-Agent so Wikimedia operators have a contact route.

No API key is required.

## What it returns

- Wikidata item ID and canonical source URL
- Public display name and short description, when present
- Occupation recorded in the item
- Official website link, when the record contains one
- Source attribution and retrieval timestamp

The connector does not infer a person's email address or phone number. A listed website is not treated as permission to contact; its contact permission remains unknown.

## Important limitations

Wikidata is a structured knowledge graph, not a complete professional directory. Coverage is uneven, and occupation labels can be broad or outdated. Identity confidence is deliberately low. Auracle must show the source and evidence and users should independently verify a result before relying on it.

The connector returns data to the current discovery response only. It does not write external people into Auracle's member tables or persistent profile database. Public data licensing does not remove privacy, publicity, accuracy, or correction considerations. Production UI should provide a way to report inaccurate records and request review/removal.

The connector uses the public Wikidata APIs with a descriptive User-Agent, bounded result counts, and request timeouts. Do not add continuous polling or broad high-volume scans.
