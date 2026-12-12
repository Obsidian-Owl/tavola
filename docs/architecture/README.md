# Tavola v1 architecture

> **Summary**
> - **What:** the overview of the Tavola v1 architecture: the 15 key decisions, the system context, the format layers and a map of the topic files.
> - **Who:** everyone who builds, reviews or writes Tavola tools, and agents that need the design in one read.
> - **Decision:** Tavola is Markdown with a typed layer of front matter, heading ids, view markers and rich blocks. The reader's browser renders the source file natively. Nothing in the file can run.

**Status:** current. **Read next:** [topic map](#5-topic-map), [decision register](decision-register.md), [glossary](../glossary.md).

This file, the topic files and `docs/spec/` are the design.

## 1. What Tavola is

Tavola v1 is a Markdown file with a typed layer on top: front matter, heading ids, view markers and three built-in rich blocks. The browser is the primary display surface. The reader's browser receives the source file and renders it with the Tavola renderer. Nothing in the file can run. Third-party drawing engines run only in sandboxed frames. They return a scene, never HTML or SVG that the page runs.

One file gives a doc view, a deck view, a tagged PDF and a search index. One TypeScript core, `@tavola/core`, does all text work. Go and Python call it through one native binary. A conformance suite governs every implementation.

The [requirements](../requirements.md) set the v1 scope:

| Scope | Content |
|---|---|
| In v1 | Markdown-compatible text, charts, data tables and diagrams; doc and deck views; no network access by default; sandboxed extensions; optional signatures; PDF export only. |
| Out of scope | PowerPoint and Word export (U2). No office suite shapes the format. |
| Later | Richer layout blocks, such as grid blocks, cards, titled callouts, tabs and KPI tiles. |

Why no PowerPoint: a PowerPoint export would constrain the format, and no format decision comes from an office suite (U2). v1 has no PowerPoint export (PPT-01), and PPT-04 replaces each PowerPoint-derived decision.

## 2. The 15 key decisions

The [decision register](decision-register.md) holds the full statement and status of each id. Confidence is the grade, High or Medium, of the evidence for the main ids.

| # | Decision | Main ids | Topic file | Confidence |
|---|---|---|---|---|
| K1 | Render natively in the browser. A pre-render with the same renderer is only a cache. No converter, no HTML export. | BRW-01, PPT-02 | [browser](browser.md#2-native-rendering) | High |
| K2 | Use CommonMark, four GFM extensions, GitHub footnotes and the five GitHub alerts as v1 callouts, at the versions in [pins](pins.md#3-standards). | SYN-01 | [format](format.md#2-base-syntax) | High |
| K3 | Put only the block name on the fence line. Put the id and the parameters in a typed YAML body. | SYN-02, SYN-04, SYN-05 | [format](format.md#4-rich-blocks) | High |
| K4 | Ship three built-in blocks: `chart` (six types, locked Vega-Lite), `dataset` (typed CSV) and `mermaid` (a subset). | CMP-02, CMP-06, CMP-11 | [components](components.md#1-how-a-block-becomes-a-view) | Medium |
| K5 | Give headings `<!-- id: x -->` ids, keep GitHub slugs as aliases, and cite with id, slug and a text directive quote. | SYN-06, AGT-10, AGT-11 | [format §7](format.md#7-ids), [search-and-citations §4](search-and-citations.md#4-citations) | Medium |
| K6 | Start with YAML front matter. Require `tavola`, `title`, `description` and `date`. Read the version from the raw line. | SYN-07, PKG-06 | [format](format.md#6-front-matter) | High |
| K7 | Never output raw HTML. Map four inline tags. Mark each hidden carrier, invisible characters on request, with a label for agents. | SYN-08, SEC-04, SEC-16 | [security](security.md#8-hidden-content-and-agent-input) | High |
| K8 | Make slides from level 2 headings and notes from paragraphs. Mark exceptions with markers. Export only tagged PDF. | VIE-01 to VIE-04, VIE-15 | [views-and-deck §2](views-and-deck.md#2-slide-boundaries), [§3](views-and-deck.md#3-default-placement), [§4](views-and-deck.md#4-view-markers) | Medium |
| K9 | Style every page from one DTCG theme file. Allow no author CSS. | VIE-10, VIE-14 | [themes-and-pdf](themes-and-pdf.md#2-theme-file) | High |
| K10 | Build the page with DOM calls only. Run each drawing engine in a sandboxed frame. Draw its output only from a checked scene. | SEC-03, BRW-02, SEC-12, SEC-13 | [browser](browser.md#3-rules-that-the-renderer-enforces) | Medium |
| K11 | Fetch only a declared source that the reader or the organisation approves. Ship lockable policy rules. Publish the safety claim. | SEC-07, SEC-08, SEC-19 | [data-policy](data-policy.md#6-organisation-policy), [security §2](security.md#2-the-safety-claim) | Medium |
| K12 | Run extensions as WebAssembly core modules with zero imports. Pin each module by SHA-256. Accept only an inert scene. | CMP-14, CMP-15, SEC-09, PKG-11 | [components](components.md#10-extensions) | High |
| K13 | Name files `.tavola.md`, mark them with `tavola: "1.0"`, use `MAJOR.MINOR` versions, and put assets in one final comment. | PKG-01, PKG-04, PKG-06, PKG-07 | [packaging](packaging.md#1-the-file) | High |
| K14 | Make signatures optional and separate from safety. Ship one minimal scheme on line 2 in v1. | SEC-14, SEC-15 | [security](security.md#9-signature) | Medium |
| K15 | Build one TypeScript core, `@tavola/core`, for every tool. Ship an Agent Skill, LSP and SARIF output, a search profile and an MCP server. | PKG-18, AGT-01, AGT-08, AGT-13 | [implementation](implementation.md#2-one-core), [validator §7](validator.md#7-agent-skill), [search-and-citations §6](search-and-citations.md#6-mcp-server) | Medium |

## 3. Principles

The [requirements](../requirements.md) define five principles. Each one sets a constraint on the architecture.

| # | Principle | Effect on the architecture |
|---|---|---|
| P1 | Safe by construction | The file is data. No path goes from file text to script, CSS or a network request. |
| P2 | Plain text first | Each Tavola construct is valid CommonMark. A file stays readable in an editor and on GitHub. |
| P3 | Agents are first-class users | Agents write three built-in blocks and the view markers, check it with the validator that every viewer uses, and cite exact passages. |
| P4 | One source, many views | The doc view, the deck view, the PDF and the search index come from one parse of one file. |
| P5 | Browser first | The browser renders the source file. HTML is never an export. |

## 4. System context and format

### 4.1 System context

People and agents write the source file. Each consumer reads it through the same core.

```mermaid
flowchart LR
  accTitle: System context of a Tavola file
  accDescr: Authors and agents write one file. The renderer, the pre-render, the indexer and the validator read it. Policy and extensions feed the renderer, and a declared source reaches it only after approval.
  AU["Author in an editor (LSP)"] --> F["report.tavola.md"]
  WA["Writing agent (Agent Skill)"] --> F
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

Only the renderer can reach a data source, and only after approval. The core, the pre-render, the indexer and the validator never fetch. The browser runs the renderer in one of three browser modes: embedded mode, standalone mode or pre-rendered mode. [Browser](browser.md) gives the policy of each mode.

### 4.2 Format layers

Each layer stays useful when the layer above it is absent.

| Layer | Bytes in the file | Without a Tavola viewer |
|---|---|---|
| 1 Markdown base | The whole body | Normal Markdown display |
| 2 Tavola layer | Fence names, YAML bodies, `> [!slide]` markers | Code blocks and block quotes with readable text |
| 3 Rich blocks | `chart`, `dataset`, `mermaid` bodies | YAML code; GitHub draws Mermaid |
| 4 Metadata: front matter | `---` to `---` at the top | [Packaging §1](packaging.md#1-the-file) |
| 4 Metadata: heading ids | `<!-- id: x -->` | Tools that keep HTML comments, such as GitHub, hide them. Tools that escape HTML show them as text. |
| 5 Assets | `<!-- tavola-assets` to `-->` | [Packaging §1](packaging.md#1-the-file) |
| 6 Signature | Line 2, a YAML comment | [Packaging §1](packaging.md#1-the-file) |

A file has three file regions in a fixed order: front matter (with the optional signature on line 2), body and asset section. [Packaging §1](packaging.md#1-the-file) shows the layout.

### 4.3 The life of one file

This walk-through follows the [example file](examples/quarterly-review.tavola.md).

| Step | What happens |
|---|---|
| 1. An agent writes it | The agent uses the Agent Skill. `tavola check --format agent` reports each error with its fix. |
| 2. A person edits it | The editor shows the same diagnostics through the LSP. The person adds a `> [!slide]` marker. |
| 3. The file travels | Any text editor shows readable text. The standalone viewer opens it offline. |
| 4. A browser renders it | Drawing engines run in sandboxed frames and return scenes. The renderer checks and draws each scene. |
| 5. A team publishes it | The pre-render holds the source link and its hash. The publish action fails when the recorded hash does not match the source. |
| 6. An agent cites it | The indexer gives the agent view of a passage, its anchor and a citation object. |

The file never runs code, fetches a resource or changes the viewer.

## 5. Topic map

Each topic file holds the complete current rules for one area. Open the one file that matches your question.

| Topic file | What it answers |
|---|---|
| [format](format.md) | [What is the syntax?](format.md#4-rich-blocks) Tavola mode, rich-block grammar, front matter, ids, raw HTML and the writer rules W01 to W21. |
| [packaging](packaging.md) | [What is the file?](packaging.md#1-the-file) Suffix, media type, asset section, versions, fallback, extension names and the manifest. |
| [components](components.md) | [How do `chart`, `dataset` and `mermaid` work?](components.md#1-how-a-block-becomes-a-view) Fallback, accessibility, index text and the extension contract. |
| [views-and-deck](views-and-deck.md) | [Where does a slide start?](views-and-deck.md#2-slide-boundaries) Doc and deck views, view markers, layouts, canvas and overflow. |
| [themes-and-pdf](themes-and-pdf.md) | [How do themes and the PDF export work?](themes-and-pdf.md#1-from-theme-file-to-page-and-pdf) Theme tokens, the theme file and the tagged PDF. |
| [browser](browser.md) | [How does a browser show a file?](browser.md#2-native-rendering) Native rendering, trust zones, the three browser modes, bundle chunks and interaction. |
| [security](security.md) | [Why is a file safe to open?](security.md#2-the-safety-claim) Trust boundaries, the safety claim, links, images, limits, hidden content and signatures. |
| [data-policy](data-policy.md) | [When can a file get external data?](data-policy.md#1-how-a-source-loads) Source declarations, fetch rules, reader consent and organisation policy. |
| [validator](validator.md) | [How is a file checked and fixed?](validator.md#1-stages) Stages, diagnostics, fixes, fence repair, the Agent Skill and the agent view. |
| [search-and-citations](search-and-citations.md) | [How do agents find and cite a passage?](search-and-citations.md#1-from-file-to-search-result) Search profile, fragments, citations, reference indexer and MCP server. |
| [implementation](implementation.md) | [What do implementers build?](implementation.md#1-core-runtimes-and-suite) One core, runtimes, packages, install steps, conformance classes and governance. |
| [engineering](engineering.md) | [How is the code built and released?](engineering.md#1-from-pull-request-to-release) Repository layout, test layers, pull request gates, CI, releases and supply chain. |
| [roadmap](roadmap.md) | [When does each part ship?](roadmap.md#1-milestones) Milestones M0 to M5, exit criteria and the main risks. |
| [pins](pins.md#1-what-this-file-holds) | [Which version, budget or limit applies?](pins.md#1-what-this-file-holds) The one table of pins, tools, budgets and resource limits. |
| [glossary](../glossary.md) | What does a term or an id prefix mean? |

The records and the reference hold one row for each id:

| Record | Content |
|---|---|
| [decision-register](decision-register.md) | Every decision id with its title and status, and the owner decisions U1 to U14 |
| [conflict-log](conflict-log.md) | Conflicts between sources and their resolutions |
| [experiments](experiments.md) | Validation experiments, with criteria and milestones |
| [open-items](open-items.md) | Open items, each with an owner role and a due milestone |
| [traceability](traceability.md) | Each requirement, mapped to its topic file, decisions and proof |
| [spec](../spec/README.md) | Grammars, schemas and registries, such as the [rule registry](../spec/rules.md) |

## 6. Read next

- To learn the syntax, read [format](format.md), then the [example file](examples/quarterly-review.tavola.md).
- To review safety, read [security](security.md), then [browser](browser.md).
- To build a tool, read [implementation](implementation.md), then [engineering](engineering.md) and [pins](pins.md#1-what-this-file-holds).
- To find the status of a decision, read the [decision register](decision-register.md).
