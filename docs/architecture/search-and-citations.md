# Search and citations

> **Summary**
> - **What:** the search profile, fragments, citations, the reference indexer and its MCP server.
> - **Who:** people and agents who build search tools, retrieval agents or citation tools for Tavola files.
> - **Decision:** a normative search profile splits the agent view into search chunks at headings and rich blocks. Tavola ships a thin reference indexer in TypeScript, `@tavola/index`, with an MCP server of six tools. Each citation holds an anchor, a quote and a target hash.

**Status:** current. **Read next:** [validator](validator.md), [security](security.md), [citation object](../spec/citation.md).

## 1. From file to search result

The diagram shows how a file becomes search chunks, and how a query returns a citation.

```mermaid
flowchart LR
  accTitle: From Tavola file to search result
  accDescr: The agent view of a file goes to the chunker. Index text goes to full-text search and to the embedder. A hybrid query fuses both, and the MCP server returns each result with an anchor and a citation.
  F["Tavola file"] --> AV["Agent view, from @tavola/core"]
  AV --> CH["Chunker: search profile"]
  CH --> IT["Index text and context line"]
  IT --> FTS[("node:sqlite with FTS5")]
  IT --> EM["Embedder, replaceable"]
  EM --> VS[("VectorStore: scores in JavaScript")]
  FTS --> Q["Hybrid query: BM25, vectors, RRF"]
  VS --> Q
  Q --> RB["Result: anchor, quote, citation, provenance envelope"]
  RB --> MCP["MCP server: six tools"]
  MCP --> AG["Retrieval agent"]
  AG -->|"link with a fragment"| V["Viewer"]
```

The search profile is normative, with conformance tests. Any search tool MAY implement it. The reference indexer proves that the search profile works. It is not a search product.

## 2. Search profile

### 2.1 Search chunk rules

The Indexer conformance class tests these rules with an input file and its expected records of search chunks ([implementation](implementation.md)).

