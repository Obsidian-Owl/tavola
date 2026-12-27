# Tavola v1 architecture

> **Summary**
> - **What:** the overview of the Tavola v1 architecture: the 15 key decisions, the system context and the format layers.
> - **Who:** everyone who builds, reviews or writes Tavola tools, and agents that need the design in one read.
> - **Decision:** Tavola is Markdown with the Tavola layer: front matter, heading ids, view markers and rich blocks. The reader's browser renders the file natively. Nothing in the file can run.

**Status:** current. **Read next:** [documentation index](../README.md#route-by-topic), [decision register](decision-register.md), [glossary](../glossary.md).

## 1. What Tavola is

A Tavola v1 file is Markdown with the Tavola layer: front matter, heading ids, view markers and rich blocks, three of them built in. The browser is the main place where a reader sees a file. The reader's browser receives the source file and renders it with the Tavola renderer. Nothing in the file can run. Third-party drawing engines run only in sandboxed frames. They return a scene, or a PNG for a diagram, never HTML or SVG that the page runs.

One file gives a doc view, a deck view, a tagged PDF and the search chunks of the indexer. One TypeScript core, `@tavola/core`, does all text work. Go and Python call it through one native binary. A conformance suite tests every implementation.

The [requirements](../requirements.md#v1-scope) set the v1 scope:

| Scope | Content |
|---|---|
| In v1 | Markdown-compatible text, charts, data tables and diagrams; layout blocks (U68); doc and deck views; no network access by default; sandboxed extensions; optional signatures; PDF export only. |
| Out of scope | PowerPoint and Word export (U2). No office suite shapes the format. |
| Later | Tabs and the other reserved blocks that U68 leaves out. |

## 2. The 15 key decisions

The [decision register](decision-register.md) holds the full statement and status of each id. Confidence is the grade, High or Medium, of the evidence for the main ids.

| # | Decision | Main ids | Topic file | Confidence |
|---|---|---|---|---|
| K1 | Render natively in the browser. A pre-render with the same renderer is only a cache. No converter, no HTML export. | BRW-01, PPT-02 | [browser](browser.md#2-native-rendering) | High |
| K2 | Use CommonMark, four GFM extensions, GitHub footnotes and the five GitHub alerts as v1 callouts, at the versions in [pins](pins.md#3-standards). | SYN-01 | [format](format.md#2-base-syntax) | High |
| K3 | Put only the block name on the fence line. Put the id and the parameters in a typed YAML body. | SYN-02, SYN-04, SYN-05 | [format](format.md#4-rich-blocks) | High |
| K4 | Ship three built-in blocks: `chart` (six types, locked Vega-Lite), `dataset` (typed CSV) and `mermaid` (a subset). U68 adds layout blocks, which arrange content and show no data. | CMP-02, CMP-06, CMP-11 | [components](components.md#1-how-a-block-becomes-a-view) | Medium |
| K5 | Give headings `<!-- id: x -->` ids, keep GitHub slugs as aliases, and cite with id, slug and a text directive quote. | SYN-06, AGT-10, AGT-11 | [format §7](format.md#7-ids), [search-and-citations §4](search-and-citations.md#4-citations) | Medium |
| K6 | Start with YAML front matter. Require `tavola`, `title`, `description` and `date`. Mark the format version with the [version line](packaging.md#4-versions). | SYN-07, PKG-06 | [format](format.md#6-front-matter) | High |
| K7 | Never output raw HTML. Map four inline tags. Show each hidden carrier in the viewer and in the agent view as the [hidden-content table](security.md#8-hidden-content-and-agent-input) says. The five invisible characters show only when the reader turns on "Show hidden content". | SYN-08, SEC-04, SEC-16 | [security](security.md#8-hidden-content-and-agent-input) | High |
| K8 | Make slides from slide-level headings (level 2 by default) and notes from paragraphs. Mark exceptions with markers. Export only tagged PDF. | VIE-01 to VIE-04, VIE-15 | [views-and-deck §2](views-and-deck.md#2-slide-boundaries), [§3](views-and-deck.md#3-default-placement), [§4](views-and-deck.md#4-view-markers) | Medium |
| K9 | Style every page from one DTCG theme file. Allow no author CSS. | VIE-10, VIE-14 | [themes-and-pdf](themes-and-pdf.md#2-theme-file) | High |
| K10 | Build the page with DOM calls only. Run each drawing engine in a sandboxed frame. Draw its output only from a checked scene, or a PNG for a diagram ([components §5](components.md#5-the-mermaid-block)). | SEC-03, BRW-02, SEC-12, SEC-13 | [browser](browser.md#3-rules-that-the-renderer-applies) | Medium |
| K11 | Fetch only a declared data source that the reader or the organisation approves. Ship lockable policy rules. Publish the safety claim. | SEC-07, SEC-08, SEC-19 | [data-policy](data-policy.md#6-organisation-policy), [security §2](security.md#2-the-safety-claim) | Medium |
| K12 | Run extensions as WebAssembly core modules with zero imports. Pin each module by SHA-256. Accept only an inert scene. | CMP-14, CMP-15, SEC-09, PKG-11 | [components](components.md#10-extensions) | High |
| K13 | Name files `.tavola.md`, mark them with the [version line](packaging.md#4-versions), use `MAJOR.MINOR` versions, and put assets in one final comment. | PKG-01, PKG-04, PKG-06, PKG-07 | [packaging](packaging.md#1-file-layout) | High |
| K14 | Make signatures optional and separate from safety. Ship one minimal scheme on line 2 in v1. | SEC-14, SEC-15 | [security](security.md#9-signature) | Medium |
| K15 | Build one TypeScript core, `@tavola/core`, for every tool. Ship an Agent Skill, LSP and SARIF output, a search profile and an MCP server. | PKG-18, AGT-01, AGT-08, AGT-13 | [implementation](implementation.md#2-one-core), [validator §7](validator.md#7-agent-skill), [search-and-citations §6](search-and-citations.md#6-mcp-server) | Medium |

## 3. Principles

The [requirements](../requirements.md#v1-scope) define five principles. Each one sets a constraint on the architecture.

| # | Principle | Effect on the architecture |
|---|---|---|
| P1 | Safe by construction | The file is data. No path goes from file text to script, CSS or a network request. |
| P2 | Plain text first | Each Tavola construct is valid CommonMark. A file stays readable in an editor and on GitHub. |
| P3 | Agents are first-class users | Agents write three built-in blocks, the layout blocks (U68) and the view markers. They check the file with the validator that every viewer uses, and cite exact passages. |
| P4 | One source, many views | The doc view, the deck view, the PDF and the search chunks come from one parse of one file. |
| P5 | Browser first | The browser renders the source file. HTML is never an export. |

## 4. System context and format

### 4.1 System context

People and agents write the file. Each program that reads it uses the same core.

```mermaid
flowchart LR
  accTitle: System context of a Tavola file
  accDescr: Authors and agents write one file. The renderer, the pre-render, the indexer and the validator read it. The renderer uses the organisation policy and the installed extensions. It gets a declared data source only after approval.
  AU["Author in an editor (LSP)"] --> F["report.tavola.md"]
  WA["Agent author (Agent Skill)"] --> F
  F --> R["Renderer in the reader's browser"]
  F --> PR["Pre-render (same renderer, headless Chrome for Testing)"]
  PR --> SITE["Static site page"]
  R --> RD["Reader: doc view, deck view"]
  R --> PDF["Tagged PDF"]
  F --> IX["Reference indexer and MCP server"]
  IX --> RA["Retrieval agent (agent view)"]
  F --> VA["Validator: CLI, CI, SARIF"]
  POL["Organisation policy"] --> R
  EXT["Installed extensions (pinned Wasm)"] --> R
  SRC["Declared data source"] -.->|"only after approval"| R
```

Only the renderer can reach a data source, and only after approval. The core, the pre-render, the indexer and the validator never fetch. The renderer runs in the reader's browser in embedded mode and standalone mode. In pre-rendered mode, it runs at build time and the page has no script. [Browser §4](browser.md#4-browser-modes-and-restricted-mode) gives the policy of each browser mode.

### 4.2 Format layers

Each format layer stays useful when the format layers with a higher number are absent. [Packaging §1](packaging.md#1-file-layout) shows what each one looks like without a Tavola viewer, and the order of the file regions.

| Format layer | Bytes in the file |
|---|---|
| 1 Markdown base | The whole body |
| 2 Tavola syntax | Fence names, YAML bodies, `> [!slide]` markers |
| 3 Rich blocks | `chart`, `dataset`, `mermaid` bodies |
| 4 Metadata: front matter | `---` to `---` at the top |
| 4 Metadata: heading ids | `<!-- id: x -->` |
| 5 Assets | `<!-- tavola-assets` to `-->` |
| 6 Signature | Line 2, a YAML comment |

### 4.3 The life of one file

This table follows the [example file](examples/quarterly-review.tavola.md).

| Step | What happens |
|---|---|
| 1. An agent writes it | The agent uses the Agent Skill. `tavola check --format agent` reports each error with its fix. |
| 2. A person edits it | The editor shows the same diagnostics through the LSP. The person adds a `> [!slide]` marker. |
| 3. Someone sends it by email or chat | Any text editor shows readable text. The standalone viewer opens it offline. |
| 4. A browser renders it | Drawing engines run in sandboxed frames and return scenes. The renderer checks and draws each scene. |
| 5. A team publishes it | The pre-render holds the source link and its hash. The publish action fails when the recorded hash does not match the source. |
| 6. An agent cites it | The indexer gives the agent view of a passage, its anchor and a citation object. |

The file never runs code, fetches a resource or changes the viewer.

## 5. Where to find each topic

The [documentation index](../README.md#route-by-topic) is the one route table: it links the section that answers each common question, and each record. The [roadmap](roadmap.md#1-milestones) gives the plan, from M0 to v1.0 and v1.1.

## 6. Read next

- To learn the syntax, read [format](format.md), then the [example file](examples/quarterly-review.tavola.md).
- To review safety, read [security](security.md), then [browser](browser.md).
- To build a tool, read [implementation](implementation.md), then [engineering](engineering.md) and [pins](pins.md#1-what-this-file-holds).
- To find the status of a decision, read the [decision register](decision-register.md).
