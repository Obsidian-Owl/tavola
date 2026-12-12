# Glossary

> **Summary**
> - **What:** every Tavola term, current id family, abbreviation and technical concept, with one meaning each. Tools and libraries are in [pins](architecture/pins.md#7-tools).
> - **Who:** people and AI agents who read or write the Tavola docs.
> - **Decision:** use each term only with the meaning here. Other files use these terms and do not define them.

**Status:** current. **Read next:** [documentation index](README.md), [architecture overview](architecture/README.md), [decision register](architecture/decision-register.md).

## 1. How to use this glossary

| Section | Holds |
|---|---|
| [2](#2-terms) | Tavola terms, by topic |
| [3](#3-words-with-one-meaning) | Common words with one fixed meaning |
| [4](#4-id-families) | Current id families. The archive index, `docs/archive/README.md`, lists retired ids, and the REV, RQ and WS ids that records cite. |
| [5](#5-abbreviations-and-units) | Abbreviations and units |
| [6](#6-technical-words) | Technical words and concepts |
| Pins [§6](architecture/pins.md#6-libraries), [§7](architecture/pins.md#7-tools) | Each library and tool, with its version and purpose. This glossary does not list them. |

## 2. Terms

### 2.1 Format and packaging ([format](architecture/format.md), [packaging](architecture/packaging.md))

| Term | Meaning |
|---|---|
| Tavola file | A UTF-8 Markdown file: `.tavola.md`, or `.md` with a version line ([format §3](architecture/format.md#3-tavola-mode)) |
| Tavola mode | The parse mode for a Tavola file. Rich blocks, front matter rules and view markers apply. |
| Plain mode | The parse mode for other Markdown files. Fences stay code, but a checked `mermaid` block draws. |
| Format layer | One of the six byte layers of a file, from the Markdown base to the signature ([overview §4.2](architecture/README.md#42-format-layers)) |
| Tavola layer | Front matter, heading ids, view markers and rich blocks: what Tavola adds to Markdown |
| Tavola YAML | A safe subset of [YAML](architecture/pins.md#3-standards) ([format §5](architecture/format.md#5-tavola-yaml)) |
| Front matter | The YAML mapping that starts with `---` at byte 0 |
| Version line | The front matter line that starts with `tavola:` and gives the format version. Parsers read it from the raw line ([grammar §3](spec/tavola-grammar.md#3-front-matter-and-the-version-line)). |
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
| Folder form | A file that reads assets from sibling files. v1 does not support it. |
| Optional extension | A key of `extensions` that `requires` does not list ([packaging §5](architecture/packaging.md#5-unknown-content-and-fallback)). |
| Pin | An exact reference: `VERSION sha256:HEX` for an extension, or an exact version in [pins](architecture/pins.md#1-what-this-file-holds) |
| Fallback level | 1: plain Markdown under the safety rules. 2: a placeholder. 3: ignore an unknown `hints` key or front matter key ([packaging §5](architecture/packaging.md#5-unknown-content-and-fallback)). |
| Tavola tree | The tree that the core makes from a file, with UTF-8 byte positions. Do not write "typed tree". |
| Canonical writer | The writer that follows W01 to W21. Parsers accept all of CommonMark. |

### 2.2 Views and themes ([views-and-deck](architecture/views-and-deck.md), [themes-and-pdf](architecture/themes-and-pdf.md))

| Term | Meaning |
|---|---|
| Doc view | The file shown as one long page |
| Deck view | The file shown as slides, with notes |
| Doc model, deck model | The output of the view steps for each view |
| Slide level | L, the heading level that starts a slide: 1, 2 or 3, and 2 by default |
| Slide group | The slides that one heading at level L or above starts |
| Slide part | One slide of a slide group, after thematic breaks and splits |
| Slide item | A block that goes on a slide: a text item or a visual |
| Text item | A list, a block quote, a code block or a deep heading on a slide |
| Visual | An image, a GFM table or a rich block on a slide |
| Notes | The speaker notes of a slide part ([views-and-deck §3](architecture/views-and-deck.md#3-default-placement)) |
| Title group | The title slide and the blocks before the first slide heading |
| Title, section, content, statement, continuation slide | Slide kinds: the file title; a higher heading alone; a heading at level L; one short claim; the next slide part of a group |
| Layout | One of eight slide arrangements: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid`, `full` |
| View marker | A marker that sets where content shows: `slide`, `slide-only`, `notes-only` or `doc-only` |
| Presenter window | The second browser window of the deck view: current and next slide, notes and time. Do not write "presenter view". ([views-and-deck §8](architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view)) |
| Layout marker | The `[!layout NAME]` marker token. A marker block with it is a layout override. |
| Marker token | `[!name]` or `[!layout NAME]` at the start of a block quote |
| Marker block | A block quote whose first paragraph starts with a marker token |
| Section scope | A marker block with no content. It applies to the heading before the marker block, and to the section of that heading. |
| Block scope | A marker block with content. It applies to that content only. |
| Layout override | The marker `> [!layout NAME]`. It chooses the layout of one slide. |
| Budget class | A size class of a slide region: Full, Half, Narrow or Grid cell. It sets the count budgets of the region ([pins §14](architecture/pins.md#14-deck-budgets)). |
| Accent rule | A line in the `accent` colour role that marks a block or a slide |
| "Document info" | The viewer panel that shows the front matter fields that the page does not show, unused assets and the decision report |
| Deck fit | Validator stage 8: the slide list against the count budgets |
| Page contract | For each view: the DOM structure, ARIA roles, style sheet and theme properties that the renderer, the pre-render and the PDF share |
| Display plan | A test record of a render: each block and the fallback that the renderer shows for it. Browser tests compare display plans. |
| Theme file | One `<name>.resolver.json` file in the DTCG Resolver format |
| Theme compiler | The code that turns a theme file into CSS, a Vega-Lite `config` and Mermaid `themeVariables` |
| Colour role | A named colour in a theme, such as `text`, `accent` or `chart.category-1` |
| Contrast gate | The theme check of contrast rules. The `tavola` theme replaces a theme that fails. |
| Catalogue entry | The data that defines one block type: schema, render output, fallback and limits ([scene format §5](spec/scene-format.md#5-catalogue-entry)) |
| Locked Vega-Lite profile | The fixed Vega-Lite subset that a `chart` block compiles to, with inline values only |
| Colour group | One set of chart marks with one colour, from `chart.category-1` to `chart.category-8` |
| Outline | The text form of a diagram: one line for each group, edge or message |
| Scene converter | The diagram frame code that turns Mermaid output into a scene |
| Scene check | The renderer check of each scene before it draws |
| Render request | The canonical JSON input of an extension call: block body, datasets, theme roles and size |
| Canonical JSON | JSON in the RFC 8785 form |
| Determinism rule | An extension module gives the same bytes for the same request. |
| Scene source | Code that returns a scene: the chart engine, the diagram frame or an extension module |
| Scene | An inert drawing of six primitives that a drawing engine or an extension returns |
| Placeholder | What a block shows when it cannot display, built from its source |
| Fill marker | A `{{fill: …}}` text that a `hasPlaceholders` fix writes for a person to complete. Do not call it a placeholder. |

### 2.3 Browser, trust and data ([browser](architecture/browser.md), [security](architecture/security.md), [data-policy](architecture/data-policy.md))

| Term | Meaning |
|---|---|
| Renderer | `@tavola/view`, the browser code that shows the doc view and the deck view |
| Native rendering | The browser gets the `.tavola.md` file, and the renderer shows it. No converter exists. |
| Browser mode | Embedded mode, standalone mode or pre-rendered mode |
| Embedded mode | The renderer in a third-party host page, which sets the policy |
| Standalone mode | The renderer in `tavola-viewer.html`, the viewer web app or a managed viewer build |
| Public viewer | The standalone viewer or the viewer web app that anyone can get, as opposed to a managed viewer build ([data policy §7](architecture/data-policy.md#7-what-v1-ships)) |
| Pre-rendered mode | A static page that `tavola build` or the publish action writes, with no script |
| Publish action | The GitHub Action that validates a folder, pre-renders each file and writes a static site ([browser §4.1](architecture/browser.md#41-five-ways-in)) |
| Pre-render | Static HTML that the renderer writes at build time: a cache, not an export |
| Standalone viewer | `tavola-viewer.html`: one file with all bundle chunks inline |
| Viewer web app | The installable web app that runs standalone mode. Do not write "hosted viewer" or "viewer page". |
| Managed viewer build | A v1.1 standalone viewer that Tavola generates for one organisation, with its locked policy ([browser §5.1](architecture/browser.md#51-directives-for-each-mode)) |
| Diagram frame | The sandboxed `srcdoc` frame that runs Mermaid and returns a scene |
| Scene frame | The sandboxed `srcdoc` frame whose Worker runs Vega or an extension and returns a scene |
| Restricted mode | A renderer state in which each rich block shows its source as code. It is not a browser mode. [Browser §4.4](architecture/browser.md#44-restricted-mode) gives its causes. |
| Trust zone | Untrusted (the file and its data sources), trusted (trusted viewer code) or sandboxed (third-party code) |
| Safety claim | The public text "Safe to open from anyone": three promises and a "does not cover" list |
| Hidden carrier | Content that a reader can miss, such as an HTML comment or an invisible character |
| Hidden-content table | Each hidden carrier, with what the validator, the viewer and the agent view do |
| Show hidden content | The viewer switch that shows a marker for each invisible character ([security §8](architecture/security.md#8-hidden-content-and-agent-input)) |
| Renderer origin | The separate origin that serves the frames under the `isolation="origin"` option |
| Leak matrix | The EXP-03 test of each leak channel LC1 to LC18, in each browser engine, with each CSP case of the host page |
| Leak channel | One way to send data out, such as fetch or CSS `url()` |
| Canary host | A test network host: any request to it shows a leak |
| Signature line | The optional line 2 comment `# -----BEGIN TAVOLA SIGNATURE----- …`, or the reserved `C2PA MANIFEST` form |
| Signature state | `unsigned`, `valid_trusted`, `valid_unknown`, `invalid` or `not_checked` |
| Key fingerprint | The SHA-256 of a signer's public key, which the viewer shows |
| Trust store | The reader's or the organisation's list of known signer keys |
| Data source | A URL that the front matter `sources` map declares for live data. Also "external data source" or "declared data source". |
| Document key | The key of a remembered data answer: signer key and `id`, or the file SHA-256 if unsigned |
| Organisation policy | A `tavola_policy` file of `allow`, `deny` and `prompt` rules for external data sources and extensions |
| Locked rule | A policy rule with `locked: true`, which the reader cannot change |
| Policy layer | One of four ordered rule sets that the policy gate checks: admin rules, reader choice, organisation defaults, then the request of the file |
| Decision report | The record of each policy decision: the policy id and hash, the policy source (`origin`), the data source and URL, the rule, the policy layer, the action and the enforcement ([data policy §6.4](architecture/data-policy.md#64-decision-report)) |
| Policy gate | The renderer code that applies the policy layers before any fetch. Do not write "decision function". |

### 2.4 Agents, validation and search ([validator](architecture/validator.md), [search-and-citations](architecture/search-and-citations.md))

| Term | Meaning |
|---|---|
| Validator | The `@tavola/core` code that checks a file in eight ordered stages |
| Validator stage | Parse, structure, schema, references, content, safety, accessibility, deck fit |
| Diagnostic | One finding: a rule id, a severity, a message, a location and fixes |
| Rule id | The name of a diagnostic rule, `category.name`, such as `deck.split` |
| Severity | `error`, `warning` or `note`. [Validator §3](architecture/validator.md#3-diagnostics) gives the meaning of each. |
| Conformance set | The `error` rules that the conformance suite tests, as the [rule registry](spec/rules.md) lists them. Do not write "core set". |
| Fix level | `machineApplicable` (`--fix` applies it), `maybeIncorrect` or `hasPlaceholders` (a person checks or completes it). Do not write "applicability level". |
| Quick fix | An editor action that applies one diagnostic fix |
| Problem panel | The editor or viewer panel that lists the diagnostics of a file |
| Agent format | The `--format agent` output of `tavola check`: short diagnostics for a language model ([validator §5](architecture/validator.md#5-messages)) |
| Fence repair | Six deterministic steps that repair fence errors before any language model round. The SYN-R5 re-parse check gates them. |
| Repair loop | The language model rounds of repair after fence repair, up to a [limit](architecture/pins.md#10-resource-limits). Then the agent runs `--degrade`. |
| Agent Skill | The package that teaches an agent to write and check Tavola |
| Agent view | The text form of a file that an agent gets: the content that a reader sees, with a label on each hidden carrier |
| Provenance envelope | The wrapper of each passage for an agent: file, anchor, signature state and hidden content |
| Search profile | The normative rules for search chunks, context lines and index text |
| Language model | An LLM that writes or repairs a file for an agent |
| Embedding model | A neural network that turns text into vectors for search |
| Search chunk | One retrieval unit. It never crosses a heading or a rich block. |
| Context line | A line from the metadata before each search chunk |
| Index text | The text of a block that search uses ([search §2.2](architecture/search-and-citations.md#22-index-text)) |
| Reference indexer | `@tavola/index`: the TypeScript indexer and its MCP server |
| Citation object | A W3C Web Annotation with the explicit id, the slug, a quote and a target hash |
| Re-anchor outcome | `exact`, `moved`, `changed`, `relocated` or `orphaned` |
| Text directive | The `:~:text=` URL fragment that selects a quote |

### 2.5 Code and process ([implementation](architecture/implementation.md), [engineering](architecture/engineering.md), [roadmap](architecture/roadmap.md))

| Term | Meaning |
|---|---|
| Native binary | The `tavola` executable: a Node.js SEA with the CLI and its services ([implementation §3.2](architecture/implementation.md#32-the-binary)) |
| Wrapper | The Go or Python package that starts the native binary and sends JSON lines |
| Release folder | The renderer files that a host page copies, such as `view.js` and `tavola-csp.json` |
| Extension | A WebAssembly core module with zero imports that draws an extension block as a scene |
| Extension host | The renderer code in `exthost.js` that runs extension modules |
| Conformance class | Parser, Producer, Validator, Viewer, Browser Viewer, Exporter or Indexer |
| Conformance suite | The JSON test cases and the example file |
| Specification example | An executable example in the specification text that becomes a conformance case |
| Must-pass case | The example file. [Implementation §4.1](architecture/implementation.md#41-classes) gives its pass rule. |
| Conformance harness | The program that runs the conformance suite against an implementation |
| Adapter | A program that connects an implementation to the conformance harness by JSON lines |
| Corpus | `conformance/corpus/`: real documents that CI checks ([engineering §2](architecture/engineering.md#2-repository-layout)) |
| Hermetic test | A test that uses no network |
| Property test | A test that checks one rule on many generated inputs |
| Differential test | A test that gives one input to two implementations and compares their output |
| Mutation score | The share of injected code faults that the tests detect |
| Calibration factor | The ratio that converts a time that CI measures to a time on the reference laptop |
| Conformant | Passes every required test of its conformance class |
| Reference laptop, reference phone | The 2024 devices of the time budgets in [pins §9](architecture/pins.md#9-time-budgets). |
| Rebuild check | The nightly CI check that rebuilds the newest release and compares the unsigned SHA-256 values ([engineering §9](architecture/engineering.md#9-provenance-and-supply-chain)) |
| HIGH finding | A security finding or advisory of HIGH or CRITICAL severity |
| 7-day advisory rule | The deadline of a patch for a HIGH or CRITICAL finding ([pins §13](architecture/pins.md#13-release-rules)) |
| Release candidate | A `1.0.0-rc.N` release of milestone M5 ([pins §13](architecture/pins.md#13-release-rules)) |
| Merge queue | The GitHub feature that tests each pull request on the newest `main` before the merge |
| Ruleset | A set of GitHub branch or tag protection rules |
| Required check | A check that a ruleset needs before a merge: `ci-ok`, CodeQL or `dependency-review` (ENG-14, C45) |
| Attestation | A Sigstore-signed statement about one artefact: SLSA provenance or an SBOM |
| Trusted publishing | npm and PyPI accept a short-lived OIDC token from one workflow, not a stored token |
| Lazy consensus | A proposal passes when no editor objects by the end of its last call |
| Last call | The fixed review time before the editors decide an RFC ([implementation §5.1](architecture/implementation.md#51-change-process)) |
| Owner role | The role that maintains a file or an open item: specification editor, core lead, renderer lead, security lead or agent tools lead |
| v1.1 | The planned release after v1.0 that adds policy enforcement |
| 1.x | Any minor release after v1.0, v1.1 included. Work marked 1.x, with no version, has no date. |
| Archive | `docs/archive/`: evidence only. Never take a rule from it. |

## 3. Words with one meaning

| Write | Meaning | Do not write |
|---|---|---|
| owner | The project owner, who sets the requirements and U1 to U14. The L3 header field **Owner:** names the role or topic file that maintains a file. | "owner" alone for a "prefix owner", "code owner" or "policy owner"; "security owners" for security teams |
| user | A person who uses Tavola or its tools | "owner" for such a person |
| core | `@tavola/core` only. "WebAssembly core module" and "CPU core" are the only other uses. | "core" for other code, such as "core block" or "core name" |
| built-in | A block, block name, theme or catalogue entry that ships with Tavola | "core" |
| WebAssembly core module | A [WebAssembly](architecture/pins.md#3-standards) module, not a WebAssembly component | "core" alone |
| Skill main files | The `SKILL.md` body and `references/vocabulary-card.md`, which an agent always loads | "Skill core" |
| trusted viewer code | The core, plus the renderer's DOM builder, policy gate and fetcher. Only the renderer fetches. | "viewer core" |
| CPU core | One processor core, in a speed measurement | "core" alone |
| bundle chunk | A JavaScript file of the release folder, such as `chart.js` | "chunk" alone |
| host page | The web page that embeds the renderer | "host" alone |
| runtime | Node.js, Go or Python, where Tavola code runs | "host" for a language |
| network host | A DNS name that a request goes to | "host" alone |
| drawing engine | Third-party code that draws, as [pins §5](architecture/pins.md#5-drawing-engines) lists | "engine" alone |
| chart engine (Vega) | Vega, which draws a compiled `chart` block | "engine" alone |
| diagram engine (Mermaid) | Mermaid, which lays out a `mermaid` block | "engine" alone |
| browser engine | Chromium, Firefox or WebKit | "engine" alone |
| Wasm runtime | Code that runs an extension module: a browser Worker, or V8 in the native `tavola` binary | "engine" alone |
| JavaScript runtime | V8 or QuickJS | "engine" alone |
| viewer | A program that shows a file to a reader (the Viewer class) | "viewer" for one product |
| pre-render profile | What a pre-render writes. v1 has one: `static`, with no script. | "profile" alone |
| Browser Viewer profile | A test profile of the Browser Viewer class: embedded, standalone or pre-render | "mode" |
| policy profile | A v1.1 test profile for policy enforcement | "profile" alone |
| mdast profile | The Tavola tree as a restricted form of mdast | "profile" alone |
| Zipdown-compatible profile | The rules that let `tavola convert` turn a Tavola file into a Zipdown file and back | "profile" alone |
| doc profile | The default validator option, `--profile doc`. Stage 8 does not run with it. | "profile" alone |
| deck profile | The validator option `--profile deck`. Stage 8 runs with it, or in the deck view of a viewer. | "profile" alone |
| document, Tavola document | Any Markdown file that a Tavola tool reads, in either parse mode. This repository has "docs". YAML has "YAML document". | "document" for a doc |
| file region | One of the three regions of a file, in order: front matter (with the optional signature on line 2), body and asset section | "region" alone, if a reader could take it for a slide region |
| slide region | A fixed area of the slide canvas that a layout fills ([deck model §1](spec/deck-model.md#1-region-geometry)) | "region" alone, if a reader could take it for a file region |
| slide cell | A group of slide items that a layout places in one slide region | "cell" alone, if a reader could take it for a table cell |
| table cell | One cell of a GFM table or a CSV dataset | "cell" alone, if a reader could take it for a slide cell |
| language model, embedding model, doc model, deck model | The full term. [Section 2](#2-terms) defines each one. | "model" alone |
| source | The text of a file or a block | "source" alone for a data source or an analysis |
| fix | A diagnostic fix: the edits that the validator offers for one diagnostic | "fix" for "set" or "decide"; "fix" for a security "patch" |
| layer | Use only with a qualifier: "documentation layer", "format layer", "policy layer", "test layer" or "Tavola layer". In L0 files and STANDARD, "layer" alone means documentation layer. | "layer" alone elsewhere |
| mode | Use only with a qualifier: "parse mode", "browser mode", "restricted mode" or "Vitest browser mode" | "mode" alone; "light mode" for a colour scheme |
| level | Use only with a qualifier: "heading level", "slide level", "fix level", "fallback level", "nesting level", "trust level" or "SLSA level" | "level" alone, or for a severity |
| part, item | Use only with a qualifier: "slide part", "slide item", "text item", "list item" or "open item". A generic table column is "Section" or "Entry". | "part" or "item" alone |
| component | A WebAssembly component, which v1 does not allow | "component" for a "block type" |
| origin | A web origin: scheme, host and port. The decision report field `origin` is the policy source. | "origin" for who decided |
| extension | Use only with a qualifier: "Tavola extension" ([§2.5](#25-code-and-process-implementation-engineering-roadmap)), "GFM extension" (a GFM syntax addition, such as tables) or "VS Code extension" (an editor add-on) | "extension" alone, where a reader could take it for another kind |
| container | Use only with a qualifier: "reserved container" (`:::name`), "block container" (the document, a block quote or a list item), "ZIP container" or "scroll container" (a box that scrolls) | "container" alone |
| token | Use only with a qualifier: "design token" (a typed DTCG value of a theme file), "marker token", "language model token" (a unit of model text), "publish token" (a registry credential) or "per-reader token" (a URL part that identifies one reader) | "token" alone |
| manifest | Use only with a qualifier: "extension manifest", "web app manifest" or "C2PA manifest" | "manifest" alone |
| Producer class | The conformance class of a tool that writes Tavola files: a "Producer-class tool" | "producer" alone |
| reader | A person who reads a file | "reader" for a program: write "parser" or "viewer" |


## 4. Id families

| Id | Meaning | Home |
|---|---|---|
| K1 to K15 | The 15 key decisions | [overview §2](architecture/README.md#2-the-15-key-decisions) |
| SYN-, CMP-, VIE-, SEC-, AGT-, PKG-, PPT-, BRW-, ENG-nn | Decision ids by area: syntax, blocks, views, security, agents, packaging, PowerPoint, browser, engineering | [decision register](architecture/decision-register.md) |
| U1 to U14 | Owner decisions. They override every other decision. | [decision register](architecture/decision-register.md#owner-decisions-u) |
| C01 to C61 | Conflicts between earlier decisions, and their resolutions | [conflict log](architecture/conflict-log.md) |
| EXP-01 to EXP-21 | Validation experiments | [experiments](architecture/experiments.md#1-product-experiments) |
| X-ENG-1 to X-ENG-8 | Engineering platform experiments | [experiments](architecture/experiments.md#2-platform-experiments) |
| O1 to O31 | Open items, each with an owner role and a due milestone | [open items](architecture/open-items.md) |
| RK1 to RK7 | Main risks | [roadmap §3](architecture/roadmap.md#3-main-risks) |
| `R-<AREA>-<NNN>` | Requirement ids: one for each BCP 14 requirement of the specification, such as `R-PKG-001` | [implementation §4.3](architecture/implementation.md#43-language-policy) |
| M0 to M5 | Milestones before v1.0. Never a browser mode. | [roadmap](architecture/roadmap.md#1-milestones) |
| P1 to P5 | The five principles | [requirements](requirements.md) |
| W01 to W21 | Canonical writer rules | [format §11](architecture/format.md#11-canonical-writer-rules) |
| SYN-R1 to SYN-R5 | The fence rules of SYN-12. SYN-R5 is the re-parse check that gates fence repair. | [conflict log](architecture/conflict-log.md), C18 |
| F1 to F12 | Fuzz targets | [engineering](architecture/engineering.md#52-fuzz-targets) |
| LC1 to LC18 | Leak channels of the EXP-03 leak test | [experiments](architecture/experiments.md#1-product-experiments), EXP-03 |
| L0 to L4 | Documentation layers: map, overview, topic file, record, archive | [STANDARD](STANDARD.md#1-who-reads-these-docs-and-how) |
| BRW-A1, BRW-A2, BRW-N1, BRW-N2, BRW-H1, BRW-H2 | The six options of BRW-01. BRW-H2 is the chosen option. | [browser](architecture/browser.md) |
| Criterion names | The names of the v1 quality targets, such as "Safety" | [pins §11](architecture/pins.md#11-quality-targets-for-v1) |
| `category.name` | Diagnostic rule ids, such as `deck.split` | [rule registry](spec/rules.md) |
| `tav-` | The DOM id prefix of the renderer's fragment map in embedded mode | [browser](architecture/browser.md) |

## 5. Abbreviations and units

| Abbreviation | Meaning |
|---|---|
| ABI | Application binary interface |
| ABNF, EBNF | Augmented and Extended Backus–Naur form: notations for grammars |
| AI | Artificial intelligence |
| API | Application programming interface |
| ARIA | WAI-ARIA, the W3C attributes that give roles and names to assistive technology |
| ASCII | The 7-bit US character set |
| ATX heading | A Markdown heading that starts with `#` |
| AVIF, GIF, JPEG, PNG | Raster image formats |
| BCP 14, BCP 47 | IETF best current practice: requirement keywords; language tags |
| Bidi | Bidirectional text, such as Arabic with Latin. Bidi controls are invisible characters that change the display order. |
| BM25 | A keyword ranking function |
| C2PA | Coalition for Content Provenance and Authenticity |
| CC BY 4.0, CC0 | Creative Commons licences: attribution; public domain |
| CDATA | An XML text section that the parser does not read as markup |
| CDN | Content delivery network: servers that deliver files from a site near the reader |
| CI | Continuous integration |
| CISO | Chief information security officer |
| CLA | Contributor licence agreement |
| CLI | Command-line interface: the `tavola` command |
| CORS | Cross-Origin Resource Sharing: the HTTP rules for reads from another origin |
| CPU | Central processing unit |
| CR, LF, CRLF | Line-end characters: carriage return, line feed, and the pair |
| CSP | Content Security Policy |
| CSS, CSSOM | Cascading Style Sheets, and its object model in the browser |
| CSV | Comma-separated values |
| CVE | Common Vulnerabilities and Exposures: the public id of a vulnerability |
| CVSS | Common Vulnerability Scoring System |
| DCO | Developer Certificate of Origin: a sign-off line in each commit |
| DNS | Domain Name System |
| DOM | Document Object Model |
| DSSE | Dead Simple Signing Envelope |
| DTCG | W3C Design Tokens Community Group |
| FTS5 | SQLite full-text search, version 5 |
| GC | Garbage collection |
| GFM | GitHub Flavored Markdown |
| HSM | Hardware security module: a device that holds a signing key |
| HTML | HyperText Markup Language |
| HTTP, HTTPS | Hypertext Transfer Protocol, and its encrypted form |
| IANA | Internet Assigned Numbers Authority |
| IETF | Internet Engineering Task Force |
| IP address | Internet Protocol address |
| ISO | International Organization for Standardization |
| JDF | Joint Development Foundation |
| JIT | Just-in-time compilation of code while it runs |
| JSON, JSONL | JavaScript Object Notation; JSON lines, one JSON value on each line |
| JWS | JSON Web Signature |
| KiB, MiB | 1,024 bytes; 1,048,576 bytes. Byte budgets use these units. |
| KPI | Key performance indicator |
| LLM | Large language model |
| LSP | Language Server Protocol |
| LTS | Long-term support |
| MCP | Model Context Protocol |
| MIT, ISC, BSD, Apache-2.0, MPL, GPL, LGPL, AGPL, SSPL | Software licences |
| NFC | Unicode Normalization Form C |
| OCI | Open Container Initiative |
| OIDC | OpenID Connect |
| OS | Operating system |
| OSV | Open Source Vulnerabilities database |
| OV certificate | An organisation-validated code-signing certificate |
| OWF, OWFa | Open Web Foundation, and its patent agreement |
| PAE | Pre-authentication encoding: the DSSE byte form that a signature covers |
| PDF, PDF/UA, PDF/A | Portable Document Format; its ISO profiles for accessibility and for archives |
| PEP | Python Enhancement Proposal, such as PEP 740 for attestations |
| REUSE | A specification for licence and copyright data in each file |
| RFC | An IETF Request for Comments; in [implementation](architecture/implementation.md), a Tavola change proposal |
| RGI | "Recommended for general interchange", a Unicode emoji status |
| RRF | Reciprocal rank fusion: one ranking made from a keyword list and a vector list |
| SARIF | Static Analysis Results Interchange Format |
| SBOM | Software bill of materials |
| SC | A WCAG success criterion, such as SC 1.4.3 |
| SEA | Node.js single executable application |
| SemVer | Semantic Versioning ([pins §3](architecture/pins.md#3-standards)) |
| SHA-256 | A 256-bit cryptographic hash function |
| SIMD | Single instruction, multiple data |
| SLSA | Supply-chain Levels for Software Artifacts |
| SPDX | Software Package Data Exchange: licence ids and an SBOM format |
| SRI | Subresource Integrity |
| SSH | Secure Shell, whose keys can also sign files |
| STE | ASD-STE100 Simplified Technical English |
| SVG | Scalable Vector Graphics |
| TOML | Tom's Obvious Minimal Language, a configuration file format |
| URI, URL, URN | Uniform resource identifier, locator and name |
| UTF-8 | The Unicode encoding of every Tavola file |
| UTS | Unicode Technical Standard, such as UTS #39 for confusable characters |
| W3C | World Wide Web Consortium |
| Wasm | WebAssembly |
| WCAG | Web Content Accessibility Guidelines |
| WICG | W3C Web Incubator Community Group |
| WIT | WebAssembly Interface Type language |
| XFA | XML Forms Architecture: PDF forms that can run script |
| XML | Extensible Markup Language |
| YAML | YAML Ain't Markup Language |
| ZIP | An archive file format |
| 95th percentile | The value that 95% of samples do not pass. Do not write "p95". |

## 6. Technical words

| Word | Meaning |
|---|---|
| Authenticode | The Windows code-signature format |
| CODEOWNERS | The GitHub file that names the reviewers of each folder |
| confusable | A character that looks like another character (UTS #39) |
| DOM clobbering | An attack in which an element id overwrites a global JavaScript name |
| first paint | The first time that the browser draws the page |
| Frictionless v2 | Frictionless Data Table Schema v2: field types for tables |
| Fullscreen API | The browser API that shows one element on the whole screen |
| browsing context | A browser window, tab or frame that shows one page |
| `blob:` URL | A browser URL that points to data in the memory of the page |
| closed disclosure | A `<details>` element that shows only its summary until the reader opens it |
| default-ignorable code point | A Unicode code point with no visible form, such as U+200B |
| `Intl.Collator` | The JavaScript API that sorts text by language rules |
| idempotent | Gives the same result when it runs again on its own output |
| library link | A relative link to a `.md` file or a path. The viewer resolves it inside the library root, the top folder that the viewer opened. |
| JSON Pointer | An RFC 6901 path into a JSON or YAML body, such as `/y` |
| LatentMD | A study of agent Markdown output that measured fence errors ([validator §6](architecture/validator.md#6-fence-repair)) |
| lazy continuation | A line with no `>` mark that CommonMark joins to the paragraph above it in a block quote |
| `light-dark()` | The CSS function that picks one of two colours by the colour scheme |
| magic bytes | The first bytes of a file, which identify its format |
| mdast | The Markdown syntax tree format of the unified project |
| opaque origin | A unique origin that matches no other origin, such as a sandboxed frame without `allow-same-origin` |
| parser differential | Two parsers that read the same bytes in different ways |
| Private Network Access | A browser rule: a public page needs permission to reach a private address |
| punycode | The ASCII form of an internationalised domain name, which starts with `xn--` |
| pull diagnostics | The LSP request `textDocument/diagnostic`: the editor asks the server for the diagnostics of a file |
| request interception | A headless browser feature that lets a build allow or abort each request of a page |
| ARIA live region | A page region whose changes a screen reader announces |
| registrable domain | The domain under a public suffix, such as `example.com.au` |
| setext heading | A Markdown heading whose text has a `===` or `---` line under it |
| special-use name | A DNS name that IANA reserves for special use, such as `localhost` or a `.local` name |
| `srcdoc` frame | A frame whose page comes from its `srcdoc` attribute, not from a URL |
| shadow root | The root of a DOM subtree that the page styles and ids cannot reach |
| SharedArrayBuffer | Memory that Workers share. A page gets it only with cross-origin isolation. |
| thematic break | A Markdown line of `***`, `---` or `___`: a horizontal rule |
| web app manifest | The JSON file that names an installable web app, its icons and its start page |
| Trusted Types | A browser API that blocks strings in HTML sinks |
| Web Crypto | The browser and Node.js cryptography API, such as `crypto.subtle.digest` |
| WIT world | The WIT description of the imports and exports of a Wasm component |
| Worker | A browser or Node.js thread that runs a script apart from the page |
| Zipdown | A Markdown format with embedded assets. Tavola keeps its asset model, not its container. |

## 7. Read next

- [Documentation index](README.md): the section that answers each common question.
- [Pins](architecture/pins.md#7-tools): each tool and library, with its version.
- [STANDARD](STANDARD.md#4-one-fact-one-place): how to add a term or an id.