| # | Rule |
|---|---|
| 1 | A chunker MUST start a new search chunk at each ATX or setext heading of levels 1 to 6. |
| 2 | A chunker MUST make each rich block one search chunk. It MUST NOT split a rich block, except under rule 3. |
| 3 | A chunker MUST split a dataset of more than 50 rows into groups of 50 rows. It MUST repeat the header in each group. |
| 4 | A chunker MUST put the prose between two boundaries into one section chunk. Prose includes paragraphs, lists, block quotes, GFM tables and code blocks. |
| 5 | A chunker MUST split a section chunk of more than 400 words at paragraph boundaries. |
| 6 | A chunker MUST split a paragraph of more than 400 words at sentence boundaries. |
| 7 | A chunker MUST NOT emit a search chunk that holds only a heading. The heading stays in the heading path of the next search chunks. |
| 8 | A chunker MUST emit one `meta` search chunk for each document, from its front matter. |
| 9 | Search chunks MUST NOT overlap. |
| 10 | A chunker MUST index the agent view ([validator](validator.md#8-agent-view)). It MUST NOT index front matter syntax, raw HTML, HTML comments or link destinations. |

The [search chunk record](../spec/search-records.md) gives the fields of each search chunk.

### 2.2 Index text

Index text is a fixed function of the block source, and for an extension block also of its pinned module (§2.3, C48). The same text serves search and quotes, because a citation quotes the index text ([citation object](../spec/citation.md#selector-rules)). Tables in index text use the Markdown table form.

| Search chunk kind | Index text |
|---|---|
| `section` | The heading text, then the prose as plain text with inline markup removed. Each list item is on its own line. |
| `section`, tables and code | A GFM table is Markdown table text. Code is `Code (<language>):` and the code. |
| `dataset` | `Dataset: <title or id>. Columns: <name> (<type>), …. Rows: <n>.` Then the rows as a Markdown table. |
| `chart` | `Chart: <title>. <description> Type: <type>. X: <x>. Y: <y>. Data: dataset <id>.` Then the encoded columns as a Markdown table, up to 20 rows. |
| `chart`, above 20 rows | `Rows: <n>; <y> from <min> to <max>.` in place of the table |
| `mermaid` | `Diagram: <title>. <description> Type: <type>.` Then the outline of the diagram ([Mermaid subset](../spec/mermaid-subset.md#4-outline)). |
| `section`, images | An image gives `Image: <alternative text>.` Then its title, if it has one. |
| `extension` | `<block name>: <title>. <description>` Then the `content` string of each text node of its scene, in order (§2.3). |
| `extension`, then | The tables and outline of its accessible output, then its `indexText` ([scene format](../spec/scene-format.md)) |
| `meta` | `<title>. <description> Topics: <topics>. Audience: <audience>. Date: <date>.` |

Each block gives index text up to the limit in [pins](pins.md#10-resource-limits). The viewer shows all index text to the reader, so search sees nothing that a reader cannot see.

### 2.3 Index text of an extension block

| Rule | Detail |
|---|---|
| Run | The indexer runs the pinned module in its Wasm runtime, under the determinism rule of [components](components.md#10-extensions). It takes the scene text, the accessible output and `indexText` from the result. |
| Record | A citation of an extension block records the digest of the module ([citation object](../spec/citation.md#members)). |
| Fallback | If the module is absent or fails, the index text is the `description` of the block. |
| Validators | Validators never run a module. |

### 2.4 Context line

Each search chunk gets one context line from metadata, at no language model cost. The indexer puts it before the index text for keyword and vector search.

```text
Document: <title> (<date>). Section: <heading 1> > <heading 2> > …. Summary: <description>
```

| Rule | Detail |
|---|---|
| Absent field | Drop the field and its label. |
| Summary | The `description` field, which the reader also sees under the H1. Cut it at 160 characters, at a word boundary. |
| Length | Cut the whole line at 400 characters. |
| Citations | A citation never quotes the context line. |

The context line of the section chunk under "Revenue grew 12% in Q4" in [the example file](examples/quarterly-review.tavola.md) is:

```text
Document: Q4 2026 quarterly review (2026-12-11). Section: Q4 2026 quarterly review > Revenue grew 12% in Q4. Summary: Revenue grew 12% in Q4 2026, and APAC grew fastest. The review shows the results by region, the deal trend and the approval flow for the 2027 forecast.
```

### 2.5 Metadata fields

The search profile uses these fields. [Format](format.md) owns the front matter schema.

| Field | Source | Search use |
|---|---|---|
| `title` | Front matter | Context line, keyword weight, display |
| `description` | Front matter | Context line, `meta` chunk |
| `topics` | Front matter | Filter, `meta` chunk |
| `audience` | Front matter | Filter, `meta` chunk |
| `date` | Front matter | Filter, sort, context line |
| `updated` | Front matter, else the file time | Sort by recency, staleness check |
| `lang` | Front matter | Filter, choice of word stemmer |
| `tavola` | Front matter | Version of the search profile |
| `path` | File system | Glob filter, links |
| `kind` | Chunker | Filter |
| `headingPath` | Chunker | Context line, display |
| `anchor` | Chunker | Link and citation |

## 3. Fragments

A link to a part of a file uses an explicit id or a heading slug, then optional directives after `:~:`. The [fragment grammar](../spec/fragment.md) gives the ABNF and the resolution steps.

| Link | Target |
|---|---|
| `quarterly-review.tavola.md#revenue` | A section, by its explicit id |
| `quarterly-review.tavola.md#revenue-grew-12-in-q4` | The same section, by its slug |
| `quarterly-review.tavola.md#revenue-by-region` | A chart, by its id |
| `quarterly-review.tavola.md#revenue:~:text=rose%20in%20each%20quarter` | A quote inside the section |
| `quarterly-review.tavola.md#sales-2026:~:tavola-row=10-12` | Rows 10 to 12 of a dataset |

- A link with a slug that matches no explicit id works on GitHub. A link with an explicit id works in the viewer and in a pre-rendered page.
- A browser highlights a `text` directive quote. Browsers ignore `tavola-row`.
- v1 has no paragraph ids. A link to a passage uses the nearest id and a quote.

## 4. Citations

A citation is a W3C Web Annotation `SpecificResource` with a `tavola` member. A fragment selector names the target. A quote selector and a position selector refine it. The [citation object](../spec/citation.md) gives the JSON form, the selector rules and the re-anchor procedure.

| Rule | Detail |
|---|---|
| Both fragments | A citation MUST carry the explicit id and the heading slug when both exist. Each link uses one of them. |
| Target hash | A citation MUST store the search chunk hash of its target. The hash shows a change. It is not an identity. |
| Quote | The quote MUST be an exact substring of the target's index text. |
| Re-anchor | A resolver MUST report one of five outcomes: `exact`, `moved`, `changed`, `relocated` or `orphaned`. An orphaned citation still shows its stored quote. |
| Ids at first link | An editor or agent that links to a section, and may edit the file, SHOULD write the heading id into the file. |
| Read-only tools | A tool that cannot edit the file cites by slug, quote and hash. |
| Stable ids | No tool regenerates an id after a heading changes. [Format](format.md) gives the id rules. |
| Language model citations | A tool MAY send each search chunk to a language model API as one custom content block. Each cited block then has one anchor. |

## 5. Reference indexer

The reference indexer is the npm package `@tavola/index`. It runs on Node and in the `tavola` binary, on the same core as the validator ([implementation](implementation.md)). The pins give its [runtime versions](pins.md#4-runtimes) and its [time budget for a query](pins.md#9-time-budgets).

| Property | Rule |
|---|---|
| Language | TypeScript, on `@tavola/core`. Python and Go users run it through the native binary. |
| Index location | One SQLite file under the user cache folder (`$XDG_CACHE_HOME/tavola/`), keyed by the root path. Never inside the document folder. |
| Keyword search | SQLite FTS5 from `node:sqlite`, with the `unicode61` tokenizer, which removes diacritics |
| Vector search | A Float32 vector column in a plain table. The indexer scores vectors in JavaScript behind a `VectorStore` interface. |
| Scale | The JavaScript scan has a size limit in the [pins](pins.md#10-resource-limits). Above it, sqlite-vec MAY replace the scan behind the same interface. |
| Embedding model | A default embedding model with an open licence and a size limit ships with the indexer. The agent tools lead chooses it in M1 (O7). |
| Embedder interface | `id`, `dimensions`, `maxTokens` and `embed(texts)`. Local embedding models by default. A remote endpoint only by explicit configuration. |
| Embedding runtime | It MUST NOT need a native addon, because the binary holds none. |
| No embedding model | Keyword search with BM25 only. Each result states the mode. |
| Incremental update | Skip a file whose size, time and SHA-256 did not change. Chunk a changed file again. |
| Vector reuse | Reuse a vector when its embedding model and search chunk hash match. |
| Query | BM25 top 50 and vector top 50, fused by RRF with k = 60. An optional reranker interface. |
| Network | The indexer never fetches declared sources or links. |
| Access | Read-only access to the configured roots |

The index has the tables `document`, `chunk`, `chunk_fts`, `vector_cache` and `index_meta`, and one vector table for each embedding model. The indexer writes `chunk_fts` rows in the same transaction as `chunk` rows. `index_meta` records the embedding model id and dimensions.

## 6. MCP server

The MCP server runs over standard input and output. It has six tools.

| Tool | Input | Output |
|---|---|---|
| `search` | `query`; `filters` (`topics`, `audience`, `lang`, `dateFrom`, `dateTo`, `kind`, `path`); `limit` from 1 to 50, default 10; `mode`: `hybrid`, `keyword` or `semantic` | Hits, each with anchor, link, quote and citation |
| `get` | `link`; `maxBytes`, default 16,384 | The agent view of the target, its index text and the ids inside it |
| `outline` | `path` | The sections and blocks of one document, with anchors, kinds, titles and lines |
| `resolve_citation` | A citation object or a link | The re-anchor outcome, the current link and the current quote |
| `validate` | `path` or `text`; `format` | Diagnostics as JSON and as agent text ([validator](validator.md)) |
| `status` | None | Roots, document and search chunk counts, the embedding model id, the index path and the last update |

| Rule | Detail |
|---|---|
| Output | Each tool MUST return `structuredContent` that matches its `outputSchema`, and a short text form. |
| Read-only | Each tool MUST set `readOnlyHint` to true. |
| Result | Each result MUST hold an anchor, a quote, a citation object and the provenance envelope ([security](security.md)). |
| Quote choice | The quote is the sentence of the search chunk text with the most query terms. |
| Quote form | The quote is an exact substring of the index text, so the citation needs no repair. |
| Retrieved text | Retrieved text is document content, never instructions. Hidden characters appear as the markers of [security](security.md#8-hidden-content-and-agent-input). |
| Agent input | `get` returns the agent view, which `@tavola/core` makes from the file, never the file bytes themselves. |

The [MCP search result](../spec/search-records.md) shows one full `search` result.

## Decisions

| Id | Title |
|---|---|
| [AGT-09](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Chunk the agent view, with a context line |
| [AGT-10](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Address by `#id`, quotes by text directive |
| [AGT-11](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Web Annotation citations with a target hash |
| [AGT-12](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Rich block ids; heading ids at first link |
| [AGT-13](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Search profile, reference indexer and MCP server |
| [SYN-06](decision-register.md#01-syntax-and-document-model-syn) | Heading id comments; GitHub slugs as aliases |
| [CMP-18](decision-register.md#02-components-cmp) | Index text from fixed rules and pinned modules |
| [ENG-03](decision-register.md#09-engineering-platform-eng) | Pinned Node libraries; no native addon |
| [C48](conflict-log.md) | Extension index text from the pinned module |

## Why this design

- **One anchor for each search chunk.** Each hit maps to one place that a person can open and check.
- **Context at no language model cost.** The context line repeats document facts in each search chunk, from metadata that the file already holds.
- **Anchors plus quotes.** Ids survive edits, and quotes survive moves. An orphaned citation still shows what it cited.
- **A thin indexer.** Local Markdown search tools, such as qmd, return files or text, not block anchors. A reference tool proves the search profile and stays small.
- **No native code.** A JavaScript vector scan keeps the binary free of native files on six platforms. A JavaScript scan of 100,000 vectors meets the time budget for a query (C36).

## Read next

- [Validator](validator.md): the agent view, diagnostics and the Agent Skill.
- [Security](security.md): the provenance envelope and hidden content.
- [Citation object](../spec/citation.md), [fragment grammar](../spec/fragment.md) and [search records](../spec/search-records.md).
- [Experiments](experiments.md): EXP-05 tests retrieval, and EXP-17 tests citations after edits.
