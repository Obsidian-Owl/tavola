# Glossary

> **Summary**
> - **What:** every Tavola term, id family and abbreviation, with one meaning each.
> - **Who:** people and AI agents who read or write the Tavola docs.
> - **Decision / result:** use each term only with the meaning here. Other files use these terms and do not define them.

**Status:** current. **Read next:** [documentation index](README.md), [architecture overview](architecture/README.md), [decision register](architecture/decision-register.md).

## 1. How to use this glossary

Part 2 gives terms, and part 3 gives common words with one fixed meaning. Parts 4 and 5 give id families and retired ids. Part 6 gives abbreviations. Each heading in part 2 links the topic files that hold the rules for its terms.

## 2. Terms

### 2.1 Format and packaging ([format](architecture/format.md), [packaging](architecture/packaging.md))

| Term | Meaning |
|---|---|
| Tavola file | A UTF-8 Markdown file with the suffix `.tavola.md` |
| Tavola mode | The parse mode for a Tavola file. Rich blocks, front matter rules and view markers apply. |
| Plain mode | The parse mode for other Markdown files. Fences stay code, but a checked `mermaid` block draws. |
| Tavola layer | Front matter, heading ids, view markers and rich blocks: what Tavola adds to Markdown |
| Tavola YAML | YAML 1.2.2 with no anchors, aliases, tags, merge keys or multiple documents |
| Front matter | The YAML mapping that starts with `---` at byte 0 |
| Version line | The front matter line `tavola: "MAJOR.MINOR"`. Parsers read it from the raw line. |
| Format version | The `MAJOR.MINOR` version in the file, separate from the package version |
| Rich block | A fenced code block whose info string is exactly a block name |
| Mapping body | A rich block body that is one Tavola YAML mapping or one JSON object |
| Payload body | A rich block body with an optional payload header, then the payload byte for byte |
| Payload header | The Tavola YAML mapping between two `---` lines at the start of a payload body |
| Built-in block | `chart`, `dataset` or `mermaid`. Do not write "core block". |
| Extension block | A rich block with a dotted name, such as `acme.waterfall` |
| Explicit id | An id that the author writes: a heading id comment or a block `id` key |
| Heading id | An explicit id in a final `<!-- id: x -->` comment on an ATX heading line |
| Slug | The GitHub id of a heading. It is an alias when an explicit id exists. |
| GitHub alert | One of the five callouts `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` |
| Asset | A raster image or data file, embedded as base64 with its size and SHA-256 |
| Asset section | The final HTML comment `<!-- tavola-assets … -->` that holds every asset |
| Folder form | A file that reads assets from sibling files. It waits for open item O10. |
| Pin | An exact reference: `VERSION sha256:HEX` for an extension in the front matter, or an exact dependency version in [pins](architecture/pins.md) |
| Fallback level | 1: plain Markdown under the safety rules. 2: a placeholder. 3: ignore an unknown `hints` key. |
| Tavola tree | The tree that the core makes from a file, with UTF-8 byte positions. Do not write "typed tree". |
| Canonical writer | The writer that follows W01 to W21. Readers accept all of CommonMark. |

### 2.2 Views and themes ([views-and-deck](architecture/views-and-deck.md), [themes-and-pdf](architecture/themes-and-pdf.md))

