# Glossary

> **Summary**
> - **What:** every Tavola term, id family and abbreviation, with one meaning each.
> - **Who:** people and AI agents who read or write the Tavola docs.
> - **Decision / result:** use each term only with the meaning here. Other files do not define terms. They use them as this file does.

**Status:** current. **Read next:** [documentation index](README.md), [architecture overview](architecture/README.md), [decision register](architecture/decision-register.md).

## 1. How to use this glossary

| Part | Look here when |
|---|---|
| 2, 3 | A word has a special Tavola sense, or is "core", "chunk", "host", "profile", "engine" or "viewer" |
| 4, 5 | You see an id such as `SEC-07`, `C12`, `O14` or `M2`, or an old id in the archive |
| 6 | You see an acronym |

The "Home" column names the file that holds the rules. A bare file name is in `docs/architecture/`. "archive" means `docs/archive/`.

## 2. Terms

### 2.1 The file

| Term | Meaning | Home |
|---|---|---|
| Tavola file | A UTF-8 Markdown file with the suffix `.tavola.md` | packaging.md |
| Tavola mode | The parse mode for a Tavola file. Rich blocks, front matter rules and view markers apply. | format.md |
| Plain mode | The parse mode for other Markdown files. Fences stay code, but a checked `mermaid` block draws. | format.md |
| Tavola layer | Front matter, heading ids, view markers and rich blocks: what Tavola adds to Markdown | format.md |
| Tavola YAML | YAML 1.2.2 with no anchors, aliases, tags, merge keys or multiple documents | format.md |
| Front matter | The YAML mapping that starts with `---` at byte 0 | format.md |
| Version line | The front matter line `tavola: "MAJOR.MINOR"`. Parsers read it from the raw line. | packaging.md |
| Format version | The `MAJOR.MINOR` version in the file. It is separate from the package version. | packaging.md |
| Rich block | A fenced code block whose info string is exactly a block name, with a typed YAML body or a payload | format.md |
| Built-in block | `chart`, `dataset` or `mermaid`. Do not write "core block". | components.md |
| Extension block | A rich block with a dotted name, such as `acme.waterfall` | components.md |
| Heading id | An explicit id in a final `<!-- id: x -->` comment on an ATX heading line | format.md |
| Slug | The GitHub id of a heading, from github-slugger. It is an alias when a heading id exists. | format.md |
| View marker | A block quote whose first paragraph starts with `[!slide]`, `[!slide-only]`, `[!notes-only]`, `[!doc-only]` or `[!layout NAME]` | views-and-deck.md |
| Layout override | The view marker `> [!layout NAME]`. It chooses one of the eight slide layouts for one slide. | views-and-deck.md |
| GitHub alert | One of the five callouts `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` | format.md |
| Asset | A raster image or data file, embedded as base64 with its size and SHA-256 | packaging.md |
| Asset section | The final HTML comment `<!-- tavola-assets … -->` that holds every asset | packaging.md |
| Folder form | A file that reads assets from sibling files. It waits for open item O10. | packaging.md |
| Signature line | The optional line 2 comment `# -----BEGIN TAVOLA SIGNATURE----- …` | security.md |
| Hidden carrier | Content that a reader can miss, such as an HTML comment or an invisible character | security.md |
| Hidden-content table | Each hidden carrier, with what the validator, the viewer and the agent view do | security.md |
| Tavola tree | The tree that the core makes from a file, with UTF-8 byte positions. Do not write "typed tree". | format.md |
| Writer rules | The canonical writer rules W01 to W21. Writers follow them; readers accept all of CommonMark. | format.md |

### 2.2 Display and views

