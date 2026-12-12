# Search chunk record and MCP search result

**Status:** current. **Owner:** [search and citations](../architecture/search-and-citations.md).

These types are the output of the search profile and of the MCP `search` tool. The Indexer conformance class tests the search chunk records ([implementation](../architecture/implementation.md)).

## Search chunk record

Each search chunk has exactly one anchor.

```ts
interface SearchChunk {
  doc: string;            // path relative to the collection root
  ord: number;            // order in the document, from 0
  kind: "meta" | "section" | "dataset" | "chart" | "mermaid" | "image" | "extension";
  anchor: string;         // fragment without "#": an id, a slug, or an id with ":~:tavola-row=51-100"
  anchorSource: "id" | "slug";
  slug?: string;          // the heading slug of a section chunk, also when the anchor is an explicit id
  headingPath: string[];
  byteStart: number;      // source range in UTF-8 bytes; byteEnd is exclusive
  byteEnd: number;
  lineStart: number;      // from 1
  lineEnd: number;
  context: string;        // the context line
  text: string;           // the index text; every quote is a substring of it
  hash: string;           // "sha256:" + the first 16 hex digits of SHA-256(context + "\n" + text)
}
```

## MCP `search` result

This result is for a query over a folder that holds [the example file](../architecture/examples/quarterly-review.tavola.md). Each MCP tool returns `structuredContent` that matches its `outputSchema`. It also returns a short text form for clients with no structured output. The provenance envelope that wraps each result is in [security](../architecture/security.md). The values of `score` and `model` show the form only.

```json
{
  "query": "did revenue grow every quarter",
  "mode": "hybrid",
  "model": "default",
  "results": [
    {
      "rank": 1,
      "score": 0.0328,
      "document": { "path": "reports/quarterly-review.tavola.md", "title": "Q4 2026 quarterly review", "date": "2026-12-11" },
      "kind": "section",
      "anchor": "revenue",
      "link": "reports/quarterly-review.tavola.md#revenue:~:text=Revenue%20rose%20in%20each%20quarter%20of%202026.",
      "headingPath": ["Q4 2026 quarterly review", "Revenue grew 12% in Q4"],
      "quote": "Revenue rose in each quarter of 2026.",
      "lines": [36, 41],
      "citation": {
        "@context": "http://www.w3.org/ns/anno.jsonld",
        "type": "SpecificResource",
        "source": "reports/quarterly-review.tavola.md",
        "selector": [
          {
            "type": "FragmentSelector",
            "conformsTo": "https://<domain>/spec/1.0/fragment",
            "value": "revenue",
            "refinedBy": {
              "type": "TextQuoteSelector",
              "exact": "Revenue rose in each quarter of 2026.",
              "prefix": "UD 387.5 million, 12% above Q3.\n",
              "suffix": " The Q4 increase was the largest"
            }
          }
        ],
        "tavola": {
          "link": "reports/quarterly-review.tavola.md#revenue:~:text=Revenue%20rose%20in%20each%20quarter%20of%202026.",
          "id": "revenue",
          "slug": "revenue-grew-12-in-q4",
          "targetKind": "section",
          "targetHash": "sha256:7a35d913965e3af2",
          "docUpdated": "2026-12-11"
        }
      }
    }
  ]
}
```

The [citation object](citation.md) gives the rules for the `citation` member.