| Term | Meaning |
|---|---|
| Doc view | The file shown as one long page |
| Deck view | The file shown as slides, with notes |
| Doc model, deck model | The output of the view steps for each view |
| Slide level | L, the heading level that starts a slide: 1, 2 or 3, and 2 by default |
| Slide group | The slides that one heading at level L or above starts |
| Part | One slide of a slide group, after thematic breaks and splits |
| Item | A block that goes on a slide: a text item or a visual |
| Text item | A list, a block quote, a code block or a deep heading on a slide |
| Visual | An image, a GFM table or a rich block on a slide |
| Notes | The speaker notes of a part: its paragraphs and alerts |
| Title, section, content, statement, continuation slide | Slide kinds: the document title; a higher heading alone; a heading at level L; one short claim; the next part of a group |
| Cell | A group of items that a layout places in one region |
| Region | A fixed area of the slide canvas |
| Layout | One of eight slide arrangements: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid`, `full` |
| View marker | A marker that sets where content shows: `slide`, `slide-only`, `notes-only`, `doc-only` or `layout` |
| Marker token | `[!name]` or `[!layout NAME]` at the start of a block quote |
| Marker block | A block quote whose first paragraph starts with a marker token |
| Section scope | A marker block with no content. It applies to the heading before it and that section. |
| Block scope | A marker block with content. It applies to that content only. |
| Layout override | The marker `> [!layout NAME]`. It chooses the layout of one slide. |
| Deck fit | Validator stage 8: the slide list against the count budgets |
| Page contract | The one model of both views that the renderer, the pre-render and the PDF share |
| Display plan | What the renderer shows, which browser tests compare |
| Theme file | One `<name>.resolver.json` file in the DTCG Resolver format |
| Theme compiler | The code that turns a theme file into CSS, a Vega-Lite `config` and Mermaid `themeVariables` |
| Colour role | A named colour in a theme, such as `text`, `accent` or `chart.category-1` |
| Contrast gate | The theme check of contrast rules. A theme that fails gives way to `tavola`. |
| Catalogue entry | The data that defines one block type: schema, render output, fallback and limits |
| Locked Vega-Lite profile | The fixed Vega-Lite subset that a `chart` block compiles to, with inline values only |
| Colour group | One set of chart marks with one colour, from `chart.category-1` to `chart.category-8` |
| Outline | The text form of a diagram: one line for each group, edge or message |
| Scene converter | The diagram frame code that turns Mermaid output into a scene |
| Scene check | The renderer check of each scene before it draws |
| Render request | The canonical JSON input of an extension call: block body, datasets, theme roles and size |
| Canonical JSON | JSON in the RFC 8785 form |
| Scene | An inert drawing of six primitives that a drawing engine or an extension returns |
| Placeholder | What a block shows when it cannot display, built from its source |

### 2.3 Browser, trust and data ([browser](architecture/browser.md), [security](architecture/security.md), [data-policy](architecture/data-policy.md))

| Term | Meaning |
|---|---|
| Renderer | `@tavola/view`, the browser code that shows the doc view and the deck view |
| Native rendering | The browser gets the `.tavola.md` file, and the renderer shows it. No converter exists. |
| Browser mode | Embedded mode, standalone mode or pre-rendered mode |
| Embedded mode | The renderer in a third-party host page, which owns the policy |
| Standalone mode | The renderer in `tavola-viewer.html` or the viewer web app. It never fetches in v1. |
| Pre-rendered mode | A static page that `tavola build` or the publish action writes, with no script |
| Pre-render | Static HTML that the renderer writes at build time: a cache, not an export |
| Standalone viewer | `tavola-viewer.html`: one file with all bundle chunks inline |
| Viewer web app | The installable web app that runs standalone mode |
| Managed viewer build | A v1.1 viewer build that embeds an organisation policy |
| Diagram frame | The sandboxed `srcdoc` frame that runs Mermaid and returns a scene |
| Scene frame | The sandboxed `srcdoc` frame whose Worker runs Vega or an extension and returns a scene |
| Restricted mode | Rich blocks show as source: the host page has no `frame-src` rule, or the browser engine fails EXP-03 |
| Trust zone | Untrusted (the file and its sources), trusted (trusted viewer code) or sandboxed (third-party code) |
| Safety claim | The public text "Safe to open from anyone": three promises and a "does not cover" list |
| Hidden carrier | Content that a reader can miss, such as an HTML comment or an invisible character |
| Hidden-content table | Each hidden carrier, with what the validator, the viewer and the agent view do |
| Leak matrix | The EXP-03 test of each leak channel, in each browser engine and host page CSP case |
| Leak channel | One way to send data out, such as fetch or CSS `url()` |
| Canary host | A test network host. Any request to it shows a leak. |
| Signature line | The optional line 2 comment `# -----BEGIN TAVOLA SIGNATURE----- …`, or the reserved `C2PA MANIFEST` form |
| Signature state | `unsigned`, `valid_trusted`, `valid_unknown`, `invalid` or `not_checked` |
| Key fingerprint | The SHA-256 of a signer's public key, which the viewer shows |
| Trust store | The reader's or the organisation's list of known signer keys |
| External data source | A URL that the front matter `sources` map declares for live data |
| Document key | The key of a remembered data answer: signer key and `id`, or the file SHA-256 if unsigned |
| Organisation policy | A `tavola_policy` file of `allow`, `deny` and `prompt` rules for external data sources |
| Locked rule | A policy rule with `locked: true`, which the reader cannot change |
| Policy layer | Admin rules, reader choice, organisation defaults, document request: in that order |
| Decision report | The record of each policy decision: policy id and hash, origin, rule, layer and action |
| Policy gate | The renderer code that applies the policy layers before any fetch |

### 2.4 Agents, validation and search ([validator](architecture/validator.md), [search-and-citations](architecture/search-and-citations.md))