| Term | Meaning | Home |
|---|---|---|
| Doc view | The file shown as one scrolling page | views-and-deck.md |
| Deck view | The file shown as slides, with speaker notes | views-and-deck.md |
| Slide level | The heading level that starts a slide: 2 by default, set by `deck.slide-level` | views-and-deck.md |
| Section slide | The slide that a heading above the slide level makes when no visible item follows it | views-and-deck.md |
| Continuation slide | The slide that a top-level thematic break starts | views-and-deck.md |
| Cell | A group of slide items that a layout places in one region | views-and-deck.md |
| Layout | One of eight slide arrangements: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid`, `full` | views-and-deck.md |
| Deck-fit | Validator stage 8. It checks the slide list against the count budgets. | validator.md |
| Page contract | The one model of both views that the renderer, the pre-render and the PDF share | views-and-deck.md |
| Display plan | The list of what the renderer shows, which browser tests compare | implementation.md |
| Theme | The colours and fonts of every page, from one theme file | themes-and-pdf.md |
| Theme file | One `<name>.resolver.json` file in the DTCG Resolver format | themes-and-pdf.md |
| Colour role | A named colour in a theme, such as `text`, `accent` or `chart.category-1` | themes-and-pdf.md |
| Scene | An inert drawing of six primitives that a drawing engine or an extension returns | components.md |
| Placeholder | What a block shows when it cannot display, built from its source | components.md |

### 2.3 Browser, trust and safety

| Term | Meaning | Home |
|---|---|---|
| Renderer | `@tavola/view`, the browser code that turns a source file into the doc view or the deck view | browser.md |
| Native rendering | The reader's browser gets the `.tavola.md` file, and the renderer shows it. No converter exists. | browser.md |
| Browser mode | One of three ways in which the renderer runs: embedded mode, standalone mode and pre-rendered mode | browser.md |
| Embedded mode | The renderer in a third-party host page, which owns the policy | browser.md |
| Standalone mode | The renderer in `tavola-viewer.html` or the viewer web app. It never fetches in v1. | browser.md |
| Pre-rendered mode | A static page that `tavola build` or the publish action writes. It has no script. | browser.md |
| Pre-render | Static HTML that the renderer writes at build time. It is a cache, not an export. | browser.md |
| Pre-render profile | `static` in v1: no script. The `enhanced` profile is 1.x. | browser.md |
| Standalone viewer | `tavola-viewer.html`: one file with all bundle chunks inline | browser.md |
| Viewer web app | The installable web app that runs standalone mode | browser.md |
| Managed viewer build | A v1.1 viewer build that embeds an organisation policy | data-policy.md |
| Diagram frame | The sandboxed `srcdoc` frame that runs Mermaid and returns a scene | browser.md |
| Scene frame | The sandboxed `srcdoc` frame whose Worker runs Vega or an extension and returns a scene | browser.md |
| Restricted mode | Rich blocks show as source, because the host page has no `frame-src` rule or the browser engine fails EXP-03 | browser.md |
| Trust zone | Untrusted (the file and its sources), trusted (trusted viewer code) or sandboxed (third-party code) | security.md |
| Safety claim | The public text "Safe to open from anyone": three promises and a "does not cover" list | security.md |
| Leak matrix | The EXP-03 test of each leak channel, in each browser engine and each host CSP case | security.md |
| Leak channel | One way to send data out, such as fetch or CSS `url()` | security.md |
| Canary host | A test host. Any request to it shows a leak. | security.md |
| External data source | A URL that the front matter `sources` map declares, for blocks that show live data | data-policy.md |
| Organisation policy | A `tavola_policy` JSON file that sets `allow`, `deny` or `prompt` rules for external data sources | data-policy.md |
| Locked rule | A policy rule with `locked: true`. The reader cannot change it. | data-policy.md |
| Policy layer | One of four ordered layers: admin rules, reader choice, organisation defaults, document request | data-policy.md |
| Policy report | The record of each policy decision: policy id and hash, origin, rule, layer and action | data-policy.md |
| Policy gate | The renderer code that applies the policy layers before any fetch | data-policy.md |
| Trust store | The reader's or the organisation's list of known signers | security.md |
| Signature state | One of `unsigned`, `valid_trusted`, `valid_unknown`, `invalid` and `not_checked` | security.md |

### 2.4 Agents, validation and search

| Term | Meaning | Home |
|---|---|---|
| Validator | The core code that checks a file in eight ordered stages | validator.md |
| Validator stage | One of: parse, structure, schema, references, content, safety, accessibility, deck-fit | validator.md |
| Diagnostic | One finding: a rule id, a level, a message, a location and fixes | validator.md |
| Rule id | The name of a diagnostic rule, `category.name`, such as `deck.layout-unknown` | validator.md |
| Fix level | `machineApplicable` (keeps the meaning; `--fix` applies it), `maybeIncorrect` (a person checks it) or `hasPlaceholders` (a person completes it) | validator.md |
| Fence repair | The six fixed steps that repair fence errors before any model round. The SYN-R5 re-parse check gates the result. | validator.md |
| Repair loop | At most three model rounds of repair after fence repair. Then the agent runs `--degrade`. | validator.md |
| Agent Skill | The package that teaches an agent to write and check Tavola: instructions, schemas, examples and `tavola check` | validator.md |
| Agent view | The shown content of a file for an agent, with each hidden carrier labelled | validator.md |
| Provenance envelope | The wrapper of each passage for an agent: document, anchor, signature state and hidden content | security.md |
| Search profile | The normative rules for search chunks, context lines and index text | search-and-citations.md |
| Search chunk | One retrieval unit of a file. It never crosses a heading or a rich block. | search-and-citations.md |
| Context line | A line from the metadata that the indexer puts before each search chunk | search-and-citations.md |
| Index text | The text of a block that search uses. It is a fixed function of the block source. | search-and-citations.md |
| Reference indexer | `@tavola/index`: the TypeScript indexer and its MCP server | search-and-citations.md |
| Citation object | A W3C Web Annotation with the explicit id, the slug, a quote and a target hash | search-and-citations.md |
| Re-anchor outcome | One of `exact`, `moved`, `changed`, `relocated` and `orphaned` | search-and-citations.md |
| Text directive | The `:~:text=` URL fragment that selects a quote | search-and-citations.md |

### 2.5 Code, packages and process

| Term | Meaning | Home |
|---|---|---|
| Native binary | The `tavola` executable, a Node.js SEA with the CLI, LSP, indexer, MCP server and PDF export | implementation.md |
| Wrapper | The Go or Python package that starts the native binary and sends JSON lines | implementation.md |
| Release folder | The renderer files that a host page copies, such as `view.js`, `tavola-csp.json` and `tavola-release.json` | engineering.md |
| Extension | A WebAssembly 2.0 core module with zero imports that draws one extension block as a scene | components.md |
| Extension pin | `VERSION sha256:HEX` for an extension in the front matter | packaging.md |
| Conformance class | One of seven roles that an implementation can claim: Parser, Producer, Validator, Viewer, Browser Viewer, Exporter, Indexer | implementation.md |
| Conformance suite | The JSON test cases and the example file that each class must pass | implementation.md |
| Must-pass case | The example file `quarterly-review.tavola.md`. Every class MUST pass it with no error and no warning. | implementation.md |
| Adapter | A small program that connects an implementation to the conformance harness by JSON lines | engineering.md |
| Merge queue | The GitHub feature that tests each pull request on the newest `main` before the merge | engineering.md |
| Ruleset | A set of GitHub branch or tag protection rules | engineering.md |
| Required check | A status check that a ruleset needs before a merge. Tavola has one: `ci-ok`. | engineering.md |
| Attestation | A Sigstore-signed statement about one artefact: SLSA provenance or an SBOM | engineering.md |
| Trusted publishing | npm and PyPI accept a short-lived OIDC token from one named workflow, not a stored token | engineering.md |
| Owner role | One of five roles: specification editor, core lead, renderer lead, security lead, agent tools lead | implementation.md |
| v1.1 | The planned release after v1.0 that adds policy enforcement | roadmap.md |
| 1.x | Any later minor release. Work marked 1.x has no date. | roadmap.md |
| Archive | `docs/archive/`: evidence only, never the current design | archive |

## 3. Words with one meaning

| Write | Meaning | Do not write |
|---|---|---|
| core | `@tavola/core` only: pure ES2022, no I/O. It splits, parses, validates and fixes. | "core" for other code |
| trusted viewer code | The core, plus the renderer's DOM builder, policy gate and fetcher. The renderer fetches, never the core. | "viewer core" |
| CPU core | One processor core, in a speed measurement | "core" alone |
| bundle chunk | A JavaScript file of the release folder, such as `chart.js` | "chunk" alone |
| search chunk | A retrieval unit of the search profile | "chunk" alone |
| host page | The web page that embeds the renderer | "host" alone |
| runtime | Node.js, Go or Python, where Tavola code runs | "host" for a language |
| network host | A DNS name that a request goes to | "host" alone |
| drawing engine | Mermaid, Vega or Vega-Lite: third-party code that draws | "engine" alone |
| browser engine | Chromium, Firefox or WebKit | "engine" alone |
| viewer | A program that shows a file to a reader (the Viewer class) | "viewer" for one product |
| search profile, Vega-Lite profile, pre-render profile, policy profile | The profile, named in full. The policy profile tests policy enforcement in v1.1. | "profile" alone |
| Browser Viewer profile | A test profile of the Browser Viewer class: embedded, standalone or pre-render | "mode" |

## 4. Id families

| Id | Meaning | Home |
|---|---|---|
| K1 to K15 | The 15 key decisions | architecture/README.md |
| SYN-, CMP-, VIE-, SEC-, AGT-, PKG-, PPT-, BRW-, ENG-nn | Decision ids: syntax (01 to 12), components (01 to 19), views (01 to 15), security (01 to 19), agents (01 to 13), packaging (01 to 21), PowerPoint record (01 to 06), browser (01 to 08), engineering (01 to 20) | decision-register.md |
| U1 to U12 | User decisions. They override every analysis. | decision-register.md |
| C01 to C40 | Conflicts between sources, and their resolutions | conflict-log.md |
| EXP-01 to EXP-21 | Validation experiments | experiments.md |
| X-ENG-1 to X-ENG-8 | Engineering platform experiments | experiments.md |
| O1 to O23 | Open items, each with an owner role and a due milestone | open-items.md |
| R1 to R7 | Main risks | roadmap.md |
| M0 to M5 | Milestones before v1.0. Never a browser mode. | roadmap.md |
| P1 to P5 | Principles: safe by construction, plain text first, agents are first-class users, one source and many views, browser first | requirements.md |
| W01 to W21 | Canonical writer rules | format.md |
| SYN-R1 to SYN-R5 | The SYN-12 fence rules. SYN-R5 is the re-parse check that gates fence repair. | validator.md |
| F1 to F12 | Fuzz targets | engineering.md |
| L1 to L18 | Leak channels of the leak matrix. Write "leak channel L18". | security.md |
| L0 to L4 | Documentation layers: map, overview, topic file, record, archive | STANDARD.md |
| REV-01 to REV-17 | Findings of the independent review | archive/review.md |
| RQ1 to RQ6 | The review's questions to the user. The register maps each to its answer. | decision-register.md |
| WS1 to WS9 | Workstreams. WS1 to WS6, WS8 and WS9 wrote analyses 01 to 06, 08 and 09. | archive |
| BRW-A1, BRW-A2, BRW-N1, BRW-N2, BRW-H1, BRW-H2 | The six options of BRW-01: converters, native, hybrids. BRW-H2 is the chosen option. | browser.md |
| BRW-T1 to BRW-T8 | The WS8 browser tests | archive |
| PPT-A01 to PPT-A07 | Audit items of the PowerPoint decision record | archive |
| SYN E1, CMP E1, VIE X1, AGT X1, SEC-E2, E-PKG-1, E-BRW-1 | Experiment ids inside the analyses, cited in experiments.md | archive |
| Criterion names | Safety, Markdown compatibility, agent reliability, experience, implementation cost, durability | pins.md |
| Browser criterion names | Mode security, bundle size, offline use, ease of embedding, static hosts, accessibility, JavaScript off, agent and crawler access | archive |
| `category.name` | Diagnostic rule ids, such as `deck.layout-unknown` | spec/rules.md |
| `tav-` | The DOM id prefix of the renderer's fragment map in embedded mode | browser.md |

## 5. Retired ids

| Old id | Use now | Why |
|---|---|---|
| M1, M2, M3 for browser modes | Embedded mode, standalone mode, pre-rendered mode | M0 to M5 are milestones |
| C1 to C6 (criteria) | The criterion name, such as "safety" | C01 to C40 are conflicts |
| B1 to B8 (browser criteria) | The browser criterion name | B ids are not used elsewhere |
| P1 to P8 (WS8 tests) | BRW-T1 to BRW-T8 | P1 to P5 are principles |
| R1 to R5 (SYN-12 rules) | SYN-R1 to SYN-R5 | R1 to R7 are risks |
| A1, A2, N1, N2, H1, H2 | BRW-A1 to BRW-H2 | H1 is a heading level |
| U1 to U6 in the archived review | RQ1 to RQ6 | U1 to U12 are user decisions |
| Q1 to Q5 | U6, U7, U10, U8, U9, in that order | The user answered them |
| `C-01` | `C01` | The conflict log uses `C01` |
| `EX:n`, `REQ:n`, `README:n` | Line references in the archived review, at commit `90a9630` | Later commits moved the lines |

## 6. Abbreviations

| Abbreviation | Written out |
|---|---|
| ABI | Application binary interface |
| ABNF | Augmented Backus–Naur form |
| ATX heading | A Markdown heading that starts with `#` |
| BCP 14, BCP 47 | IETF best current practice: requirement keywords; language tags |
| C2PA | Coalition for Content Provenance and Authenticity |
| CI | Continuous integration |
| CISO | Chief information security officer |
| CSP | Content Security Policy |
| CVSS | Common Vulnerability Scoring System |
| DOM | Document Object Model |
| DSSE PAE | Dead Simple Signing Envelope, pre-authentication encoding |
| DTCG | W3C Design Tokens Community Group |
| ELK | Eclipse Layout Kernel |
| FTS5 | SQLite full-text search, version 5 |
| GFM | GitHub Flavored Markdown |
| IANA | Internet Assigned Numbers Authority |
| JDF | Joint Development Foundation |
| JSONL | JSON lines: one JSON value on each line |
| JWS | JSON Web Signature |
| KPI | Key performance indicator |
| LLM | Large language model |
| LSP | Language Server Protocol |
| LTS | Long-term support |
| MCP | Model Context Protocol |
| OCI | Open Container Initiative |
| OIDC | OpenID Connect |
| OSV | Open Source Vulnerabilities database |
| OWFa | Open Web Foundation Agreement |
| RGI | Recommended for general interchange (Unicode emoji) |
| SARIF | Static Analysis Results Interchange Format |
| SBOM | Software bill of materials |
| SEA | Node.js single executable application |
| SLSA | Supply-chain Levels for Software Artifacts |
| SRI | Subresource Integrity |
| STE | ASD-STE100 Simplified Technical English |
| WICG | W3C Web Incubator Community Group |
| WIT | WebAssembly Interface Type language |
| Wasm | WebAssembly |
| 95th percentile | The value that 95% of samples do not pass. Do not write "p95". |

## Read next

- [Documentation index](README.md): every file, with its layer.
- [Architecture overview](architecture/README.md): the design in one read.
- [Decision register](architecture/decision-register.md): every decision id.
