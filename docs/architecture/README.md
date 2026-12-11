# Tavola v1 architecture

Status: authoritative. Date: 11 December 2026. This document merges the eight analyses in [`analysis/`](analysis/) into one architecture. Where an analysis and this document differ, this document wins. The full list of decisions is in the [decision register](decision-register.md). A complete example file is in [`examples/quarterly-review.tavola.md`](examples/quarterly-review.tavola.md).

**Terms**

| Term | Meaning |
|---|---|
| Source file | A `.tavola.md` file. It is the object that people send, store, sign and cite. |
| Renderer | The Tavola browser code, `@tavola/view`. It turns a source file into the doc view or the deck view. |
| Engine | A third-party library that draws one kind of visual: Vega, Vega-Lite or Mermaid. |
| Core | `@tavola/core`, the TypeScript code that splits, parses, validates and fixes a file. |
| Rich block | A fenced code block whose info string is a Tavola block name, such as `chart`. |
| Pre-render | Static HTML that the renderer itself writes at build time. It is a cache, not an export. |
| M1, M2, M3 | The three browser modes: embedded in a third-party page, standalone viewer, pre-rendered page. |
| Analysis IDs | `SYN` (01), `CMP` (02), `VIE` (03), `SEC` (04), `AGT` (05), `PKG` (06), `PPT` (07), `BRW` (08). |
| Conflict IDs | `C01` to `C32`, in the [conflict resolution log](#6-conflict-resolution-log). |
| Experiment IDs | `EXP-01` to `EXP-20`, in [section 8](#8-risks-validation-experiments-and-roadmap). |

## 1. Summary

Tavola v1 is a Markdown file with a small typed layer on top. The browser is the primary display surface. The reader's browser receives the source file and renders it with the Tavola renderer. Nothing in the file can run. Third-party engines run only in sandboxed frames, and they return data or an image, never live markup.

The format has six layers. Each layer stays useful when the layer above it is absent:

1. CommonMark 0.31.2 with GitHub syntax. Any Markdown file is a valid Tavola document.
2. The Tavola layer: front matter, heading ids, view markers and rich blocks with typed YAML bodies.
3. Three core rich blocks: `chart`, `dataset` and `mermaid`. Extensions add dotted names, such as `acme.waterfall`.
4. Metadata for search and citation: 15 flat front matter fields and stable ids.
5. Assets: hashed base64 data in one HTML comment at the end of the file.
6. An optional signature on line 2, in the C2PA 2.4 Annex A.9 shape.

The same file gives a doc view, a deck view, a tagged PDF and a search index. One TypeScript core does all text work. The same core runs in the browser, in Node, and as WebAssembly in Go and Python. A conformance suite of JSON cases governs every implementation.

### 1.1 The 15 key decisions

| # | Decision | Main IDs | Confidence |
|---|---|---|---|
| K1 | **Render natively in the browser.** The reader's browser receives the `.tavola.md` file. Publishers MAY pre-render static HTML with the same renderer, as a cache. Tavola has no converter and no HTML export. | BRW-01, PPT-02 | High |
| K2 | Use CommonMark 0.31.2, four GFM extensions, GitHub footnotes and the five GitHub alerts as the base syntax. | SYN-01 | High |
| K3 | Write a rich block as a fenced block with only the block name on the fence line. Put the id and all parameters in a typed YAML body. | SYN-02, SYN-04, SYN-05 | High |
| K4 | Ship three core blocks: `chart` (six types, compiled to a locked Vega-Lite profile), `dataset` (typed CSV) and `mermaid` (a flowchart and sequence subset). | CMP-02, CMP-06, CMP-11 | Medium |
| K5 | Give headings ids as `<!-- id: x -->`, keep GitHub slugs as aliases, and cite passages with `#id` plus a text directive quote. | SYN-06, AGT-10, AGT-11 | Medium |
| K6 | Start the file with flat YAML front matter. Require `tavola`, `title` and `description`. Read the version from the raw line. | SYN-07, PKG-06 | High |
| K7 | Never output raw HTML. Show it as text, map four inline tags, and show other HTML comments as visible "Hidden comment" markers. | SYN-08, SEC-04, SEC-16 | High |
| K8 | Make slides from headings at level 2, continuation slides from thematic breaks, and speaker notes from paragraphs. Mark exceptions with `> [!slide]`-style markers. Export only tagged PDF. | VIE-01 to VIE-04, VIE-15 | Medium |
| K9 | Style every page from one DTCG 2025.10 theme file. Allow no author CSS. | VIE-10, VIE-14 | High |
| K10 | Build the page from the typed tree with DOM calls only. Run each engine in a sandboxed `srcdoc` frame with its own CSP. Show Mermaid output only as an `<img>`. | SEC-03, BRW-02, SEC-12, SEC-13 | Medium |
| K11 | Contact no server unless the reader or the organisation approves a source that the file declares. Publish three testable safety promises. | SEC-07, SEC-08, SEC-19 | Medium |
| K12 | Run extensions as WebAssembly modules with zero imports. Pin each one by SHA-256. Accept only an inert scene as output. | CMP-14, CMP-15, SEC-09, PKG-11 | High |
| K13 | Name files `.tavola.md`, mark them with `tavola: 1.0`, use `MAJOR.MINOR` versions, and put assets in one final hashed comment. | PKG-01, PKG-04, PKG-06, PKG-07 | High |
| K14 | Make signatures optional. Put one signature comment on line 2. A signature never changes what a file can do. | SEC-14, SEC-15 | Medium |
| K15 | Build one TypeScript core for the renderer, the validator and the reference indexer. Ship an Agent Skill, LSP and SARIF output, a search profile and an MCP server. | PKG-18, AGT-01, AGT-08, AGT-13 | Medium |

### 1.2 What changed in integration

| Change | Reason | Conflict |
|---|---|---|
| Engine frames use `srcdoc` with their own `<meta>` CSP by default. A separate renderer origin is an option. | Only `srcdoc` frames work offline and from `file:`. A local test blocked 7 of 7 leak channels. | C02 |
| Mermaid output shows only as `<img>` from a `blob:` URL. No display frames. | Measured in a local test; no Mermaid markup enters the page. | C03 |
| DOM ids carry the `tav-` prefix only in M1. M2 and M3 use the author id. | `#id` links then work in pages with no script. | C05 |
| Mermaid 12.4.1 with the dagre layout, pinned for each renderer release. | The diagram chunk is 261 KB, not 717 KB with ELK. | C06, C07 |
| The `dataset` block uses a YAML body with a `fields` map and a `csv` literal. WS1's `table` block is withdrawn. | WS2 owns the vocabulary. One JSON Schema covers the whole body. | C15 |
| The signature is a YAML comment on line 2, not after the assets. The `signature` front matter key is withdrawn. | C2PA A.9 requires the block inside front matter. | C10 |
| All PowerPoint and HTML-export text in the analyses is void. | User decisions 1 and 2. | C21, C22 |
## 2. Architecture drivers

### 2.1 Requirements

The [requirements](../requirements.md) define six users, 14 features in five groups, a v1 scope and five principles. Section 7 traces each item to decisions and experiments. The v1 scope has these parts:

- **In v1:** Markdown-compatible writing; charts and data tables; diagrams; doc and deck views of one file; no network access by default; sandboxed extensions. Documents render in browsers easily and securely. PDF is the only export.
- **Out of scope:** PowerPoint and Word export. No office suite may shape the format.
- **Later:** richer layout blocks, such as grids, cards, titled callouts, tabs and KPI tiles.

### 2.2 Principles

| # | Principle | What it means for the architecture |
|---|---|---|
| P1 | Safe by construction | The file is data. Richness comes only from trusted components in the renderer. No path exists from file text to script, CSS or a network request. |
| P2 | Plain text first | Each Tavola construct is valid CommonMark. A file stays readable in a text editor and on GitHub, and diffs well in Git. |
| P3 | Agents are first-class users | Agents write a small typed vocabulary, check it with the same validator that viewers use, and cite exact passages. |
| P4 | One source, many views | The doc view, the deck view, the PDF and the search index come from one parse of one file. |
| P5 | Browser first | The browser renders the source file directly. HTML is never an export. No format feature exists only to serve an export target (PPT-05). |

### 2.3 User decisions

These decisions override every analysis. The architecture keeps all of them.

| # | User decision | Where the architecture applies it |
|---|---|---|
| U1 | The format renders in browsers easily and securely. The browser is the primary display surface. HTML is never an export. | K1, K10; [§4.4](#44-browser-rendering); C01, C22 |
| U2 | PowerPoint and Word export are out of scope. No format decision comes from an office suite. Apply every change in PPT §7. | [§4.3](#43-views-and-themes); C21, C26, C27; decision register, PPT rows |
| U3 | Converter or native rendering: adopt BRW-01 unless it has a fault. | K1; [§4.4.1](#441-key-decision-native-rendering) |
| U4 | Themes are not limited to the 12 Office colour slots (brief §3.1). | VIE-10; C26 |
| U5 | Exports at launch: PDF only (requirements, closed question). | VIE-15; [§4.3](#43-views-and-themes) |

### 2.4 Quality attributes

The brief rates options against six criteria (C1 to C6). WS8 adds eight browser criteria (B1 to B8). The table gives the measurable target for each attribute in v1.

| Attribute | Target in v1 | Proof |
|---|---|---|
| C1 Safety | No DNS query or connection to a canary host from any engine frame, in each supported browser. No request without a reader click or approval. | EXP-03 leak matrix, 17 channels |
| C2 Markdown compatibility | The top 5 Markdown viewers show no id comment and no asset payload. | EXP-02 |
| C3 Agent reliability | 95% or more of agent files valid before repair; 99% or more after the repair procedure. | EXP-01 |
| C4 Experience | 80% of slides need no edit after an automatic conversion of a report. | EXP-09 |
| C5 Implementation cost | One TypeScript core; Go and Python embed it. The core parses a 50 KB file in 150 ms on a 2024 laptop. | EXP-06 |
| C6 Durability | Minor versions only add. Viewers show the previous major version for five years (PKG-07). | Conformance suite |
| B2 Size | First render loads only `view.js`, at most 120 KB gzip. | EXP-07, CI size check |
| B3 Offline | The standalone viewer file opens a local file and makes no request. | BRW-08 Standalone profile |
| B6 Accessibility | axe-core: zero serious issues. 8 of 10 data questions correct with a screen reader. | EXP-11 |
| B7 No JavaScript | A `static` pre-render shows headings, text, tables, chart titles and data. | BRW-08 Pre-render profile |
| B8 Agents and crawlers | Agents fetch the exact source bytes. Crawlers read all index text in a pre-render. | EXP-15 |

### 2.5 How the integration decided

The integration added no new design. For each conflict, it chose between the options that the analyses gave, by the rules at the start of [section 6](#6-conflict-resolution-log). The owner of a decision in the brief usually won. Measured evidence won over an estimate, for example in the size budgets and the frame form. Where no analysis covered a gap, the integration recorded an open item in [section 9.2](#92-open-items-for-the-workstreams).

The integration then removed every trace of the two exports that the user ruled out. The integration voids the PowerPoint text in WS2, WS4 and WS6, and it applies each change that the PowerPoint record lists. Text in WS3, WS4 and WS5 that calls HTML an export now means the pre-render of the same renderer.

Last, the integration checked the user's recommended browser decision, BRW-01, against each other analysis. It found two gates and no fault. The gates are the leak test in Firefox and WebKit (EXP-03) and the parser speed (EXP-06). Section 4.4.1 gives the check.

## 3. System context and format layers

### 3.1 System context

The source file is the centre of the system. People and agents write it. Each consumer reads the same bytes through the same core.

```mermaid
flowchart LR
  AU["Author in an editor (LSP)"] --> F["report.tavola.md"]
  WA["Writing agent (Agent Skill)"] --> F
  F --> R["Renderer in the reader's browser"]
  F --> PR["Pre-render (same renderer, headless Chromium)"]
  PR --> SITE["Static site page"]
  R --> RD["Reader: doc view, deck view"]
  R --> PDF["Tagged PDF"]
  F --> IX["Reference indexer and MCP server"]
  IX --> RA["Retrieval agent"]
  F --> VA["Validator: CLI, CI, SARIF"]
  POL["Organisation policy"] --> R
  EXT["Extension store (pinned Wasm)"] --> R
  SRC["Declared data source"] -.->|"only after approval"| R
```

The diagram shows one rule: only the renderer can reach a data source, and only after approval. The pre-render, the indexer and the validator never fetch.

### 3.2 Layered view of the format

```mermaid
flowchart TB
  L6["6 Signature: one line-2 comment, C2PA A.9 shape (optional)"]
  L5["5 Assets: one final hashed comment, base64 (optional)"]
  L4["4 Metadata: front matter, heading ids, block ids"]
  L3["3 Rich blocks: chart, dataset, mermaid, prefix.name extensions"]
  L2["2 Tavola layer: block grammar, Tavola YAML, view markers"]
  L1["1 Markdown base: CommonMark 0.31.2, GFM, footnotes, alerts"]
  L6 --- L5 --- L4 --- L3 --- L2 --- L1
```

| Layer | Bytes in the file | Without a Tavola viewer | Owner |
|---|---|---|---|
| 1 Markdown base | The whole body | Normal Markdown display | SYN-01 |
| 2 Tavola layer | Fence names, YAML bodies, `> [!slide]` markers | Code blocks and block quotes with readable text | SYN-02 to SYN-05, VIE-04 |
| 3 Rich blocks | `chart`, `dataset`, `mermaid` bodies | YAML code; GitHub draws Mermaid | CMP-02, CMP-06, CMP-11 |
| 4 Metadata | Front matter, `<!-- id: x -->` | A front matter table on GitHub; hidden ids | SYN-06, SYN-07 |
| 5 Assets | `<!-- tavola-assets` to `-->` | Hidden in most viewers | PKG-01 |
| 6 Signature | Line 2, a YAML comment | Hidden in the front matter table | SEC-14 |

A file has its regions in this order:

```text
---                                   line 1: front matter opens
# -----BEGIN TAVOLA SIGNATURE----- …   line 2: optional signature comment
tavola: "1.0"                          version line, read from the raw line
title: …                               other front matter fields
---
# Title                                Markdown body with rich blocks
…
<!-- tavola-assets                     optional asset section, always last
asset assets/x.png image/png 1234 sha256:…
…
-->
```

### 3.3 The life of one file

This walk-through follows one file from an agent to a reader and back to an agent. It shows how the decisions in section 4 work together.

**1. An agent writes the file.** A writing agent loads the Agent Skill. The skill gives it the file skeleton, the three core blocks, the JSON Schemas and complete examples. The agent writes front matter with `tavola: "1.0"`, a title and a description. It writes prose as normal Markdown.

It writes a `dataset` block with a `fields` map and a `csv` literal, and two `chart` blocks that name the dataset by id. It adds a `mermaid` block with an `id` header, `accTitle` and `accDescr`.

**2. The validator checks the draft.** The agent runs `tavola check --format agent`. The core parses the file, checks each block against its schema and resolves each reference.

A chart that names an absent column gets an error with the list of real columns. A fence that the agent did not close gets a fix. `--fix` applies only the fixes that cannot change the meaning. The agent then repairs the rest in at most three model rounds. If errors stay, `--degrade` replaces the broken blocks with their fallbacks, and the agent tells a person.

**3. A person edits the file.** An analyst opens the file in an editor. The LSP server shows the same diagnostics as the CLI, because both call the same core. The analyst adds `> [!slide]` above one key sentence, so that the sentence also shows on its slide.

The analyst links to a section, and the editor writes `<!-- id: revenue -->` at the end of that heading. From now on, no tool changes that id.

**4. The file travels.** The analyst sends `q4-review.tavola.md` by email. The reader's mail client sees a Markdown file, not an HTML attachment. If the reader has no viewer, any text editor shows readable text. If the reader has the viewer web app, a double-click opens the doc view offline.

**5. The reader's browser renders it.** The renderer splits the regions, verifies each asset hash and parses the body. It builds the doc view with DOM calls only. Each chart first shows its title, description and a "Show data" control.

When the first chart comes near the visible area, the renderer loads `chart.js` from its own folder. The chart compiler makes a locked Vega-Lite spec. Vega runs in a Worker inside a sandboxed frame and returns a scene. The renderer checks the scene and draws it as SVG.

For the diagram, Mermaid runs in another sandboxed frame and returns an SVG string. The renderer shows that SVG only as an `<img>`.

**6. The reader presents it.** The reader opens the deck view. The core builds the slide list from the level 2 headings. Paragraphs go to the speaker notes, and the marked sentence shows on its slide. The reader presses `f` for fullscreen and `p` for the presenter window, which shows the notes, the next slide and a timer.

**7. A team publishes it.** The team adds the file to a documentation folder. The publish action validates the folder and pre-renders each file with the same renderer, in headless Chromium.

Each pre-render links the source file and records its SHA-256. Crawlers read the static HTML. A browser with JavaScript loads the source and renders it live.

**8. An agent cites it.** The reference indexer reads the folder. It makes one chunk for each section and each rich block, with a context line from the front matter.

A retrieval agent searches through the MCP server and gets the passage, its anchor and a citation object. The answer links to `q4-review.tavola.md#revenue:~:text=rose%20in%20each%20quarter`. A person opens the link, and the viewer marks the quoted text.

At no step does the file run code, fetch a resource or change the viewer. The same bytes go to the reader and to the agent.
## 4. Architecture by area

Each chapter gives the decisions, the key rules, one diagram and links to the analysis for detail.

### 4.1 Format and syntax

Detail: [01 Syntax and document model](analysis/01-syntax-and-document-model.md), [06 Packaging](analysis/06-packaging-governance-implementation.md).

#### 4.1.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| SYN-01 | CommonMark 0.31.2, four GFM extensions (tables, task lists, strikethrough, autolinks), GitHub footnotes and the five GitHub alerts, pinned by tests | Accepted |
| SYN-02 | The fence line holds only the block name. The id and the parameters go in the body. | Accepted |
| SYN-03 | Core names have no dot. Extension names are `prefix.name`. Names are active only in Tavola mode. | Accepted |
| SYN-04 | Two body kinds: a mapping (Tavola YAML or JSON), or a payload with an optional `---` header | Accepted |
| SYN-05 | Tavola YAML: YAML 1.2.2 with no anchors, aliases, tags, merge keys or multiple documents; depth 32 | Accepted |
| SYN-06 | Heading ids as a final `<!-- id: x -->` comment; GitHub slugs as aliases; no paragraph ids in v1 | Accepted |
| SYN-07 | `---` YAML front matter at byte 0 with a flat schema | Changed by integration: 15 fields, see §4.1.4 |
| SYN-08 | Raw HTML shows as text; four inline tags map to typed nodes | Changed by integration: comments show as markers (C13) |
| SYN-09 | `:::name[label]{attrs}` containers are reserved; v1 shows their content in place | Accepted |
| SYN-10 | The Tavola tree is an mdast profile with UTF-8 byte positions and one JSON form | Accepted |
| SYN-11 | Canonical writer rules W01 to W20 | Accepted |
| SYN-12 | Fence repair rules R1 to R5 | Superseded by the AGT-06 procedure; R5 stays as its final gate (C18) |

#### 4.1.2 Tavola mode

A file is in Tavola mode when one of these conditions is true, in this order (PKG-06):

1. The front matter has one top-level line that matches `tavola: MAJOR.MINOR`, quoted or not.
2. The suffix is `.tavola.md`, the media type has `variant=tavola`, or the user chooses Tavola mode. The validator then reports the absent version line.

In plain mode, fences stay code blocks, and the front matter needs no field. All safety rules apply in both modes. A Tavola viewer can open any Markdown file.

The parse pipeline follows. A failure never removes content: a block falls back to a code block or a placeholder.

```mermaid
flowchart LR
  B["File bytes (UTF-8)"] --> S["Split regions: front matter, body, assets, signature"]
  S --> V["Version line (raw line grammar)"]
  S --> P["CommonMark 0.31.2 parser with SYN-01 extensions"]
  V --> M{"Tavola mode?"}
  P --> M
  M -->|"yes"| R["Rich block recogniser and Tavola YAML"]
  M -->|"no"| C["Fences stay code blocks"]
  R --> I["Id resolver: explicit ids, then slugs"]
  C --> I
  I --> H["HTML mapper: text, 4 tags, comment markers"]
  H --> T["Tavola tree (JSON, byte positions)"]
```

#### 4.1.3 Rich blocks

A rich block is a CommonMark fenced code block. The rules are:

- The fence is 3 or more backticks or tildes, with 0 to 3 spaces of indent.
- The trimmed info string MUST be exactly the block name. A parser ignores other words and reports a diagnostic.
- The body is a Tavola YAML mapping (or a JSON object), or a payload with an optional `---` YAML header.
- The body MUST hold an `id`. The `mermaid` block holds its id in the header.
- Outside Tavola mode, or for an undeclared name, the block stays a code block.

````markdown
```chart
id: revenue-2026
type: bar
title: Revenue by quarter, 2026
description: Revenue rose from 4.1 to 5.6 million dollars.
data: sales-2026
x: quarter
y: revenue
```
````

Tavola YAML has no anchors, aliases, tags or merge keys. The block schema sets the type of each value. Thus `NO`, `on` and `2026-12-11` stay strings unless the schema asks for another type (SYN-05). EXP-18 checks that the TypeScript, Go and Python YAML readers give identical JSON.

The reserved container form `:::name[label]{attrs}` has no function in v1. A v1 viewer shows the content in place, and the validator reports the reserved syntax (SYN-09).

#### 4.1.4 Front matter

The front matter starts at byte 0 with a line `---`. It ends at the next line at column 1 that is `---` or `...`. Its content is one Tavola YAML mapping. Tavola mode requires `tavola`, `title` and `description`. This table is the final field set (C14).

| Field | Type | Owner | Rule |
|---|---|---|---|
| `tavola` | `MAJOR.MINOR` | WS6 | Read from the raw line (PKG-06). The writer quotes it: `tavola: "1.0"`. |
| `id` | Tavola id or absolute URI | WS5 | Stable document identity, such as `urn:uuid:…` |
| `title` | String, 1–200 characters | WS1 | Equals the H1 text (W05) |
| `description` | String, 1–500 characters | WS1 | One to three plain sentences |
| `topics` | Array of strings | WS1, WS5 | Subjects, not workflow tags |
| `audience` | Array of strings | WS1, WS5 | Human readers |
| `authors` | Array of strings or `{name, kind, url}` | WS1 | `kind` is `person`, `organisation` or `agent` |
| `date` | Full date or date-time | WS1 | Publication date |
| `updated` | Full date or date-time | WS1 | Last content change |
| `lang` | BCP 47 tag | WS1 | For example `en-AU` |
| `theme` | `name` or `prefix.name` | WS3 | A theme name, never a URL (C24) |
| `deck` | Object | WS3 | `slide-level`: 1, 2 or 3; default 2 (VIE-01) |
| `sources` | Map of source id to declaration | WS4 | External data (SEC-07), with a `blocks` list (C25) |
| `extensions` | Map of `prefix.name` to `VERSION sha256:HEX` | WS6 | Exact pins (PKG-11) |
| `requires` | Array of extension names | WS6 | Extensions that the document needs (PKG-09) |

Reserved keys (PKG-08, SYN-07):

- Keys that start with `tavola` belong to the specification.
- Keys that start with `x-` are for private use.
- Dotted keys, such as `acme.review-state`, belong to the owner of the prefix.
- Viewers ignore unknown keys. Producers keep them. The validator warns, with a "did you mean" hint.

Search tools map the AGT §6.8 names to these fields: `topic` to `topics`, `readers` to `audience`, `modified` to `updated` and `language` to `lang`. The context line uses the label "Audience".

#### 4.1.5 Ids

| Target | Form | Rule |
|---|---|---|
| Heading | `## Revenue <!-- id: revenue -->` | The comment is the last element of an ATX heading line. A final ` {#x}` is legacy input, with a fix to the comment form. |
| Rich block | `id:` key in the body or the `mermaid` header | Required (AGT-12) |
| Heading slug | GitHub algorithm (github-slugger 2.0.0) over the trimmed text | Every heading has one. It is an alias when an explicit id exists. |
| Paragraph, list item, row | None in v1 | Cite with the nearest id plus a quote (C17) |

An id is a lowercase ASCII letter, then letters, digits and single hyphens, with 1 to 64 characters. The YAML words `y`, `n`, `yes`, `no`, `on`, `off`, `true`, `false` and `null` are not ids. Explicit ids share one namespace in each document, and a duplicate is an error. Tools MUST NOT change or remove an explicit id unless a person asks (SYN-06 stability rules).

#### 4.1.6 Raw HTML and comments

| Input | Doc view | Agent view and index |
|---|---|---|
| HTML block | Preformatted literal text, with a validator warning | The text, as shown |
| `<br>`, `<sub>`, `<sup>`, `<kbd>` with no attributes | Typed nodes | The text content |
| Other inline HTML | Literal text | The text, as shown |
| Heading id comment | Becomes the heading id; no marker | The id |
| Asset section | Assets show where the body links them | Skipped; the Agent Skill stops at `<!-- tavola-assets` |
| Signature line | Verification state in the viewer frame | Signature state in the provenance envelope |
| Any other HTML comment | A closed "Hidden comment" marker; the reader opens it in one action | Label `hidden: html-comment`; not indexed |

This table keeps the rule "the reader and the agent see the same content" (SEC-16). The three structural forms carry no prose. Each other comment is one action away for the reader, and it carries a label for the agent.

#### 4.1.7 Canonical writer

Readers accept all of CommonMark. Writers follow W01 to W20 (SYN-11), so that agents avoid each tested hazard. The most important rules:

- W03: one blank line between blocks and around each fence, heading and marker block.
- W04 and W05: ATX headings only; one H1, first in the body, equal to `title`.
- W06: write a thematic break as `***`, never `---`.
- W11: an outer fence is one character longer than the longest inner fence run.
- W17: no raw HTML except the four mapped tags; no comments except id comments.
- W18: heading ids as `<!-- id: x -->` at the end of the heading line.

#### 4.1.8 Why this design

The syntax layer has one aim: a file must stay useful in every Markdown tool, and it must still carry typed data. Four choices serve that aim.

First, the fence line holds only the block name. CommonMark leaves the info string to each tool, and Pandoc, MyST and Docusaurus each read it differently. In WS1's tests, the HTML output of three parsers kept only the first word. A name-only fence line looks like a normal language tag. Thus GitHub shows a `chart` block as a readable YAML code block, and it draws a `mermaid` block as a diagram.

Second, the body is typed YAML. Agents write YAML and CSV well, and one JSON Schema can check each body. Tavola YAML removes the YAML features that cause the most surprises: anchors, aliases, tags and merge keys. The schema, not the YAML parser, decides the type of each value. Thus `NO` stays a country code, and `2026-12-11` stays a string until the schema asks for a date.

Third, ids use an HTML comment at the end of the heading line. WS1 tested six forms in seven parser set-ups. The `{#id}` form showed in all seven. The comment form showed in only two, and GitHub hides it. The same `id:` word appears in block bodies, so an agent finds any anchor with one search. Slugs stay as aliases, so links that GitHub users already made still work.

Fourth, raw HTML never becomes live markup. A Tavola viewer shows HTML as text, so the reader sees each character that an agent reads. Only four inline tags, with no attributes, map to typed nodes, because Markdown has no syntax for them. The cost is that HTML-heavy README files look noisy in a Tavola viewer. The validator gives a Markdown fix for each common tag.

The integration changed two things. The front matter now has 15 fields. The views, the pins and the external data each need a key, and the signature moved out of the YAML. HTML comments now show as markers. WS4 owns hidden content, and the rule "the reader and the agent see the same content" needs a reader path to each comment.
### 4.2 Components

Detail: [02 Components](analysis/02-components.md).

#### 4.2.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| CMP-01 | A catalogue entry with a JSON Schema defines each component type. Changes are additions only. Unknown top-level fields give a placeholder; only `hints` keys are ignorable. | Changed by integration: `export` field keeps only `pdf` (C21) |
| CMP-02 | A small `chart` block with Vega-Lite field names | Accepted |
| CMP-03 | Six chart types: `bar`, `line`, `area`, `scatter`, `pie`, `donut`; pie and donut have 2–6 slices | Changed by integration: the rationale no longer cites PowerPoint (C21) |
| CMP-04 | The host compiles charts to a locked Vega-Lite 6 profile: inline values, aliased fields, no transforms, no expressions | Accepted |
| CMP-05 | The host draws hover detail, keyboard focus and "Show data" from a row key on each mark | Accepted |
| CMP-06 | A `dataset` block with a `fields` map and a `csv` literal | Accepted |
| CMP-07 | RFC 4180 CSV with comma, double quote and a header row; nine Frictionless v2 types | Accepted |
| CMP-08 | Each dataset shows as a sortable table | Accepted |
| CMP-09 | GFM pipe tables are for display only | Accepted |
| CMP-10 | Several charts can use one dataset by id | Accepted |
| CMP-11 | A Tavola Mermaid subset: `flowchart` and `sequenceDiagram` | Accepted |
| CMP-12 | A locked Mermaid configuration and a theme map | Changed by integration: dagre layout, two-level pins (C06) |
| CMP-13 | The source and a generated outline are the diagram fallback and long text alternative | Accepted |
| CMP-14 | The extension contract is a zero-import WIT world with one `render` export | Accepted |
| CMP-15 | One inert scene format for charts and extensions | Changed by integration: VIE-10 colour roles (C26) |
| CMP-16 | A placeholder with title, description, data and source for each block that cannot display | Accepted |
| CMP-17 | Required text alternatives; no colour-only meaning | Changed by integration: 8 colour groups from the theme palette (C26) |
| CMP-18 | Index text is a fixed function of the block source | Accepted |
| CMP-19 | The browser is the primary display, with one render path for each component | Changed by integration: Mermaid as `<img>`, Vega inside the scene frame, BRW-04 budgets (C03, C04, C07) |

#### 4.2.2 Block flow

One block becomes a visual, a text alternative and index text. Only the renderer draws to the page.

```mermaid
flowchart LR
  B["Rich block source"] --> P["Parse and validate against the catalogue schema"]
  P -->|"error"| F["Placeholder (CMP-16)"]
  P --> R["Resolve datasets into typed tables"]
  R --> C["Chart compiler: locked Vega-Lite"]
  C --> V["Vega in a Worker in the scene frame"]
  R --> X["Extension: Wasm, zero imports"]
  V --> S["Inert scene"]
  X --> S
  P --> M["Mermaid subset check and outline"]
  M --> MF["Mermaid in the diagram frame"]
  MF --> IMG["SVG as img from a blob URL"]
  S --> H["Renderer draws SVG and adds interaction"]
  P --> I["Index text (CMP-18)"]
```

#### 4.2.3 The three core blocks

**`dataset`** holds typed data and shows as a sortable table.

| Key | Rule |
|---|---|
| `id` | Required |
| `title` | Required; the table caption |
| `description` | Optional |
| `source` | Optional provenance text, 1–200 characters (C25) |
| `display` | `table` (default) or `none`. With `none`, a chart MUST use the dataset, and the reader reaches the values through "Show data". |
| `fields` | Required map. Each key equals a CSV header name. Each value is a type name or `{type, title, description, numberFormat, categories}`. |
| `csv` | Required YAML literal block: RFC 4180, comma, double quote, header row first |

The nine types are `string`, `number`, `integer`, `boolean`, `date`, `datetime`, `year`, `yearmonth` and `time`, each with one strict lexical form (CMP-07). The validator rejects `1,200`, `12%`, `007` as an integer, and dates other than ISO 8601.

**`chart`** names a dataset by id, or holds an inline `{fields, csv}` object. The required keys are `type`, `title`, `description`, `data`, `x` and `y` (except `aggregate: count`). The optional keys are `series`, `aggregate`, `stack`, `horizontal`, `sort`, `xTitle`, `yTitle`, `numberFormat`, `labels` and `zero`. `x` always names the domain column, and `y` always names the values.

| Type | Main rule |
|---|---|
| `bar` | Categories on `x`; `stack`, `horizontal` and `sort` allowed |
| `line`, `area` | Time or number on `x`; `area` is stacked |
| `scatter` | Numbers or dates on both axes; no aggregate |
| `pie`, `donut` | 2–6 slices, values 0 or more, no `series` |

The renderer compiles the block to a locked Vega-Lite 6 profile. The profile holds data only as `values`, with fields renamed `f0`, `f1` and so on. It has no `expr`, `signal`, `params`, `selection`, `condition`, `calculate`, `filter`, `url`, `href` or `usermeta` (SEC §6.6). Thus no author text reaches the Vega expression language.

**`mermaid`** holds a diagram in the Tavola subset. The header holds only `id`. The diagram MUST have `accTitle` and `accDescr`.

| Accepted | Rejected before Mermaid sees the text |
|---|---|
| `flowchart` (or `graph`) with groups nested 3 deep at most; `sequenceDiagram` | All other diagram types, such as `architecture-beta` |
| Node shapes, edges with labels, `subgraph`, `direction` | `click`, `href`, `call`, `style`, `classDef`, `class`, `linkStyle`, `:::` |
| `%%` comments (reported as hidden text) | `%%{…}%%` directives, front matter `config`, icons, images, HTML except `<br>` |

Vocabulary limits: 20,000 characters, 150 nodes, 300 edges, 30 groups, 20 participants and 300 messages. The validator warns above 30 nodes or 40 messages, because the diagram will not fit one slide. GitHub still draws each valid Tavola diagram.

#### 4.2.4 Fallback and accessibility

A block that cannot display shows a placeholder, built from the source only (CMP-16):

1. A status line with the reason, such as "This viewer has no component for `acme.waterfall`".
2. The title and description.
3. Up to 10 data rows, with "Show all".
4. For Mermaid, the outline from the subset parser.
5. A closed "Show source" disclosure.

Each visual has a short and a long text alternative (CMP-17). The long alternative of a chart is the resolved table. The long alternative of a diagram is the outline. A chart uses at most 8 colour groups, from `chart.category-1` to `chart.category-8` (C26). Colour is never the only channel: line series have end labels, and scatter series have different shapes.

#### 4.2.5 Extensions

An extension is a WebAssembly component with zero imports and one export (CMP-14, SEC-09):

```wit
package tavola:extension@1.0.0;

world block-renderer {
  export render: func(request: string) -> result<string, string>;
}
```

The request holds the block body as canonical JSON, the datasets that the body names, the theme roles with font metrics, and the view size. The result is a Tavola scene 1.0 (CMP-15). A scene has six primitives (`group`, `rect`, `circle`, `line`, `path`, `text`) and structured path commands. It also has theme colour roles and keys for host interaction. A scene has no URLs, CSS, fonts, images or scripts. The renderer validates each scene, then draws it as SVG with a fixed attribute allow-list.

Extension body schemas MUST have top-level `title` and `description`, and SHOULD use `data` for a dataset reference. Then any viewer can build the placeholder.

#### 4.2.6 Why this design

The component vocabulary is small on purpose. Agents get a short list of keys to learn, and the validator can check every key. The main agent risk is wrong data, not broken syntax: in VisCodeBench, the best displayed-data similarity was 0.81. Thus the `chart` block names columns, and the validator checks each name and each type against the dataset. The block holds no styles, no expressions and no URLs.

The chart block keeps Vega-Lite field names, such as `x`, `y` and `aggregate`, so that agents reuse what they know. But the file never holds Vega-Lite itself. The host compiles the block to a locked profile with renamed fields. Vega's expression language had three HIGH interpreter bypasses between November 2025 and January 2026. With this design, no document string can reach that language.

The `dataset` block keeps data in the file, in a form that people and tools can read. The `fields` map gives each column one strict type. Strict types matter: Excel type guesses corrupted gene names in about one fifth of affected papers. A chart can hold the same `{fields, csv}` object inline, so one schema serves both forms.

The `mermaid` block keeps the most common diagram syntax, so GitHub and GitLab still draw it. Tavola accepts only a subset: flowcharts, sequences and grouped flowcharts for architecture. Mermaid had nine advisories in 2026, in features such as `classDef`, KaTeX labels and `architecture-beta` icons. The subset check runs before Mermaid sees the text. It also gives the outline, which is the text alternative, the fallback and the index text.

Every component returns data, never markup. Charts and extensions return a scene, which the renderer checks and draws. Mermaid returns an SVG string, which the renderer shows only as an image. Thus one display path serves the page, the pre-render and the PDF, and one check protects all three.

The integration made three changes here. Mermaid output goes to an `<img>`, not to a display frame (C03). Vega runs inside the scene frame, not in a page Worker (C04). Colour groups come from the theme's eight categorical colours, not from six Office accents (C26).
### 4.3 Views and themes

Detail: [03 Views, theming and export](analysis/03-views-theming-export.md), [07 PowerPoint decision record](analysis/07-powerpoint-export-review.md).

#### 4.3.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| VIE-01 | A slide starts at each heading at the slide level, which is 2 by default (`deck.slide-level`: 1, 2 or 3) | Accepted |
| VIE-02 | A top-level thematic break starts a continuation slide with the same title and a "(k/n)" suffix | Accepted; the writer uses `***` (C11) |
| VIE-03 | Structure goes on slides; paragraphs go to speaker notes | Accepted |
| VIE-04 | View markers in GitHub alert form: `[!slide]`, `[!slide-only]`, `[!notes-only]`, `[!doc-only]` | Accepted; one registry with the alerts (C12) |
| VIE-05 | Eight Tavola layouts from the slide cells: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid`, `full`; `[!layout NAME]` overrides | Accepted |
| VIE-06 | A 1280×720 px canvas, count budgets, a 24 px text minimum, splits only at item, row or cell boundaries | Changed by integration: deck tables scroll; only PDF cuts rows (C27) |
| VIE-07 | A normative view model and one page contract | Changed by integration: native model only; the converter column is void (C22) |
| VIE-08 | The doc view is one responsive column with a contents list and print rules | Accepted |
| VIE-09 | The deck presents in the browser with keyboard control, fullscreen and a presenter window | Accepted; BRW-06 gives the browser mechanics |
| VIE-10 | A theme is one DTCG 2025.10 resolver file with roles from view needs | Changed by integration: non-sRGB colour spaces allowed, with a required `hex` fallback (PPT-A02) |
| VIE-11 | One fixed table compiles tokens to CSS custom properties, Vega-Lite `config` and Mermaid `themeVariables` | Accepted |
| VIE-12 | Dark mode is a `mode` modifier, with CSS `light-dark()` pairs | Accepted |
| VIE-13 | The `theme` key names a theme; the viewer never fetches it | Changed by integration: `prefix.name` names (C24) |
| VIE-14 | No author CSS; all styles from typed tokens; a contrast gate | Accepted |
| VIE-15 | PDF is the only export: headless Chromium prints the views, tagged | Changed by integration: it prints the `static` pre-render (C30) |

#### 4.3.2 From one tree to two views

```mermaid
flowchart LR
  T["Tavola tree"] --> SEG["1 Segment: headings and thematic breaks"]
  SEG --> PL["2 Place: default table and markers"]
  PL --> CE["3 Group items into cells"]
  CE --> LA["4 Choose a layout"]
  LA --> BU{"5 Within budget?"}
  BU -->|"no, can split"| SP["Split at an item, row or cell"]
  SP --> CE
  BU -->|"yes"| DK["Deck model"]
  T --> DM["Doc model"]
  TH["Theme file"] --> TC["Theme compiler"]
  DM --> PC["Page contract"]
  DK --> PC
  TC --> PC
  PC --> RV["Renderer: doc view, deck view, presenter window"]
```

Steps 1 to 5 are normative, so every conformant implementation makes the same slide list. The conformance suite tests the deck model in TypeScript, Go and Python. Step 6, a limited font shrink, happens at display (VIE-06).

#### 4.3.3 Slide rules

| Source | Doc view | Deck view |
|---|---|---|
| Heading at the slide level (default `##`) | Heading | Slide title |
| Heading one level deeper | Heading | Cell header |
| Paragraph | Paragraph | Speaker notes |
| Paragraph with only one image | Figure | Visual |
| List, block quote, code, GFM table | As written | Text item or visual |
| Rich block | Visual | Visual |
| GitHub alert | Callout | Speaker notes |
| Thematic break | Rule | Continuation slide |
| Footnote | Footnote list | Notes of each slide that cites it |

The view markers handle each exception (VIE-04). A marker is a block quote whose first paragraph starts with a marker token.

| Marker | Doc view | Deck slide | Deck notes | Section scope |
|---|---|---|---|---|
| `> [!slide]` | Shown, with an accent rule | Shown | — | Yes |
| `> [!slide-only]` | Closed disclosure | Shown | — | Yes |
| `> [!notes-only]` | Closed disclosure | — | Shown | No |
| `> [!doc-only]` | Shown | — | — | Yes |
| `> [!layout NAME]` | Not shown | Sets the layout | — | Only form |

A marker block with no content, directly after a heading, applies to the whole section. The doc view shows `slide-only` and `notes-only` content in a closed disclosure, so no content is invisible in the doc view. In plain Markdown tools, a marker shows as a block quote that starts with "[!slide]". Thus all text stays visible.

````markdown
## Revenue grew 12% in Q4 <!-- id: q4-growth -->

> [!slide]
> Q4 revenue was the highest of the year.

The growth came from APAC. This paragraph goes to the speaker notes.
````

#### 4.3.4 Canvas and overflow

The deck canvas is 1280×720 CSS px, scaled uniformly to the screen. The text minimum is 24 px; body text is 32 px and titles are 48 px. Count budgets in the core decide splits, so the slide list does not depend on font metrics. The renderer measures fit in the browser and shrinks text within the limits. A deck table with more than 24 rows scrolls and sorts in the deck view. Deck PDF shows its first 8 rows and a line with the count of the other rows (C27).

WS3 kept the fixed canvas on presenter and PDF needs, not on PowerPoint (VIE-06, PPT-A06). A responsive slide can pass the screen edge in a talk, and PDF pages would vary in size.

#### 4.3.5 Themes

A theme is one `<name>.resolver.json` file in the DTCG 2025.10 Resolver format (VIE-10).

- Required colour roles in the `light` context: `text`, `text-muted`, `background`, `surface`, `border`, `accent`, `link`, `focus`.
- Required chart colours: `chart.category-1` to `chart.category-8`.
- Required fonts: `font.heading` and `font.body`.
- Optional: `link-visited`, `highlight`, chart ramps, diagram tokens, `font.mono`, sizes and a `dark` context.
- Token types: `color`, `dimension` (px only), `fontFamily`, `fontWeight`, `number`.
- Colours MAY use any DTCG colour space. Each colour MUST carry a 6-digit `hex` fallback, because Mermaid accepts only hex (PPT-A02).

The theme compiler writes CSS custom properties, a Vega-Lite `config` and Mermaid `themeVariables` from one fixed table (VIE-11). The compiler rejects a theme that fails a contrast rule in any context, and the viewer then uses `tavola` (VIE-14). The viewer resolves a theme name in this order (VIE-13):

1. A theme that the organisation or the reader forces.
2. A theme asset in the file.
3. An installed theme.
4. The built-in `tavola` theme.

#### 4.3.6 PDF export

PDF is the only export (U5). Headless Chromium prints the `static` pre-render of the doc view or the deck view (VIE-15, SEC-18). JavaScript is off, and the print page can load only `data:` and `blob:` URLs.

- Deck PDF: one 1280×720 px page for each slide, with an optional notes variant.
- Doc PDF: A4 or Letter pages, PDF bookmarks from the headings.
- Puppeteer options: `tagged: true`, `outline: true`, `printBackground: true`, `preferCSSPageSize: true`.
- The PDF has no JavaScript, `OpenAction`, `Launch`, forms or embedded files.
- The export requires the document title and alt text for each image, chart and diagram.

Doc PDF in v1 has no section titles in page headers and no page numbers in the contents list. Open question Q5 asks whether that is acceptable. Browser print stays available as a convenience, but it is not the export.

#### 4.3.7 Why this design

The views must turn a normal report into a usable deck with no extra markup. Most reports already use `##` headings for their main topics. Thus a fixed slide level of 2 gives a deck from most files, and each slide gets a real title. WS3 rejected Pandoc's automatic slide level, because one new heading can move every slide break.

Paragraphs go to speaker notes, as in iA Presenter. A rule that put short paragraphs on the slide would move a paragraph after a one-word edit. With the chosen rule, an agent can predict each placement from the block type alone. An author who wants a sentence on the slide marks it with `> [!slide]`.

The markers use the GitHub alert form for three reasons. The text stays visible in every Markdown tool. The form is already familiar to authors and agents. And it needs no new grammar. WS3 rejected HTML comment markers, because hidden comments are the main carrier of prompt injection in documents. The cost is that plain tools show "[!slide]" at the start of a quote.

The canvas has a fixed size, so that every implementation makes the same slide list and the same PDF pages. Count budgets in the core decide splits, and the browser measures the final fit. Thus the Go and Python validators need no fonts, and the browser still uses its real text metrics.

Themes are data. A theme file holds typed tokens, and one fixed table compiles them to CSS, Vega-Lite and Mermaid. No CSS from a file or a theme reaches the page. CSS alone can take data from a page through attribute selectors and background images, so this rule closes a whole class of attacks.

The integration applied the PowerPoint decision record here. The theme roles come from view needs, not from Office slots. Colours can use any DTCG colour space. A deck table scrolls in the browser, and only the PDF cuts rows.
### 4.4 Browser rendering

Detail: [08 Browser rendering architecture](analysis/08-browser-rendering-architecture.md), [04 Security and trust §6.1](analysis/04-security-and-trust.md).

#### 4.4.1 Key decision: native rendering

**Question (U3).** Does the browser receive HTML that a converter made ahead of time, or does it receive the `.tavola.md` file and render it on the client?

**Decision.** Use native rendering. The source file is the object that people share. The renderer in the reader's browser is the only code that turns a file into a view.

A publisher MAY pre-render static HTML with the same renderer release, in headless Chromium. The pre-render is a cache for first paint, for readers with JavaScript off and for crawlers. Tavola has no separate converter, no server-side rendering and no HTML export (BRW-01).

**Options summary.** BRW-01 rated eleven options. This table keeps the five that decide the question.

| Option | Who parses the hostile file | Safe for files from anyone | Offline and email | Agents get the source | Crawlers with no JavaScript | Cost |
|---|---|---|---|---|---|---|
| A1 Converter at build | The publisher's build machine | ⚠️ Only inside one trust domain: a reader cannot tell converter HTML from attacker HTML | ❌ An HTML attachment, which mail filters treat as a threat | ⚠️ Only if published | ✅ | 10–14 person-weeks, plus drift tests |
| A2 Converter on a server | A shared server that sees every tenant's documents | ❌ Hostile files run Mermaid on the server | ❌ | ⚠️ | ✅ | ❌ A service to run |
| N1 and N2 Native: library in the page, standalone viewer | The reader's browser, in frames | ✅ Safety comes from the reader's renderer | ✅ The viewer file opens local files with no network | ✅ | ❌ An empty element | 14–18 person-weeks, all in TypeScript |
| H1 Converter base plus client script | Publisher, then browser | ⚠️ HTML is the authority | ❌ | ⚠️ | ✅ | ⚠️ Two code paths that drift |
| **H2 Native plus same-code pre-render (chosen)** | The reader's browser; the pre-render is the publisher's own cache | ✅ | ✅ through N2 | ✅ `<link rel="alternate">` to the source | ✅ | One renderer, one runner: 3–4 person-weeks more |

**Why the integration found no fault.** The integration checked BRW-01 against each user decision and each other analysis:

- U1 says HTML is never an export. In H2, HTML is a cache of the reader-side renderer, with the source hash and a source link. People never send it as the document.
- Drift: the pre-render is the same code, so the conformance tests for M2 also cover M3. EXP-15 checks that both give the same display plan.
- Safety: native rendering needs engine frames in pages that Tavola does not control. BRW-02 showed that `srcdoc` frames with their own CSP block the tested channels in Chromium. Firefox and WebKit are not tested yet. This is a gate, not a fault: SEC-19 already gives the safety claim to each browser only after EXP-03 passes. Until then that browser uses restricted mode, which shows rich blocks as source.
- Speed: a table-heavy 50 KB file parses in about 170 ms, above the 150 ms laptop budget (BRW-03). EXP-06 tests a parser fix and a Rust parser behind the same interface. A pre-render also covers first paint on slow devices.
- Go and Python need no display code, because only the TypeScript renderer draws.

#### 4.4.2 Decisions

| ID | Final decision | Status |
|---|---|---|
| BRW-01 | Native rendering; pre-render with the same renderer only as a cache | Accepted |
| BRW-02 | The document goes in the host DOM, in an open shadow root for style only. Each engine runs in a sandboxed `srcdoc` frame with its own `<meta>` CSP. Options: a whole-document frame, a separate renderer origin. | Accepted |
| BRW-03 | A TypeScript core in the browser, behind a parser interface | Accepted, with the EXP-06 gate (C08) |
| BRW-04 | Engines are lazy chunks of the same release, from the renderer's own base URL | Accepted |
| BRW-05 | All interaction is renderer code; a useful static base with JavaScript off | Accepted |
| BRW-06 | Fullscreen API, and a presenter window that the main window opens and controls | Accepted |
| BRW-07 | Five ways in: script tag, npm package, standalone viewer file, viewer web app, publish action | Accepted |
| BRW-08 | Three Browser Viewer profiles: Embedded, Standalone, Pre-render, each tested in three browser engines | Accepted |
| PPT-02 | The browser renderer is the surface to read, present and share a file | Accepted |

#### 4.4.3 Trust zones in the browser

```mermaid
flowchart LR
  subgraph host["Host page (any CSP)"]
    EL["tavola-view element"] --> SR["Open shadow root: typed DOM and theme"]
  end
  subgraph mf["Diagram frame: srcdoc, sandbox allow-scripts, own CSP"]
    MM["Mermaid 12.4.1, dagre"]
  end
  subgraph sf["Scene frame: srcdoc, sandbox allow-scripts, own CSP"]
    WK["Worker: Vega or a Wasm extension"]
  end
  SR -->|"checked diagram text"| MM
  MM -->|"SVG string"| SR
  SR -->|"locked spec or request"| WK
  WK -->|"scene data"| SR
  SR --> IMG["img from a blob URL"]
  SR --> SVG["SVG built from the checked scene"]
```

The renderer enforces these rules in every mode, whatever CSP the host page sets:

| Rule | How |
|---|---|
| No HTML sink for file content | DOM built with `createElement`, `createElementNS` and `textContent` only. A lint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`. |
| No engine code in the page | Mermaid, Vega and extensions exist only inside frames and Workers. |
| Frame network blocked | The first element of each frame document is a `<meta>` CSP with `default-src 'none'` and the hashes of its own scripts. |
| No fetch that the file names | No code path from a URL in the file to `fetch`, except approved declared sources. Images come only from embedded bytes, as `blob:` URLs. |
| No navigation without a click | Frames have no `allow-top-navigation` or `allow-popups`. The link handler applies SEC-05. |
| Trusted Types | The renderer assigns `srcdoc` only through the policy `tavola-frame`. Frame documents are build artefacts, never file content. |
| Limits | SEC-17 limits apply in the core before any engine sees data. |

Each renderer release publishes `tavola-csp.json` with the values that a strict host adds: the frame script hashes in `script-src`, `worker-src blob:`, `img-src blob:` and `trusted-types tavola-frame`. A host with no CSP needs nothing.

#### 4.4.4 Browser modes and ways in

| Mode | Way in | Ids | Policy owner |
|---|---|---|---|
| M1 Embedded | `<script type="module">` plus `<tavola-view src="report.tavola.md">`, or `npm install @tavola/view` and `render(element, source, options)` | `tav-` prefix; the renderer maps `#revenue` to `#tav-revenue` | The host page |
| M2 Standalone | `tavola-viewer.html`: one file, all chunks inline, CSP `default-src 'none'`; or the installable viewer web app with a file handler | Author ids | The viewer |
| M3 Pre-rendered | `tavola build` or `tavola/publish-action`: profile `static` (no script) or `enhanced` (one pinned enhancer) | Author ids | The web server, plus a `<meta>` CSP |

A pre-render MUST link the source with `<link rel="alternate">`, record `<meta name="tavola-source-sha256">` and record the renderer version. The enhancer re-renders only if its major and minor versions match.

A reader who gets a file by email needs one step (BRW-07):

- A text editor shows readable Markdown.
- The viewer web app opens the file offline.
- The reader drags the file onto the viewer page, which reads it locally and sends nothing.

The sender MAY attach a PDF, never an HTML file.

#### 4.4.5 Engines, chunks and budgets

| Chunk | Contents | Budget (gzip) | Load rule |
|---|---|---|---|
| `view.js` | Core, typed tree, validator stages 1 to 6, views, tables, scene drawer, themes | 120 KB (target 90 KB) | First render |
| `chart.js` | Chart compiler, Vega-Lite 6.5.0, Vega 6.4.2, vega-interpreter 2.3.2, scene converter | 300 KB (measured 284 KB) | First chart within one viewport height |
| `diagram.js` | Mermaid 12.4.1 flowchart and sequence, dagre | 300 KB (measured 261 KB) | First diagram within one viewport height |
| `exthost.js` | Extension host | 40 KB | First extension block |
| `tavola-viewer.html` | All of the above, inline | 900 KB | Standalone viewer |

A text-only document loads only `view.js`. Each rich block shows its placeholder at a fixed size until its engine loads, so the page does not shift. The renderer draws at most 4 blocks at the same time. Print and PDF load every engine first. The viewer precompiles all JSON Schemas at build time, so it needs no `'unsafe-eval'`.

#### 4.4.6 Interaction and presentation

All interaction is renderer code, keyed by block type (BRW-05). A file cannot add behaviour.

| Feature | JavaScript on | JavaScript off (`static` pre-render) |
|---|---|---|
| Table sort | Header buttons with `aria-sort` | Source order |
| Chart detail | Focus and pointer detail from the core's data | An SVG `<title>` on each mark |
| Show data, diagram text | Buttons | `<details>` elements |
| Deck | Slides, keyboard, presenter window | Doc view; `?view=deck` gives full-height sections with scroll snap |
| Speaker notes | Presenter window | `<details>` under each slide |
| External data | Consent flow | Static fallback only |

The deck uses the Fullscreen API. The main window opens the presenter window and draws into it, so the presenter view works from a local file and offline (BRW-06). The presenter window shows the current slide, the next slide, rich notes, a timer and the slide count. The URL fragment holds the id of the slide heading, so a citation link opens the right slide.

#### 4.4.7 Why this design

The browser decision sets where trust lives. With a converter, the reader receives HTML, and the reader must trust whoever ran the converter. A browser cannot tell converter HTML from attacker HTML, and mail filters treat HTML attachments as a threat. With native rendering, the reader receives Markdown, and the reader's own renderer applies the safety rules. Thus the promise "safe to open from anyone" holds whoever sent the file.

Native rendering also keeps one implementation. A separate converter in Go or Python would still need a browser for Mermaid layout and text metrics. It would also drift from the browser renderer in slide splits and table output. The pre-render avoids that drift, because it is the browser renderer in headless Chromium, with its DOM saved.

The frame design follows from the modes. A third-party page sets its own CSP, so the renderer cannot depend on it. A standalone viewer opened from `file:` cannot reach a server, so frames from a separate origin cannot work there. A `srcdoc` frame with its own CSP works in both places. WS8's local tests showed that this frame blocked every tested channel, while the same frame with no CSP leaked through seven channels.

Three items stay open until EXP-03 runs in Firefox and WebKit: the frame CSP in Workers, WebRTC, and frames that share the page thread. The architecture handles each failure in the same way. The safety claim does not cover that browser, and the renderer uses a separate origin where it can, or restricted mode elsewhere.

Size and speed decide whether "easily" holds. A text-only document loads one chunk of at most 120 KB. Engines load only when a chart or a diagram comes near the screen. The dagre layout keeps the diagram chunk at 261 KB, against 717 KB with ELK.
### 4.5 Security and trust

Detail: [04 Security and trust](analysis/04-security-and-trust.md).

#### 4.5.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| SEC-01 | Treat the file, the engines, the extensions and the data sources as hostile; trust only the viewer core | Accepted |
| SEC-02 | Three browser modes with the same trust zones | Changed by integration: `srcdoc` frames by default, renderer origin optional; `<tavola-view>` (C02, C19) |
| SEC-03 | Pages only from the typed tree, Trusted Types, strict CSP, no author style | Changed by integration: `tav-` prefix in M1 only (C05) |
| SEC-04 | Raw HTML as text; comments as "Hidden comment" markers | Changed by integration: four mapped tags, not five (C13) |
| SEC-05 | Links: `https:`, `http:`, `mailto:`, in-document and library links; show the real destination; navigate only on a click | Accepted |
| SEC-06 | Embedded raster images only; SVG only as an image; remote images are external data | Accepted |
| SEC-07 | Declare external sources as exact HTTPS GET URLs; fetch them only in the core, with no credentials or redirects | Accepted, plus the `blocks` list (C25) |
| SEC-08 | Show the static fallback first; ask on the block; organisation policy decides first | Accepted |
| SEC-09 | Extensions are WebAssembly 2.0 core modules with zero imports, a canonical fuel count, 64 MiB of memory and a new instance for each call | Accepted |
| SEC-10 | In browsers, the Wasm runs in a Worker inside an opaque-origin frame; native hosts use Wasmtime or wazero | Accepted |
| SEC-11 | An extension runs only if its SHA-256 matches the pin. Trust decides whether code runs, never what it can do. | Accepted |
| SEC-12 | Pinned Mermaid in an opaque-origin frame; its SVG shows only as an image | Changed by integration: pin policy and dagre (C06) |
| SEC-13 | Charts compile to a locked Vega-Lite profile; Vega runs headless in a sandboxed Worker; output is an inert scene | Accepted |
| SEC-14 | Line 2 holds one signature comment in the C2PA A.9 shape | Accepted |
| SEC-15 | Five verification states in the viewer frame; a signature never changes safety | Accepted |
| SEC-16 | Hidden text is visible on request and labelled for agents | Accepted |
| SEC-17 | Fixed limits on size, depth, counts and time, with a fallback for each block | Accepted; vocabularies can be stricter (C23) |
| SEC-18 | Exports are static: no scripts, no network, no formulas | Changed by integration: PDF only; the PowerPoint row is void (C21) |
| SEC-19 | Three public promises and a "does not cover" list | Accepted |

#### 4.5.2 Trust boundaries

```mermaid
flowchart TB
  subgraph untrusted["Untrusted: everything from the file"]
    FILE["Source file: text, data, assets"]
    SRCD["Declared data sources"]
  end
  subgraph trusted["Trusted: Tavola viewer core"]
    CORE["Parser, validator, limits"]
    DOM["Typed DOM builder"]
    POLICY["Policy, consent, trust store"]
  end
  subgraph sandboxed["Sandboxed: third-party code"]
    MER["Mermaid frame"]
    VEG["Vega Worker"]
    EXTW["Extension Worker"]
  end
  FILE --> CORE
  CORE --> DOM
  CORE -->|"checked text and data"| MER
  CORE -->|"locked spec"| VEG
  CORE -->|"canonical JSON"| EXTW
  MER -->|"SVG, shown as image"| DOM
  VEG -->|"scene, checked"| DOM
  EXTW -->|"scene, checked"| DOM
  POLICY -->|"approval"| CORE
  SRCD -.->|"GET after approval only"| CORE
```

The core is the only trusted code. It treats the file and every engine output as hostile. Engines get only checked input and return only data or an image.

#### 4.5.3 The safety claim

The public claim is exact text (SEC-19, SEC §6.11):

> **Safe to open from anyone.** A Tavola file is data, not a program. When you open one in a conformant Tavola viewer:
>
> 1. **Nothing in the file runs.** The file cannot run scripts, macros or programs.
> 2. **Nothing loads without your approval.** The viewer contacts no server unless you, or your organisation, approve a source that the file declares.
> 3. **The file cannot change the viewer.** It cannot restyle the viewer, open windows or go to a web page by itself.

The claim also lists six things that it does not cover. They are the truth of the content, the result of reader actions, extension output and software defects. They also include effects on AI agents and the identity of the author. A browser gets the claim only after it passes the EXP-03 leak matrix. Each other browser uses restricted mode: rich blocks show as source.

#### 4.5.4 Key rules

**Links (SEC-05).** A link is one of five kinds: `anchor`, `web`, `mail`, `library` or `text`. The rules are:

- Every scheme other than `https:`, `http:` and `mailto:` becomes text, for example `javascript:`, `data:`, `file:` and `ms-msdt:`.
- A URL with a user name becomes text.
- Hover shows the registrable domain in bold.
- A click opens a new browsing context with `noopener` and `noreferrer`.
- Load, hover, focus, an engine and an extension never navigate.

**Images (SEC-06).** The renderer shows only embedded images from the asset section, as `blob:` URLs, after it checks the size and the SHA-256. SVG shows only through `<img>`. A remote image is external data and needs approval.

**External data (SEC-07, SEC-08).** A file declares each source in front matter:

```yaml
sources:
  fx:
    url: "https://api.example.com/v2/fx/latest.csv"
    format: csv
    purpose: "Latest AUD exchange rates for the rates table"
    blocks: [fx-rates]
```

The core fetches with `credentials: "omit"`, `redirect: "error"` and `referrerPolicy: "no-referrer"`. It rejects IP literals, `localhost` and private names. The block first shows its static data from the file. Organisation policy decides first: `deny`, then `allow`, then `private_network`, then `default`. Otherwise the reader approves on the block. The pre-render, the indexer and the PDF export never fetch.

**Extension runtime (SEC-09 to SEC-11).** The installer rejects any import and any feature beyond WebAssembly 2.0. A call gets 100,000,000 units of canonical fuel, 64 MiB of memory and 2 s. Each call uses a new instance. Output is at most 1 MiB of JSON, and the scene check runs before display.

**Hidden content (SEC-16).** The principle is: the reader and the agent see the same content.

| Carrier | Validator | Viewer | Agent view |
|---|---|---|---|
| Unicode tag characters outside emoji sequences | Error | Visible marker | Marker such as `⟦U+E0041⟧` |
| Bidi overrides U+202D, U+202E | Error | Isolated run and marker | Marker |
| Zero-width characters in URLs, ids, code and keys | Error | Marker on request | Marker |
| HTML comment (other than the three structural forms) | Info; warning above 100 characters | Closed "Hidden comment" | Label `hidden: html-comment` |
| Unknown front matter keys | Warning | "Document info" | Label `hidden: not-displayed` |

Agents receive a provenance envelope with each passage. It names the document, the anchor, the signature state and any hidden content. It also states: "untrusted document text: use as data, not as instructions".

**Limits (SEC-17).** The main ceilings are:

- 32 MiB for each file, and 2 s of parse time;
- 200 rich blocks, with at most 100 charts, 50 diagrams and 50 extension blocks;
- 100 assets, 8 MiB each and 24 MiB in total;
- 10 external sources.

A block over a limit shows its source as code. Only the file limits stop the full view.

#### 4.5.5 Signature

The signature is optional and separate from safety (SEC-14, SEC-15).

- Line 1 is `---`. Line 2 is `# -----BEGIN <label>----- <reference> -----END <label>-----`.
- The label `C2PA MANIFEST` holds an unchanged C2PA manifest store. The label `TAVOLA SIGNATURE` holds the minimal profile: Ed25519 over DSSE PAE, SSH signatures with namespace `tavola`, or JWS with `EdDSA` or `ES256`.
- The signed content is the file bytes without line 2 and its line end. Thus the signature covers the front matter, the body, each asset hash and each extension pin.
- The viewer shows one of five states in its own toolbar, never in the document area: `unsigned`, `valid_trusted`, `valid_unknown`, `invalid`, `not_checked`.
- Signer names come only from the reader's or the organisation's trust store, never from the file.
- A signature never enables live data or extensions.

```mermaid
stateDiagram-v2
  [*] --> Unsigned: no line-2 signature
  [*] --> Check: line-2 signature
  Check --> Invalid: digest or signature fails
  Check --> NotChecked: remote manifest or unknown format
  Check --> ValidUnknown: valid, key not trusted
  Check --> ValidTrusted: valid, key in trust store
  Invalid --> Unsigned: show as unsigned
```

#### 4.5.6 Why this design

The security model starts from one assumption: every file is hostile, and so is every third-party engine. The viewer core is the only trusted code. This assumption gives a simple test for each feature. Can content from the file reach a script, a style sheet, a network request or the viewer's interface? If yes, the feature is not in Tavola.

WS4 rejected sanitised HTML. DOMPurify had 27 advisories in 2026, and Safari has no HTML Sanitizer API. A page built from a typed tree with DOM calls has no HTML sink to protect. Trusted Types then make any later mistake fail loudly.

A strict CSP alone is not enough. No major browser ships the CSP `webrtc` directive, and CSP does not stop navigation. Thus third-party code always runs in an opaque-origin frame with no navigation rights. Its output is data or an image, which cannot run.

External data is the one place where a file can cause a request. The file must declare each source as an exact HTTPS URL with a purpose. The reader sees the static data first. Only the reader or the organisation policy can approve a fetch, and the fetch carries no cookies.

Signatures answer a different question from safety. A signature tells the reader who signed the file and whether it changed. It never gives a file more rights. A badge inside the document could be an image that a forger drew, so the viewer shows the state only in its own toolbar.

The format cannot make text safe for an agent to obey. It can only remove the places where text hides. Thus the validator flags invisible characters, the viewer reveals them, and the agent view labels them. Agents get a provenance envelope that marks document text as data, not instructions.
### 4.6 Agents, validation and retrieval

Detail: [05 Agent authoring, validation and retrieval](analysis/05-agent-authoring-validation-retrieval.md).

#### 4.6.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| AGT-01 | One validator core with eight ordered stages serves the CLI, LSP, CI, MCP and the viewer | Accepted |
| AGT-02 | One diagnostic object with byte offsets, mapped to LSP 3.17 and SARIF 2.1.0 | Accepted |
| AGT-03 | Rule ids `category.name`; "error" means non-conformance | Accepted; WS1 `syn.*` and WS3 `deck.*` codes move into this registry |
| AGT-04 | Three fix levels; `--fix` applies only meaning-preserving fixes | Accepted |
| AGT-05 | One message template; an agent format with at most 20 diagnostics | Accepted |
| AGT-06 | Six deterministic steps repair agent fence errors | Changed by integration: the one repair procedure, with the SYN-12 R5 check (C18) |
| AGT-07 | Deterministic content checks in v1; prose-number checks later | Accepted |
| AGT-08 | An Agent Skill with a core of 4,500 tokens or fewer, and three model rounds at most | Accepted |
| AGT-09 | Chunks at headings and rich blocks, with a context line from metadata | Changed by integration: WS1 field names (C14) |
| AGT-10 | `#id` for targets; the WICG `:~:text=` directive for quotes; `:~:tavola-row=` for dataset rows | Changed by integration: no paragraph ids; "HTML export" means pre-render (C17, C22) |
| AGT-11 | W3C Web Annotation citations with a target hash; five re-anchor outcomes | Accepted |
| AGT-12 | Rich block ids are required; heading ids are written when a tool first links to the section | Changed by integration: no paragraph ids in v1 (C17) |
| AGT-13 | A thin TypeScript reference indexer on SQLite FTS5 and sqlite-vec, with an MCP server | Accepted (C31) |

#### 4.6.2 Validator

```mermaid
flowchart LR
  IN["File bytes"] --> P["1 Parse"]
  P --> S["2 Structure"]
  S --> SC["3 Schema"]
  SC --> R["4 References"]
  R --> C["5 Content"]
  C --> SA["6 Safety"]
  SA --> A["7 Accessibility"]
  A --> D["8 Deck fit"]
  D --> DG["Diagnostics"]
  DG --> CLI["CLI: text, agent, JSON, SARIF"]
  DG --> LSP["LSP server"]
  DG --> MCP["MCP tool: validate"]
  DG --> FX["Fixer"]
  FX --> IN
```

The safety stage never skips. A stage that fails for one block skips the later stages for that block only. The viewer runs stages 1 to 6 for its fallback decisions. It runs stages 7 and 8 when the reader opens the problem panel. The deck-fit stage runs with `--profile deck` and in the deck view's problem panel.

Each diagnostic has a rule id, a level and a message. Its location has UTF-8 byte offsets, a line, a column, a block id and a JSON Pointer into the block body. A fix has one of three levels: `machineApplicable`, `maybeIncorrect` or `hasPlaceholders`. `tavola check --fix` applies only the first level, up to 10 passes. Messages follow one template: what is wrong, where, and the exact change.

```text
tavola check [--format text|agent|json|jsonl|sarif] [--fix] [--diff] [--degrade]
             [--fail-on error|warning|note] [--profile doc|deck] [--base <git-ref>] <path>...
Exit codes: 0 clean, 1 findings at the fail level, 2 usage error, 3 internal error
```

| Speed target | Value | Gate |
|---|---|---|
| CLI, one 20 KB file | 50 ms or less | EXP-06 |
| LSP, after an edit, files up to 1 MB | 100 ms or less at the 95th percentile, by a re-check of changed top-level blocks only | EXP-06 |
| CI, 1,000 files of 20 KB | 15 s or less on four cores | EXP-06 |

#### 4.6.3 Fence repair

Agents often break fences: in LatentMD, 38.0% of valid outputs had a wrong fence boundary. The validator repairs fence errors before any model round, in six steps (C18):

1. Delete a fence that wraps the whole file.
2. Pair fences by intent: a fence with an info string always opens a level.
3. Close a rich block that holds a fence line, at the last point where its body still parses.
4. Put a stray end fence inside the Markdown example before it.
5. Lengthen outer fences to one more than the longest inner run, from the innermost pair out.
6. Close each block that is still open at the end of the file.

Then the R5 check parses the result again. The validator offers the fix only if the result has no unclosed fence and no new diagnostic. Steps 5 and 6 are `machineApplicable`. Steps that guess an end position are `maybeIncorrect`, so an agent must confirm them.

#### 4.6.4 Agent Skill

The Agent Skill is a package for writing agents (AGT-08). It holds:

- a core instruction file of 4,500 tokens or fewer: the file skeleton, the three core blocks and the rules that agents break most often;
- the JSON Schemas of the front matter and each block;
- complete examples, such as [the example file](examples/quarterly-review.tavola.md);
- the bundled `tavola check --format agent` command.

The repair loop: write, run `--fix`, send the diagnostics that stay to the model, and repeat. After three model rounds, the agent runs `--degrade`, which replaces each block that still has errors with its fallback. Then the agent reports the rest to a person.

#### 4.6.5 Search profile and citations

The search profile is normative, with conformance tests (AGT-09):

- A chunk never crosses a heading or a rich block boundary.
- Each rich block is one chunk. A dataset of more than 50 rows splits into groups of 50, with the header in each group.
- A section chunk of more than 400 words splits at paragraph boundaries.
- Each document has one `meta` chunk from its front matter.
- A chunker indexes the text that the doc view shows. It never indexes front matter syntax, raw HTML, HTML comments or link destinations.

Each chunk gets a context line from metadata, at no model cost:

```text
Document: Q4 2026 revenue review (2026-12-11). Section: Q4 2026 revenue review > Revenue by quarter. Summary: Revenue, margin and risks for Q4 2026.
```

The index text of each block type comes from CMP-18. A chart chunk holds its title, description, type, axes and the encoded data as a Markdown table. A diagram chunk holds one line for each edge. Search sees nothing that the reader cannot see.

A citation is a W3C Web Annotation `SpecificResource`: a fragment selector refined by a quote selector and a position selector, plus a target hash (AGT-11). Re-anchor gives one of five outcomes: `exact`, `moved`, `changed`, `relocated` or `orphaned`.

| Link | Target |
|---|---|
| `review.tavola.md#revenue` | A section, by its explicit id |
| `review.tavola.md#revenue-by-quarter` | The same section, by its slug |
| `review.tavola.md#revenue-2026` | A chart, by its id |
| `review.tavola.md#revenue:~:text=rose%20in%20each%20quarter` | A quote inside the section |
| `review.tavola.md#sales-2026:~:tavola-row=2-3` | Rows 2 and 3 of a dataset |

#### 4.6.6 Reference indexer and MCP server

Tavola ships both a search profile and a thin reference indexer (AGT-13). The indexer is TypeScript and shares the validator core. It keeps one SQLite file in the user cache folder, with FTS5 for keywords and sqlite-vec for vectors. It updates by file hash and chunk hash. With no embedding model, it serves keyword search only. In a local test, a hybrid query over 100,000 chunks took 56 ms on one core.

The MCP server has six tools: `search`, `get`, `outline`, `resolve_citation`, `validate` and `status`. Each result has an anchor, a quote, a citation object and the provenance envelope of SEC-16. The indexer never fetches declared sources or links. It is a proof of the profile, not a product.

#### 4.6.7 Why this design

Agents are two of the six users, so the tools for them get the same care as the viewer. One validator core serves every front end. Thus an agent that checks a file through MCP gets the same result as an editor, a CI job and the viewer. A file that passes the check displays as the author expects.

The diagnostics speak to agents. Each one names the rule, the exact byte range and the JSON Pointer into the block. Each message says what is wrong and gives the exact change. The agent format caps the list at 20 items, so that a long list does not fill the model's context.

Fixes that cannot change the meaning apply with no model round. Fixes that guess intent need the agent's confirmation.

The search profile uses what the format already knows. Headings and rich blocks give natural chunk boundaries. The front matter gives a context line at no model cost. Each chunk has exactly one anchor, so each search hit can become a link. The index text of a block is a fixed function of its source. Thus a quote in a citation always matches the text that a reader can see.

Citations use web standards. A link with `#id` works on GitHub, in the viewer and in a pre-render. The text directive marks a quote in current browsers. The W3C annotation object keeps the quote and a hash, so a citation still shows its passage when the target moves.

The reference indexer proves that the profile works. It is small on purpose: SQLite, one file, a replaceable embedding model and six MCP tools. Current tools such as qmd and ck can adopt the profile, and then the reference tool can shrink to tests.
### 4.7 Packaging, versions and extensions

Detail: [06 Packaging, governance and implementation](analysis/06-packaging-governance-implementation.md).

#### 4.7.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| PKG-01 | Assets go in one final HTML comment: one header line for each asset, then base64 lines | Changed by integration: the asset section is the last region; the signature is on line 2 (C10) |
| PKG-02 | A Zipdown-compatible profile with a two-way converter, not the Zipdown container | Accepted |
| PKG-03 | The single file and the folder form; no ZIP form in v1 | Accepted |
| PKG-04 | The suffix `.tavola.md` | Accepted (C09) |
| PKG-05 | The media type `text/markdown; charset=UTF-8; variant=tavola`, registered with IANA, with the AGT §6.9 fragment grammar | Accepted |
| PKG-06 | The front matter line `tavola: MAJOR.MINOR`, read by a fixed line grammar | Accepted; the writer quotes the value (C28) |
| PKG-07 | `MAJOR.MINOR` versions with no `minVersion`; `0.N` for drafts | Accepted |
| PKG-08 | Ignore unknown content on read, keep it on save, warn by declared version | Accepted |
| PKG-09 | Three fallback levels and a banner for absent required extensions | Accepted |
| PKG-10 | Extension names `prefix.name` with a registered prefix | Accepted |
| PKG-11 | Pins as `name: VERSION sha256:HEX`, with a `requires` list | Accepted (C29) |
| PKG-12 | One Wasm component for each extension, through OCI registries, installed ahead of time | Accepted |
| PKG-13 | Extension releases signed with Sigstore; trust levels and an organisation policy file | Accepted |

#### 4.7.2 Assets

The asset section is the last region of a file (PKG-01, C10):

```text
<!-- tavola-assets
asset assets/regions.png image/png 70 sha256:4977…e1581
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhf
DwAChwGA60e6kgAAAABJRU5ErkJggg==
-->
```

- The section starts at the last line that is exactly `<!-- tavola-assets` and ends at the next line `-->`. Only empty lines MAY follow it.
- Each entry has a header line `asset PATH MEDIA-TYPE SIZE sha256:HEX`, then canonical base64 in lines of 64 characters.
- Paths start with `assets/` and use lowercase ASCII. Producers sort entries by path.
- The parser never passes the section to the Markdown parser. A body edit never breaks the section.
- The body links an asset by its relative path: `![Revenue by region](assets/regions.png)`.
- A viewer verifies the size and the hash before it shows an asset. A failed asset shows as a placeholder with its alt text.
- Media types: PNG, JPEG, WebP, AVIF, GIF, SVG (as an image only), CSV, JSON and plain text.

In the folder form, a link `assets/P` resolves first to the embedded asset, then to the sibling file. `tavola git-textconv` shows assets as header lines in Git diffs.

#### 4.7.3 Versions and fallback

A minor version only adds. It never removes a feature or changes the sense of current syntax. Only a major version removes a feature, and viewers MUST show the previous major version for five years (PKG-07). A viewer shows a file with a newer minor version, with a short notice.

```mermaid
flowchart TD
  O["Viewer opens a file"] --> M{"Major version supported?"}
  M -->|"no"| L1["Level 1: plain Markdown under Tavola safety rules, with a banner"]
  M -->|"yes"| R{"Required extensions installed?"}
  R -->|"no"| BN["Document banner; export needs confirmation"]
  R -->|"yes"| K{"Block type known and valid?"}
  BN --> K
  K -->|"no"| L2["Level 2: placeholder with fallback content and source"]
  K -->|"yes"| P{"Unknown top-level field?"}
  P -->|"only under hints"| L3["Level 3: ignore it, keep it on save"]
  P -->|"other"| L2
  P -->|"none"| D["Draw the block"]
  L3 --> D
```

The diagram merges PKG-09 and CMP-01. CMP-01 decides that an unknown top-level field of a block gives the placeholder, because an ignored data field can change what a chart means. Only keys under `hints` are ignorable. An unknown front matter key is level 3.

#### 4.7.4 Extension names, pins and distribution

| Step | Rule |
|---|---|
| Name | `prefix.name`; prefix `[a-z][a-z0-9]{1,15}` from a first-come registry. Reserved prefixes: `tavola`, `ext`, `x`, `test`, `example`. |
| Pin | `extensions: {acme.waterfall: "2.1.0 sha256:<64 hex>"}`; `requires` lists the names that the document needs |
| Package | One Wasm component with the custom sections `tavola-manifest`, `tavola-schema` and optional `tavola-docs` |
| Publish | Any OCI registry, layer type `application/wasm`; a cosign keyless signature from CI with SLSA provenance |
| Install | `tavola ext install NAME@VERSION` pulls by digest, verifies the signature, the policy and zero imports, then stores `sha256/HEX.wasm` |
| Run | The viewer loads by pinned digest, with no network. A web viewer serves approved extensions from its own origin. |

Agents write the name and the version. `tavola check --fix` adds the hash. Validators read the schema section and never run the component.

#### 4.7.5 Why this design

A Tavola file must survive the tools that people already use: mail clients, Git, GitHub, editors and formatters. WS6 tested six asset layouts in 12 library set-ups and two formatters.

Inline data URIs put long lines into the prose. Fenced blocks showed the payload in every tool. Link reference definitions looked clean, but mdformat deleted the assets. The final HTML comment was hidden in 10 of 12 set-ups, and both formatters kept it. A body edit never touches it.

The suffix `.tavola.md` keeps `.md` last, so every operating system and editor treats the file as Markdown. The middle word tells a person that the file is a Tavola file. The media type variant and the version line tell software the same thing.

The version line uses a fixed line grammar, not the YAML value. Every YAML parser that WS6 tested turned `1.10` into 1.1. A line grammar gives the same answer in every language. The writer still quotes the value, so that generic YAML tools keep it as text.

Versions follow glTF: a minor version only adds, and a viewer shows each unknown block as a visible placeholder. Thus an old viewer never hides new content without a sign. Files do not declare a minimum version, so authors and agents write one value only.

Extensions follow the same rule as the core. A name with a registered prefix stops collisions. An exact version with a SHA-256 pin stops a new release that would replace the code that the author tested. The installer checks the signature and the zero-import rule before a viewer can load the component. A viewer never fetches an extension at display time.
### 4.8 Implementation and conformance

Detail: [06 Packaging, governance and implementation](analysis/06-packaging-governance-implementation.md), [08 Browser rendering §5](analysis/08-browser-rendering-architecture.md).

#### 4.8.1 Decisions

| ID | Final decision | Status |
|---|---|---|
| PKG-14 | Executable specification examples, extracted into a JSON suite | Accepted |
| PKG-15 | Seven conformance classes and BCP 14 requirement IDs | Changed by integration: Exporter is PDF only; Browser Viewer has three profiles (BRW-08) |
| PKG-16 | CC BY 4.0 (specification), Apache-2.0 (code), CC0 (tests), OWFa 1.0 (patents), a trademark policy | Accepted |
| PKG-17 | Staged RFCs; a move to a JDF project after v1 | Accepted |
| PKG-18 | One TypeScript core; native in JavaScript hosts, Wasm in Go and Python | Changed by integration: E-PKG-2 gate in M0; no `export-pptx`; the indexer is TypeScript (C08, C21, C31) |
| PKG-19 | One browser package with entry points, size budgets and lazy chunks | Changed by integration: native model, BRW-04 budgets, open shadow root (C07, C19) |
| PKG-20 | One monorepo with a read-only suite mirror | Accepted |
| PKG-21 | Release after milestones M0 to M4 | Changed by integration: see [§8.3](#83-roadmap) |

#### 4.8.2 One core, several hosts

```mermaid
flowchart TB
  SUITE["Conformance suite: JSON cases"]
  CORE["@tavola/core: TypeScript, ES2022, no I/O"]
  CORE --> VIEW["@tavola/view: renderer, frames, chunks"]
  CORE --> NODE["Node: CLI, LSP, PDF export, indexer, MCP"]
  CORE --> WASM["tavola-core.wasm (Javy)"]
  WASM --> GO["Go on wazero: CLI, extension store"]
  WASM --> PY["Python on wasmtime: CLI"]
  SUITE -.-> VIEW
  SUITE -.-> NODE
  SUITE -.-> GO
  SUITE -.-> PY
```

All text semantics live once in `@tavola/core`: region split, version detection, parse, typed tree, validation, fixes and canonical output. The core is pure ES2022, with no I/O and no runtime code generation. One parser removes parser differentials, which an attacker can use to pass a check and still deceive the reader (PKG-18).

| Package | Purpose |
|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | Parser, validator, fixes, producer, asset section, JSON Schemas |
| `@tavola/view` | The renderer, its chunks, `tavola-viewer.html` and `tavola-csp.json` |
| `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | Chart compiler, Mermaid host, extension host |
| `@tavola/export-pdf`, `@tavola/cli`, `@tavola/lsp`, `@tavola/index` | PDF export, CLI, language server, reference indexer and MCP server |
| Go: `tavola`, `assets`, `extstore`, `cmd/tavola` | Embedded core, native asset reader, OCI and Sigstore store, static CLI |
| Python: `tavola` | Embedded core and CLI |

The parser sits behind `parse(bytes): Tree` (BRW-03). Thus a faster parser that passes 100% of the parser cases can replace micromark in one host, with no format change.

The module interface of the renderer:

```ts
export type ViewName = "doc" | "deck";
export type Isolation = "frames" | "frame" | "origin";

export interface RenderOptions {
  view?: ViewName;                        // default "doc"
  theme?: string;                         // a theme name; never a URL
  policy?: ViewerPolicy;                  // external data policy; default: deny
  isolation?: Isolation;                  // default "frames" (srcdoc engine frames)
  rendererOrigin?: string;                // required when isolation is "origin"
  idMode?: "prefixed" | "plain";          // default "prefixed" in M1, "plain" in M2 and M3
  slide?: string;                         // heading id to open in the deck view
  onDiagnostics?: (d: Diagnostic[]) => void;
}

export function render(element: HTMLElement, source: Uint8Array | string,
                       options?: RenderOptions): Promise<RenderHandle>;
```

#### 4.8.3 Conformance classes

| Class | What it does | Required tests |
|---|---|---|
| Parser | Bytes to version, typed tree and verified assets | Parser |
| Producer | Canonical save, pins, preservation of unknown content | Parser, Producer |
| Validator | Diagnostics and fixes | Parser, Validator |
| Viewer | Doc and deck views with fallback and safety rules | Parser, Viewer |
| Browser Viewer | A Viewer in current Chromium, Firefox and Safari and their previous majors, in the Embedded, Standalone or Pre-render profile | Parser, Viewer, Browser, leak matrix |
| Exporter | Tagged PDF | Parser, Exporter |
| Indexer | Search chunks, index text and anchors | Parser, Indexer |

A conformance claim needs 100% of the required tests on the public results page. Each case has input bytes, the expected typed tree and the expected diagnostics. Browser tests check observable output only: the display plan JSON, the accessibility tree, the network log and CSP reports. A browser test fails on any request outside the base URL, any CSP or Trusted Types violation, or a chunk above its budget. Normative text uses BCP 14 capitals with IDs such as `R-PKG-012`, and CI fails when a requirement has no test.

#### 4.8.4 Governance

The specification moves by staged RFCs: Idea, Proposal, Draft, Candidate and Accepted (PKG-17). The project releases at most two minor versions each year. The project rejects a specification change whose only reason is an export target (PPT-05). After v1, the project moves to a Joint Development Foundation project, when two organisations have independent parsers and three organisations write RFCs.

#### 4.8.5 Why this design

The team writes Go, TypeScript and Python. A natural plan would give each language its own parser. WS6 rejected that plan, because two parsers always differ in some cases. An attacker can use such a difference: a Go check passes, and the browser shows something else. One core removes the difference.

TypeScript is the core language because the browser is the primary display surface. A Go core would need a WebAssembly download of 2 to 4 MB before the first word shows. A Rust core would add a new language for the team. The TypeScript core starts with the page, and normal browser tools can debug it.

The cost falls on Go and Python. They run the core as WebAssembly in QuickJS, which is slower than V8. WS8 measured micromark at 0.28 MB/s on a table-heavy file in V8, so QuickJS can miss its targets. EXP-06 measures this in M0, before the format freezes.

If it fails, a Go or Python host first calls Node as a subprocess. If that also fails, a Rust parser behind the same interface replaces micromark. Either path keeps one set of format rules, because the conformance suite decides what a correct parser is.

The conformance suite is the real specification of behaviour. Each case is JSON: input bytes, the expected tree and the expected diagnostics. Any implementation in any language can run it. Browser tests check only what a reader or an attacker can observe, such as the display plan, the accessibility tree and the network log.
## 5. Decision register

The register has 113 decision IDs, so it is a separate file: [decision-register.md](decision-register.md). It gives each ID a final status and a one-line statement.

| Analysis | Decisions | Accepted | Changed by integration | Superseded | Rejected |
|---|---|---|---|---|---|
| 01 SYN | 12 | 9 | 2 | 1 | 0 |
| 02 CMP | 19 | 13 | 6 | 0 | 0 |
| 03 VIE | 15 | 10 | 5 | 0 | 0 |
| 04 SEC | 19 | 14 | 5 | 0 | 0 |
| 05 AGT | 13 | 9 | 4 | 0 | 0 |
| 06 PKG | 21 | 16 | 5 | 0 | 0 |
| 07 PPT | 6 | 6 | 0 | 0 | 0 |
| 08 BRW | 8 | 8 | 0 | 0 | 0 |
| **Total** | **113** | **85** | **27** | **1** | **0** |

The integration rejects no whole decision. The integration withdraws five parts of decisions: the `signature` front matter key, the `table` block, Mermaid display frames, the `<details>` mapping and `^id` paragraph markers. The register lists them at its end.
## 6. Conflict resolution log

Each row gives the conflict, the options from the analyses, the resolution and the reason. The rule for each resolution is:

1. Keep every user decision.
2. Choose the option of the workstream that owns the decision in the brief (§4).
3. Prefer measured evidence to an estimate.
4. Where no analysis covers a gap, record an open item in [section 9](#9-open-questions-and-open-items).

### 6.1 Browser rendering and isolation

| ID | Conflict | Options | Resolution | Reason |
|---|---|---|---|---|
| C01 | Converter or native rendering (user open decision) | A converter at build, on a server or on the reader's computer; native rendering in the reader's browser; hybrids | Native rendering, with a same-code pre-render as a cache (BRW-01, option H2) | Safety comes from the reader's own renderer, so it holds for files from anyone. One renderer gives no drift. Agents always get the source. See [§4.4](#44-browser-rendering). |
| C02 | Frame form for engines. SEC-02: "never use `srcdoc`", use a cookieless renderer origin. BRW-02: `srcdoc` frames with their own CSP. | A. `srcdoc` frame, `sandbox="allow-scripts"`, own `<meta>` CSP. B. Frame from a separate renderer origin. | A by default. B is the `isolation="origin"` option for hosted viewers. SEC-02 is changed. | SEC-02 feared that a `srcdoc` frame takes the host policy. BRW test P1 showed that the frame's own CSP still blocks all 7 tested channels under a host with no CSP. Only A works offline and from `file:`, which the standalone viewer needs. The test covered Chromium only, so EXP-03 gates the safety claim for each browser engine. |
| C03 | Mermaid output. CMP-19: a display frame for each diagram. SEC-12 and BRW: `<img>`. | Display frame with `srcdoc`; `<img>` from `blob:` | `<img>` from a `blob:` URL | BRW test P5 and P7 drew the SVG as an image with 0 canary hits. An image cannot run script or load URLs. It also costs no frame for each diagram. |
| C04 | Where Vega runs. CMP-19: a Worker from the page. SEC-13 and BRW: a Worker inside the scene frame. | Page Worker; Worker in an opaque-origin frame | Worker inside the sandboxed scene frame | BRW test P8 ran Vega there with no `'unsafe-eval'`. A defect in Vega then cannot reach the page origin. |
| C05 | DOM id prefix. SEC-03: `tav-` on every id. AGT and BRW: the prefix breaks `#id` links in a page with no script. | Prefix always; never; by mode | Prefix in M1 only. M2 and M3 write the author id unchanged (BRW-02 id mode). | DOM clobbering needs a script that reads named properties. In M2 and M3 Tavola controls every script, and a lint rule bans named lookups. In M1 the host page has unknown scripts. |
| C19 | Element name and shadow root. SEC-02: `<tavola-doc>`. PKG-19: `<tavola-view>`, closed shadow root. BRW-02: open shadow root. | Two names; open or closed root | `<tavola-view>` with an open shadow root | A shadow root is a style boundary, not a security boundary. A closed root gives no protection and blocks test tools. |
| C20 | Pre-render script. PKG-19: "no script" and "MAY load the web component". SEC-02 M3: an optional first-party script. | One profile; two profiles | Two Pre-render profiles: `static` (no script) and `enhanced` (one pinned enhancer) | Each profile then has exact tests (BRW-08). |

### 6.2 Versions, sizes and speed

| ID | Conflict | Options | Resolution | Reason |
|---|---|---|---|---|
| C06 | Engine pins. SYN tested Mermaid 11.17.2. CMP-12: reference 12.4.1, any later 12.x that passes the suite, ELK layout. SEC-12: one pin for each Tavola minor. BRW-04: exact pins in each release, dagre. | Pin for each format version; pin for each renderer release; a range | **Two-level policy.** The specification names reference versions: Mermaid 12.4.1, Vega 6.4.2, Vega-Lite 6.5.0, vega-interpreter 2.3.2. Each renderer release pins exact versions in `tavola-release.json`. A release MUST take a security fix within 7 days for a HIGH or CRITICAL advisory. Conformance is structural, not pixel exact. A new Mermaid major needs a Tavola minor and a passing diagram suite. Layout: `dagre` in the locked configuration. | Exact pins give reproducible display. The 7-day rule (SEC-12) keeps the safety claim. Structural tests (CMP-12) let patches through. Mermaid 11.17.2 was only a test version in SYN. Dagre makes the diagram chunk 2.7 times smaller (BRW-04). EXP-08 compares dagre and ELK on grouped diagrams. |
| C07 | Size budgets (gzip). CMP-19: core 60 KB, Mermaid under 700 KB. PKG-19: 120, 350, 900, 40 KB. BRW-04: 120, 300, 300, 40 KB, measured. | Three budget sets | BRW-04 measured budgets: `view.js` 120 KB (target 90 KB), `chart.js` 300 KB, `diagram.js` 300 KB, `exthost.js` 40 KB, `tavola-viewer.html` 900 KB | BRW measured 284 KB for Vega with Vega-Lite and 261 KB for the Mermaid subset with dagre. The other budgets were estimates. If EXP-08 needs ELK, the diagram budget becomes 750 KB. |
| C08 | Parser speed. micromark ran 0.8 MB/s on prose (AGT) and 0.28 MB/s on tables (BRW). PKG-19 asks for a 50 KB file in 150 ms on a laptop. PKG-18 runs the TypeScript core as Wasm in QuickJS for Go and Python, which is slower than V8. | A. Keep the TypeScript core. B. Rust parser in Wasm (md4c ran 41.7 MB/s). C. markdown-it tokens. | A, behind the interface `parse(bytes): Tree` (BRW-03). Parse in a Worker above 256 KB. Replace the `yaml` library with a Tavola YAML subset parser. The PKG-18 Wasm plan for Go and Python **stands with a gate**: run E-PKG-2 in M0, not M1. If it fails, use a Node subprocess first (PKG-18), then a Rust parser behind the same interface (BRW-03 option B). The LSP re-checks only changed top-level blocks (AGT §6.1). | One parser avoids parser differentials, which are a security risk (PKG-18). The interface keeps option B cheap. EXP-06 measures all three targets in M0, before the format freezes. |
| C09 | File suffix. Brief, SYN, SEC: `.tav.md`. PKG-04: `.tavola.md`. | `.tav.md`; `.tavola.md` | `.tavola.md` | WS6 owns the suffix. The name is clear to readers, and no tool needs a short suffix. |
| C23 | Resource limits. CMP: 100 charts, 50 diagrams, 2 MiB of dataset text; diagram 150 nodes and 300 edges. SEC-17: 300 nodes, 500 edges, `maxEdges: 500`. PKG: 256 assets, 16 MiB each. AGT assumed 10 MiB a file. | One table; vocabulary limits on top | SEC-17 is the safety ceiling for all viewers. The tighter CMP-11 diagram limits are schema rules of the `mermaid` block. The locked Mermaid configuration uses `maxEdges: 300`. Asset limits: 100 assets, 8 MiB each, 24 MiB in total (SEC-17). | WS4 owns resource limits. A vocabulary can be stricter than the ceiling, never looser. |

### 6.3 Syntax and document model

| ID | Conflict | Options | Resolution | Reason |
|---|---|---|---|---|
| C10 | Signature place. SEC-14: line 2, as a YAML comment. PKG-01: after the asset comment. SYN-07: a `signature` front matter key. | Line 2; file end; YAML key | Line 2 (SEC-14). The asset section is the last region of the file. The `signature` key is withdrawn. | WS4 owns the signature block. C2PA 2.4 A.9 requires the block inside the front matter when a format has front matter. The A.9 multi-line form failed in 5 of 5 YAML parsers, and the one-line comment passed in all 5. |
| C11 | Slide breaks. SYN interface: key them on `***`. VIE-02: any thematic break makes a continuation slide; VIE interface asks for `---` with blank lines. | Key on `***` only; key on the thematic break node | The deck keys on the **thematic break node**, in any of its three forms. The canonical writer writes `***` (SYN W06). | Readers must accept all of CommonMark. The node is the same for `---`, `***` and `___`. `***` cannot become a setext underline, so the writer avoids the hazard. |
| C12 | `[!…]` names. VIE-04 adds five view markers. SYN-01 adds five GitHub alerts. VIE asks whether alerts are v1. | One registry; two | One registry of ten names: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, `slide`, `slide-only`, `notes-only`, `doc-only`, `layout`. Alerts are v1 callouts. | SYN-01 decided alerts for v1. One registry stops a name collision. The requirements defer titled callout containers, not GitHub alerts; see open question Q4. |
| C13 | HTML comments and hidden content. SYN-08: comments never show. SEC-04: show a "Hidden comment" marker; map `<details>` too. AGT: the index skips comments. | Hide; show as text; show as a marker | Three fixed comment forms are structure, not content: the heading id comment, the asset section and the signature line. Every other HTML comment shows as a closed "Hidden comment" marker that the reader can open. Agents get it with the label `hidden: html-comment`. The index does not include it. Map four tags (SYN-08). `<details>` waits for a minor version. | WS4 owns hidden content. The rule "the reader and the agent see the same content" (SEC-16) needs a reader path to each comment. WS1 owns the tag list, and SYN-08 makes more tags an additive change. |
| C14 | Front matter names and keys. SYN-07: `topics`, `audience`, `updated`, `lang`. AGT §6.8: `topic`, `readers`, `modified`, `language`. Also `tavola` quoting, `extensions`, `sources`, `theme`, `deck` and `signature`. | Per row in [§4.1.4](#414-front-matter) | WS1 names. `tavola` is read from the raw line; the writer quotes it. `extensions` and `requires` follow PKG-11. `sources` follows SEC-07, plus the SYN-07 `blocks` list. `deck.slide-level` follows VIE-01. `signature` is withdrawn. | WS1 owns the schema. WS6 owns pins, WS4 owns sources, WS3 owns the deck key. |
| C15 | Data table block. SYN example: `table` with a payload and a `fields` list. CMP-06: `dataset` with a YAML `fields` map and a `csv` literal. SEC example: `dataset` with `data:`. | `table` payload; `dataset` mapping | `dataset`, CMP-06 shape | WS2 owns the vocabulary. One JSON Schema covers the body, and a chart can hold the same object inline. |
| C16 | Mermaid id. SYN example: a header with `id`, `title`, `description`. CMP-11: a header with only `id`; `accTitle` and `accDescr` are required. AGT: a YAML body with a `mermaid` key. | Three forms | CMP-11: a `---` header with only `id`, then the diagram with `accTitle` and `accDescr` | The Mermaid header accepts few keys, and `title` is a Mermaid configuration key. `accTitle` and `accDescr` also go into the SVG. GitHub still draws the block (EXP-08 confirms). |
| C17 | Paragraph ids. AGT-10 and AGT-12 assume `^id` paragraph markers. SYN-06 rejects them. | `^id`; reserved comment; none | No paragraph ids in v1. Quotes address passages inside a section. The comment form is reserved. | `^id` showed as text in 7 of 7 parser set-ups (SYN-06). The WICG text directive already works in browsers. |
| C18 | Fence repair. SYN-12: rules R1 to R5. AGT-06: six steps with fix levels. | Two procedures | One procedure: the six AGT-06 steps, with the SYN-12 R5 re-parse check as the final gate. Diagnostic names follow the WS5 registry (`fence.*`). | AGT-06 covers two more cases (an unclosed rich block, a stray close) and was tested on 11 cases. WS5 owns the fix model, and WS1's rules define the target result. |
| C24 | Theme names. VIE-13: reverse domain, such as `com.example.brand`. SYN-07 and WS3's own interface: the WS6 rule `prefix.name`. | Reverse domain; `prefix.name` | `prefix.name`, such as `acme.brand`. Built-in themes have no dot: `tavola`, `tavola-contrast`. | One naming rule for extensions and themes. The registered prefix already identifies the owner. |
| C25 | The `source` key. CMP-06: provenance text on a dataset. SEC example: a reference to a declared external source. | One key, two meanings; two keys | `source` on a dataset is provenance text only. A `sources` entry names the blocks that it refreshes in its `blocks` list (from SYN-07). | One word for one meaning. The SYN-07 `blocks` property links the declaration and the block with no new key. |
| C28 | Version quoting. SYN W02: write `tavola: "1.0"`. PKG-06: `tavola: 1.0`, read by a line grammar. | Quoted; unquoted | Parsers read the raw line and accept both. The canonical writer quotes the value. | A generic YAML tool reads `1.10` as 1.1. The quotes protect tools that do not use the line grammar. |
| C29 | Extension pins. SYN-07: a list of objects with `required`. PKG-11: a map `name: VERSION sha256:HEX` and a `requires` list. | Two shapes | PKG-11 | WS6 owns pins. |

### 6.4 Components, views and the removed exports

| ID | Conflict | Options | Resolution | Reason |
|---|---|---|---|---|
| C21 | PowerPoint text in the analyses | Keep; delete | Delete. Void: the CMP §5.1 `export.pptx` and `export.html` fields and the export hints; the Office slot names in CMP-12 and the CMP interfaces; "native in PowerPoint" (CMP-03); the PowerPoint row of SEC §6.10 and SEC-18; `@tavola/export-pptx` and the M3 "PowerPoint" item (PKG-18, PKG-21). | User decision 2 and PPT-01, PPT-04. |
| C22 | HTML-export text | Keep; reword | "HTML export" in AGT-10, "static HTML" in SEC-02, the converter column of VIE-07 and the [WS8] rows of PKG-19 now mean the Pre-render profile of the same renderer. | User decision 1 and BRW-01. HTML is a display mode, never an export. |
| C26 | Scene colour roles. CMP-15 and CMP-17: `accent1` to `accent6`, at most 6 colour groups. VIE-10: semantic roles and 8 categorical colours. PPT-A03: take the limit from the palette and from tests. | 6 Office accents; 8 palette colours | Scene paint uses VIE-10 role names. Colour groups use `chart.category-1` to `chart.category-8`. The v1 limit is 8 groups; EXP-11 can lower it. | PPT-A01 and PPT-A03. The six-accent limit came from Office. |
| C27 | Long tables on slides. VIE-06: show 8 of more than 24 rows. PPT-A07: scroll and sort in the deck; cut rows only in PDF. | Cut; scroll | The deck view shows the full table, with scroll and sort. Deck PDF shows the first 8 rows and a line with the count of the other rows. | PPT-A07. The browser renderer has font metrics and interaction. |
| C31 | Indexer language. AGT-13: TypeScript, on the validator core. PKG-18 table and PKG interfaces: Python `tavola-index`. | TypeScript; Python | TypeScript (AGT-13). Python gets the indexer through the core in Wasm only if a user asks. | WS5 owns the indexer. TypeScript runs the core natively, with no Wasm cost (C08). |
| C32 | Unknown block properties. PKG-08 and PKG-09: level 3, ignore and keep. CMP-01: an unknown top-level field gives the placeholder; only `hints` keys are ignorable. | Ignore; placeholder | CMP-01 for block bodies. PKG level 3 applies to `hints` keys and to front matter keys. | An ignored data field, such as a future `filter`, can change what a chart means with no sign to the reader. WS2 owns the catalogue rules. |
| C30 | Doc PDF engine. PPT §6 says WS3 chose Typst. VIE-15 chose headless Chromium. | Typst; Chromium | Headless Chromium prints the `static` pre-render, with JavaScript off and the network blocked | VIE-15 is the current WS3 record. One page contract serves screen and paper. VIE open question 1 can reopen Typst (Q5). |
## 7. Requirements traceability matrix

Each requirement item maps to the decisions that meet it and to the experiment that proves it. Section 8.2 defines the experiments.

### 7.1 Features

| Group | Feature | Decisions | Proof |
|---|---|---|---|
| Writing | Markdown at heart | SYN-01, SYN-03, SYN-08, PKG-06 (plain mode) | EXP-02, EXP-18 |
| Writing | Rich blocks by name | SYN-02, SYN-04, CMP-02, CMP-06, CMP-11 | EXP-01 |
| Writing | Check before sharing | AGT-01 to AGT-07, SEC-16, SEC-17 | EXP-01 |
| Writing | Predictable for agents | SYN-11, AGT-06, AGT-08, CMP-01 | EXP-01 |
| Visuals | Charts and data tables, with sorting and hover detail | CMP-02 to CMP-10, CMP-05, BRW-05 | EXP-07, EXP-11 |
| Visuals | Diagrams | CMP-11 to CMP-13, SEC-12, BRW-04 | EXP-08 |
| Visuals | Doc and deck from one file | VIE-01 to VIE-09, BRW-06 | EXP-09 |
| Visuals | Consistent look | VIE-10 to VIE-14 | EXP-20 |
| Knowledge | Searchable by meaning | AGT-09, AGT-13, CMP-18 | EXP-05 |
| Knowledge | Precise citations | SYN-06, AGT-10 to AGT-12 | EXP-17, EXP-15 |
| Knowledge | Self-describing | SYN-07, AGT-09 (context line) | EXP-05 |
| Safety | Safe to open from anyone | SEC-01 to SEC-06, SEC-16, SEC-19, BRW-02 | EXP-03 |
| Safety | Self-contained by default | SEC-07, SEC-08, PKG-01, BRW-04 | EXP-03, EXP-04 |
| Extending | New components, same safety | CMP-14, CMP-15, SEC-09 to SEC-11, PKG-10 to PKG-13 | EXP-12 |
| Extending | Graceful fallback | CMP-16, PKG-08, PKG-09 | EXP-11 |

### 7.2 Users

| User | Main needs met by | Proof |
|---|---|---|
| Authors | SYN-11, VIE-01 to VIE-05, AGT-01 (LSP), BRW-07 | EXP-09 |
| Writing agents | SYN-02, AGT-02, AGT-05, AGT-06, AGT-08, CMP-02 | EXP-01 |
| Retrieval agents | AGT-09 to AGT-13, SEC-16 (provenance), BRW-01 (source access) | EXP-05, EXP-17 |
| Readers | VIE-08, VIE-09, BRW-05 to BRW-07, CMP-16, CMP-17, SEC-15 | EXP-11, EXP-16 |
| Security and platform owners | SEC-01 to SEC-19, BRW-02, BRW-08, PKG-13 | EXP-03, EXP-04, EXP-14 |
| Extension builders | CMP-14 to CMP-16, SEC-09 to SEC-11, PKG-10 to PKG-13 | EXP-12 |

### 7.3 Principles, scope and open questions

| Item | Decisions | Proof |
|---|---|---|
| P1 Safe by construction | SEC-03, SEC-04, CMP-04, CMP-15, VIE-14, BRW-05 | EXP-03 |
| P2 Plain text first | SYN-01, SYN-06, VIE-04, PKG-01 | EXP-02 |
| P3 Agents are first-class users | AGT-01, AGT-08, AGT-10, BRW-01 | EXP-01, EXP-05 |
| P4 One source, many views | SYN-10, VIE-07, CMP-18, BRW-01 | EXP-15 |
| P5 Browser first | BRW-01 to BRW-08, PPT-02, PPT-05 | EXP-03, EXP-06, EXP-07 |
| v1 scope: PDF the only export | VIE-15, SEC-18, PPT-03 | EXP-10 |
| v1 scope: no PowerPoint or Word export | PPT-01, PPT-04, PPT-06 | Decision register audit |
| Open question: signing | SEC-14, SEC-15 | EXP-13; see Q1 |
| Open question: exports | Closed by the user: PDF only | — |
| Open question: reference search tool | AGT-13: a search profile and a thin reference indexer | EXP-05; see Q2 |
## 8. Risks, validation experiments and roadmap

### 8.1 Main risks

| # | Risk | Effect | Control | Experiment |
|---|---|---|---|---|
| R1 | Firefox or WebKit does not apply a `srcdoc` frame's own CSP to its Workers, or lets WebRTC out | An engine frame can reach the network in that browser | The safety claim covers a browser only after the leak test. Else that browser uses `isolation="origin"` in hosted modes and restricted mode elsewhere. | EXP-03 |
| R2 | The TypeScript parser is too slow for tables, in QuickJS, or in the editor | First render misses 150 ms; Go and Python checks are slow | Parser interface; a Worker above 256 KB; a Node subprocess, then a Rust parser in Wasm | EXP-06 |
| R3 | Agents write the chart vocabulary, ids or markers wrongly | Invalid files and repair loops | Small vocabulary, schemas, deterministic fixes, Agent Skill | EXP-01 |
| R4 | Dagre draws grouped flowcharts badly | Poor architecture diagrams | Accept ELK and a 750 KB diagram budget | EXP-08 |
| R5 | Popular Markdown viewers show the id comments or the asset payload | Noise in plain tools | Comment forms that 5 of 7 parser set-ups hide | EXP-02 |
| R6 | Mermaid or Vega advisories continue | A renderer defect in a frame | Subset pre-check, locked configuration, frames, 7-day patch rule | EXP-03 nightly |
| R7 | Readers approve every data prompt | Tracking after approval | Policy first, few prompts, static fallback first | EXP-04 |
| R8 | Chromium tagged PDF is weak for long documents | Accessibility gap in handouts; no contents page numbers | veraPDF checks; Typst as a second engine only if needed | EXP-10; Q5 |
| R9 | Readers cannot open an emailed `.tavola.md` file | They ask for HTML or PowerPoint | Viewer web app with a file handler; drag and drop; PDF | EXP-16 |
| R10 | The name "Tavola" is not free | Rename of suffix, media type and packages | Clearance search in M0 | EXP-19 |

### 8.2 Validation experiments

The integration merges 40 experiments from the analyses into 20. The "Source IDs" column keeps the link to the method in each analysis.

| ID | Question | Source IDs | Success criterion | Effort | Milestone |
|---|---|---|---|---|---|
| EXP-01 | Do agents write valid Tavola: fences, ids, front matter, chart, dataset and markers? | SYN E1, CMP E1 and E2, VIE X1, AGT X1 and X2; research experiments 1 and 2 | 95% or more valid before repair; 99% or more after the repair loop; marker placement 95% or more; 0 wrong `machineApplicable` fixes in 200 | 4 person-weeks plus model cost | M0 |
| EXP-02 | Do common viewers and editors hide id comments and the asset section, and keep them on save? | SYN E2, E-PKG-1, E-PKG-4 | Invisible in GitHub, GitLab, VS Code and Obsidian; unchanged after a save in VS Code, Obsidian, Prettier and mdformat | 4 days | M0 |
| EXP-03 | Can any engine frame leak data? | SEC experiment 3, E-BRW-1; research experiment 3 | No DNS query or connection to a canary host for 17 channels in Chromium, Firefox and WebKit, and in each host CSP case | 15–20 days, then 2 days each quarter | M1, M2 |
| EXP-04 | Do readers understand the data prompt and the signature states? | SEC experiment 4; research experiment 4 | 80% state correctly what is sent; 20% or fewer approve an attacker host | 10 days | M2 |
| EXP-05 | Does the search profile retrieve and cite well? | AGT X3; research experiment 5 | The context line cuts top-20 failures by 20% or more; the cited anchor holds the answer in 95% or more of hits | 3 person-weeks | M3 |
| EXP-06 | Is the core fast enough in the browser, the editor and QuickJS? | E-BRW-3, AGT X5, E-PKG-2 | 50 KB file in 150 ms on a 2024 laptop; LSP 100 ms at the 95th percentile for 1 MB; Go and Python 250 ms at the 95th percentile | 2 weeks | M0 |
| EXP-07 | Is a long report fast in the browser? | CMP E7, E-BRW-2, E-PKG-8 | First screen under 2 s on a mid-range phone; no engine for a text-only file; each chunk within its budget | 1 week | M2 |
| EXP-08 | Does the Mermaid subset fit real diagrams, on GitHub too, and is dagre good enough? | CMP E3, SYN E5 | 70% or more of public flowcharts and sequences pass unchanged; GitHub draws the `id` header; dagre not worse than ELK on 50 grouped diagrams | 4 days | M0 |
| EXP-09 | Do the deck rules match what authors want and what fits? | VIE X2, X3, X5 | 80% of slides need no edit; 2% or fewer in-budget slides overflow; no lost slide sync in 10 talks | 10 days | M3 |
| EXP-10 | Is the PDF accessible? | VIE X4 | 90% or more pass veraPDF checks for structure, titles and alt text | 3 days | M3 |
| EXP-11 | Can screen reader users read charts, tables and placeholders? | CMP E5 | 8 of 10 data questions correct; placeholder understood by 5 of 5; 8 colour groups distinguishable | 4 days | M2 |
| EXP-12 | Is the extension runtime practical and deterministic? | CMP E6, SEC-E2, E-PKG-7 | Waterfall extension under 200 KB and 20 ms; same fuel and bytes on five engines; no install-path escape | 3 weeks | M1 |
| EXP-13 | Do C2PA tools accept the line-2 manifest? | SEC-E4 | c2patool and the Tavola verifier both report a valid manifest | 3 days | M3 |
| EXP-14 | Do hidden-text rules give false alarms in real multilingual text? | SEC-E5 | Errors in 1% of files or fewer | 4 days | M4 |
| EXP-15 | Do the pre-render and the live render agree, and do crawlers index pre-renders? | E-BRW-4, E-BRW-5, E-BRW-6 | Identical display plans; text directives work in three browser engines; all 20 test pages indexed | 1 week plus 30 days | M3 |
| EXP-16 | Can readers open an emailed file? | E-BRW-7 | 8 of 10 readers open the deck view within 2 minutes | 3 days | M4 |
| EXP-17 | Do citations survive edits? | AGT X4 | 90% or more not orphaned after ten revisions | 1 week | M3 |
| EXP-18 | Do the YAML readers and the formatter agree? | SYN E4, SYN E6 | Identical JSON in three YAML libraries for 200 cases; a second format run changes no byte | 5 days | M0 |
| EXP-19 | Is the name free? | E-PKG-6 | No blocking mark in Australia, the US and the EU | 2 weeks | M0 |
| EXP-20 | Do real brand palettes pass the contrast gate? | VIE X6 | 80% or more pass, or pass after one colour change | 2 days | M3 |

Other analysis experiments stay with their owners. Examples are SEC-E3 (Vega in Wasm), E-PKG-5 (an independent parser from the specification text), CMP E4 (scene converter parity) and SYN E3 (core name collisions).

### 8.3 Roadmap

The plan tests the hard-to-reverse format first, then the display stack. It assumes five to six engineers (PKG-21).

```mermaid
flowchart LR
  M0["M0 Experiments, draft 0.1 (8 weeks)"] --> M1["M1 Core and suite (8 weeks)"]
  M1 --> M2["M2 Browser viewer and validator (10 weeks)"]
  M2 --> M3["M3 Deck, PDF, extensions, search (12 weeks)"]
  M3 --> M4["M4 Release candidate (6 weeks)"]
  M4 --> V1["v1.0 Public review (4 weeks)"]
```

| Milestone | Content | Exit criteria |
|---|---|---|
| M0 Experiments, draft 0.1 | EXP-01, EXP-02, EXP-06, EXP-08, EXP-18, EXP-19; Mermaid header check on GitHub | Name clear. Draft 0.1 fixes fences, ids, front matter, suffix, version line, assets and fallback. Parser strategy confirmed by EXP-06. 150 specification examples. |
| M1 Core and suite | `@tavola/core`, conformance harness, Go and Python hosts; EXP-03 first run in Chromium; EXP-12 | 100% of 400 parser cases on Node, Chromium, Go and Python. Leak matrix passes in Chromium. IANA template sent. |
| M2 Browser viewer and validator | `@tavola/view` doc view, frames, standalone viewer, script tag and npm entry points; validator, LSP, Agent Skill; EXP-03 in Firefox and WebKit; EXP-04, EXP-07, EXP-11 | Browser tests 100% in three browser engines. Budgets met. Each browser engine has the safety claim or restricted mode. Specification 0.5. |
| M3 Deck, PDF, extensions, search | Deck view and presenter window; PDF export; pre-render and publish action; viewer web app; extension store; indexer and MCP server; EXP-05, EXP-09, EXP-10, EXP-13, EXP-15, EXP-17, EXP-20 | All seven conformance classes in CI. Two signed sample extensions. Specification 0.9 frozen. |
| M4 Release candidate | Security review; governance texts; `1.0.0-rc`; EXP-14, EXP-16 | No open high-severity finding. One external implementer runs the suite. |
| v1.0 | Public review | Four weeks with no high-severity specification issue |

The changes to PKG-21 are:

- The browser model is already decided (BRW-01).
- EXP-06, with E-PKG-2, moves to M0.
- M3 has no PowerPoint work.
- The browser leak test runs in all three browser engines before M2 ends.
## 9. Open questions and open items

### 9.1 Questions for the user

The analyses cannot settle these questions, because each one is a product or scope choice.

| # | Question | Recommendation from the analyses | What changes with the answer |
|---|---|---|---|
| Q1 | Requirements open question: should readers be able to verify who produced a document and that it is unchanged? | Yes, optional and separate from safety: the line-2 signature with a minimal profile and C2PA (SEC-14, SEC-15) | If no, line 2 stays reserved, and EXP-13 and the verifier move after v1. |
| Q2 | Requirements open question: does semantic search ship with a reference tool? | Ship both a normative search profile and a thin reference indexer with an MCP server (AGT-13) | If guidance only, the indexer becomes a test tool, and the Indexer class keeps only the profile tests. |
| Q3 | Which domain and GitHub organisation will the steward use? | None proposed (PKG, AGT open questions) | Schema `$id` values, rule pages, the macOS type identifier and package names |
| Q4 | The requirements put callouts in "Later". Are the five GitHub alerts (`> [!NOTE]` and others) acceptable as v1 callouts? | Yes: SYN-01 adopts them, and GitHub already shows them. Titled callout containers stay later (SYN-09). | If no, alerts show as plain block quotes in v1. |
| Q5 | Must the v1 doc PDF have section titles in page headers and page numbers in its contents list? | No: Chromium print gives one page contract for screen and paper (VIE-15) | If yes, VIE-15 reopens, and Typst becomes a second PDF engine. |

### 9.2 Open items for the workstreams

No analysis covers these gaps. Each has an owner and a milestone.

| # | Item | Owner | By |
|---|---|---|---|
| O1 | Align the scene colour role list with the VIE-10 roles, and add two scatter shapes for groups 7 and 8 | WS2, WS3 | M0 |
| O2 | Move the WS1 `syn.*` and WS3 `deck.*` diagnostic codes into the WS5 rule registry | WS5 | M0 |
| O3 | Decide whether a front matter key marks a file for deck-fit checks. Until then, deck-fit rules run with `--profile deck` and in the deck view's problem panel. | WS3, WS5 | M0 |
| O4 | If WebKit runs sandboxed frames on the page thread, decide between restricted mode and pre-rendered diagrams for WebKit (SEC open question 2) | WS4, WS8 | M2 |
| O5 | Decide whether files with Mark of the Web get stricter defaults (SEC open question 3) | WS4 | M2 |
| O6 | Decide whether the hosted viewer accepts a `?src=` URL, and what it shows before the fetch (BRW open question 4) | WS4, WS8 | M2 |
| O7 | Choose the default local embedding model for the indexer (AGT open question 3) | WS5 | M3 |
| O8 | Define how an agent signs for a person (SEC open question 1) | WS4, WS5, WS6 | After v1 |
| O9 | Confirm that the JDF series agreement offers OWFa 1.0 (PKG open question 2) | WS6 | M4 |
| O10 | Decide whether the folder form may read sibling files outside an opened workspace (PKG open question 3) | WS4 | M1 |