| Term | Meaning |
|---|---|
| Validator | The core code that checks a file in eight ordered stages |
| Validator stage | Parse, structure, schema, references, content, safety, accessibility, deck fit |
| Diagnostic | One finding: a rule id, a severity, a message, a location and fixes |
| Rule id | The name of a diagnostic rule, `category.name`, such as `deck.split` |
| Severity | `error` (the file does not conform), `warning` (probably wrong) or `note` (information) |
| Core set | The rules that configuration can never lower, which the conformance suite tests |
| Fix level | `machineApplicable` (`--fix` applies it), `maybeIncorrect` or `hasPlaceholders` (a person checks or completes it) |
| Fence repair | Six deterministic steps that repair fence errors before any model round. The SYN-R5 re-parse check gates them. |
| Repair loop | At most three model rounds of repair after fence repair. Then the agent runs `--degrade`. |
| Agent Skill | The package that teaches an agent to write and check Tavola |
| Agent view | The shown content of a file for an agent, with each hidden carrier labelled |
| Provenance envelope | The wrapper of each passage for an agent: document, anchor, signature state and hidden content |
| Search profile | The normative rules for search chunks, context lines and index text |
| Search chunk | One retrieval unit. It never crosses a heading or a rich block. |
| Context line | A line from the metadata before each search chunk |
| Index text | The text of a block that search uses, a fixed function of its source |
| Reference indexer | `@tavola/index`: the TypeScript indexer and its MCP server |
| Citation object | A W3C Web Annotation with the explicit id, the slug, a quote and a target hash |
| Re-anchor outcome | `exact`, `moved`, `changed`, `relocated` or `orphaned` |
| Text directive | The `:~:text=` URL fragment that selects a quote |

### 2.5 Code and process ([implementation](architecture/implementation.md), [engineering](architecture/engineering.md), [roadmap](architecture/roadmap.md))

| Term | Meaning |
|---|---|
| Native binary | The `tavola` executable, a Node.js SEA with the CLI, LSP, indexer, MCP server and PDF export |
| Wrapper | The Go or Python package that starts the native binary and sends JSON lines |
| Release folder | The renderer files that a host page copies, such as `view.js` and `tavola-csp.json` |
| Extension | A WebAssembly 2.0 core module with zero imports that draws an extension block as a scene |
| Conformance class | Parser, Producer, Validator, Viewer, Browser Viewer, Exporter or Indexer |
| Conformance suite | The JSON test cases and the example file |
| Specification example | An executable example in the specification text that becomes a conformance case |
| Must-pass case | The example file. Every class MUST pass it with no error and no warning. |
| Adapter | A program that connects an implementation to the conformance harness by JSON lines |
| Merge queue | The GitHub feature that tests each pull request on the newest `main` before the merge |
| Ruleset | A set of GitHub branch or tag protection rules |
| Required check | A check that a ruleset needs before a merge: `ci-ok`, CodeQL or `dependency-review` (ENG-14) |
| Attestation | A Sigstore-signed statement about one artefact: SLSA provenance or an SBOM |
| Trusted publishing | npm and PyPI accept a short-lived OIDC token from one workflow, not a stored token |
| Owner role | Specification editor, core lead, renderer lead, security lead or agent tools lead |
| v1.1 | The planned release after v1.0 that adds policy enforcement |
| 1.x | Any later minor release. Work marked 1.x has no date. |
| Archive | `docs/archive/`: evidence only, never the current design |

## 3. Words with one meaning

| Write | Meaning | Do not write |
|---|---|---|
| core | `@tavola/core` only: pure ES2022, no I/O. It splits, parses, validates and fixes. | "core" for other code |
| trusted viewer code | The core, plus the renderer's DOM builder, policy gate and fetcher. Only the renderer fetches. | "viewer core" |
| CPU core | One processor core, in a speed measurement | "core" alone |
| bundle chunk | A JavaScript file of the release folder, such as `chart.js` | "chunk" alone |
| search chunk | A retrieval unit of the search profile | "chunk" alone |
| host page | The web page that embeds the renderer | "host" alone |
| runtime | Node.js, Go or Python, where Tavola code runs | "host" for a language |
| network host | A DNS name that a request goes to | "host" alone |
| drawing engine | Mermaid, Vega or Vega-Lite: third-party code that draws | "engine" alone |
| browser engine | Chromium, Firefox or WebKit | "engine" alone |
| viewer | A program that shows a file to a reader (the Viewer class) | "viewer" for one product |
| search profile, Vega-Lite profile, pre-render profile, policy profile | The profile, named in full. The policy profile is a v1.1 test profile. | "profile" alone |
| Browser Viewer profile | A test profile of the Browser Viewer class: embedded, standalone or pre-render | "mode" |

## 4. Id families

| Id | Meaning | Home |
|---|---|---|
| K1 to K15 | The 15 key decisions | architecture/README.md |
| SYN-, CMP-, VIE-, SEC-, AGT-, PKG-, PPT-, BRW-, ENG-nn | Decision ids of the nine analyses: syntax, components, views, security, agents, packaging, PowerPoint, browser, engineering | decision-register.md |
| U1 to U12 | User decisions. They override every analysis. | decision-register.md |
| C01 to C43 | Conflicts between sources, and their resolutions | conflict-log.md |
| EXP-01 to EXP-21 | Validation experiments | experiments.md |
| X-ENG-1 to X-ENG-8 | Engineering platform experiments | experiments.md |
| O1 to O29 | Open items, each with an owner role and a due milestone | open-items.md |
| R1 to R7 | Main risks | roadmap.md |
| `R-<AREA>-<NNN>` | Requirement ids: one for each BCP 14 requirement of the specification, such as `R-PKG-001` | implementation.md |
| M0 to M5 | Milestones before v1.0. Never a browser mode. | roadmap.md |
| P1 to P5 | The five principles | requirements.md |
| W01 to W21 | Canonical writer rules | format.md |
| SYN-R1 to SYN-R5 | The SYN-12 fence rules. SYN-R5 is the re-parse check that gates fence repair. | validator.md |
| F1 to F12 | Fuzz targets | engineering.md |
| L1 to L18 | Leak channels. Write "leak channel L18". | security.md |
| L0 to L4 | Documentation layers: map, overview, topic file, record, archive | STANDARD.md |
| REV-01 to REV-17 | Findings of the independent review | archive/review.md |
| RQ1 to RQ6 | The review's questions to the user. The register maps each to its answer. | decision-register.md |
| WS1 to WS9 | Workstreams that wrote analyses 01 to 06, 08 and 09 | archive |
| BRW-A1, BRW-A2, BRW-N1, BRW-N2, BRW-H1, BRW-H2 | The six options of BRW-01. BRW-H2 is the chosen option. | browser.md |
| BRW-T1 to BRW-T8 | The WS8 browser tests | archive |
| PPT-A01 to PPT-A07 | Audit items of the PowerPoint decision record | archive |
| SYN E1, CMP E1, VIE X1, AGT X1, SEC-E2, E-PKG-1, E-BRW-1 | Experiment ids inside the analyses, cited in experiments.md | archive |
| Criterion names | Safety, Markdown compatibility, agent reliability, experience, implementation cost, durability | pins.md |
| `category.name` | Diagnostic rule ids, such as `deck.split` | spec/rules.md |
| `tav-` | The DOM id prefix of the renderer's fragment map in embedded mode | browser.md |

## 5. Retired ids

- M1, M2, M3 for browser modes → Embedded mode, standalone mode, pre-rendered mode
- C1 to C6 (criteria) → The criterion name, such as "safety"
- B1 to B8 (WS8 browser criteria) → The criterion name, such as "bundle size"
- P1 to P8 (WS8 tests) → BRW-T1 to BRW-T8
- R1 to R5 (SYN-12 rules) → SYN-R1 to SYN-R5
- A1, A2, N1, N2, H1, H2 → BRW-A1 to BRW-H2
- U1 to U6 in the archived review → RQ1 to RQ6
- Q1 to Q5 → U6, U7, U10, U8, U9, in that order
- `C-01` → `C01`
- `EX:n`, `REQ:n`, `README:n` → Line references in the archived review, at commit `90a9630`

## 6. Abbreviations

- ABI: Application binary interface
- ABNF: Augmented Backus–Naur form
- ATX heading: A Markdown heading that starts with `#`
- BCP 14, BCP 47: IETF best current practice: requirement keywords; language tags
- C2PA: Coalition for Content Provenance and Authenticity
- CI: Continuous integration
- CISO: Chief information security officer
- CSP: Content Security Policy
- CVSS: Common Vulnerability Scoring System
- DOM: Document Object Model
- DSSE: Dead Simple Signing Envelope
- PAE: Pre-authentication encoding: the DSSE byte form that a signature covers
- DTCG: W3C Design Tokens Community Group
- ELK: Eclipse Layout Kernel
- FTS5: SQLite full-text search, version 5
- GFM: GitHub Flavored Markdown
- IANA: Internet Assigned Numbers Authority
- JDF: Joint Development Foundation
- JSONL: JSON lines: one JSON value on each line
- JWS: JSON Web Signature
- KPI: Key performance indicator
- LLM: Large language model
- LSP: Language Server Protocol
- LTS: Long-term support
- MCP: Model Context Protocol
- OCI: Open Container Initiative
- OIDC: OpenID Connect
- OSV: Open Source Vulnerabilities database
- OWFa: Open Web Foundation Agreement
- RGI: Recommended for general interchange (Unicode emoji)
- SARIF: Static Analysis Results Interchange Format
- SBOM: Software bill of materials
- SEA: Node.js single executable application
- SLSA: Supply-chain Levels for Software Artifacts
- SRI: Subresource Integrity
- STE: ASD-STE100 Simplified Technical English
- WICG: W3C Web Incubator Community Group
- WIT: WebAssembly Interface Type language
- Wasm: WebAssembly
- 95th percentile: The value that 95% of samples do not pass. Do not write "p95".
