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
| [4](#4-id-families) | Current id families. The archive index, `docs/archive/README.md`, lists retired ids and the REV, RQ and WS ids. |
| [5](#5-abbreviations-and-units) | Abbreviations and units |
| [6](#6-technical-words) | Technical words and concepts |
| Pins [§6](architecture/pins.md#6-libraries), [§7](architecture/pins.md#7-tools) | Each library and tool, with its version and purpose |

## 2. Terms

### 2.1 Format and packaging

Homes: [format](architecture/format.md), [packaging](architecture/packaging.md).

| Term | Meaning |
|---|---|
| Tavola file | A UTF-8 Markdown file that a parser reads in Tavola mode, such as a `.tavola.md` file |
| Tavola mode | The parse mode in which rich blocks, front matter rules and view markers apply. [Format §3](architecture/format.md#3-tavola-mode) gives what starts it. |
| Plain mode | The parse mode for other Markdown files. Fences stay code, but a checked `mermaid` block draws. |
| Format layer | One of the six layers of a file, from the Markdown base to the signature ([overview §4.2](architecture/README.md#42-format-layers)) |
| Tavola layer | Everything Tavola adds to CommonMark: front matter, heading ids, view markers and rich blocks. Not a format layer. |
| Tavola YAML | A safe subset of [YAML](architecture/pins.md#3-standards) ([format §5](architecture/format.md#5-tavola-yaml)) |
| Front matter | The YAML mapping that starts with `---` at byte 0 |
| YAML node, scalar style, sequence, comment, byte span, text start, parse result, JSON value | Tavola YAML parser output |
| Version line | The front matter line `tavola:` that declares the format version ([packaging §4](architecture/packaging.md#4-versions)) |
| Format version | The `MAJOR.MINOR` version in the file, separate from the package version |
| Rich block | A fenced code block that a Tavola-mode parser reads as typed data, named by a built-in or listed extension block name ([format §4](architecture/format.md#4-rich-blocks)) |
| Mapping body | A rich block body that is one Tavola YAML mapping or one JSON object |
| Payload body | A rich block body with an optional payload header, then the payload byte for byte |
| Payload header | The Tavola YAML mapping between two `---` lines at the start of a payload body |
| Built-in block | `chart`, `dataset`, `kpi` or `mermaid`. Not "core block". |
| Extension block | A rich block with a dotted name, such as `acme.waterfall` |
| Explicit id | An id that the author writes: a heading id comment or a block `id` key |
| Heading id | An explicit id in a final `<!-- id: x -->` comment on an ATX heading line |
| Slug | The GitHub id of a heading's slug text ([heading slugs](spec/fragment.md#heading-slugs)), plus any format §7 suffix. |
| GitHub alert | One of the five alert types `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` |
| Asset | A raster image or data file, embedded as base64 with its size and SHA-256 |
| Asset section | The final HTML comment `<!-- tavola-assets … -->` that holds every asset |
| Folder form | A file that reads assets from sibling files. v1 does not support it. |
| Optional extension | A key of `extensions` that `requires` does not list ([packaging §5](architecture/packaging.md#5-unknown-content-and-fallback)). |
| Pin | An exact reference: `VERSION sha256:HEX` for an extension, or an exact version in [pins](architecture/pins.md#1-what-this-file-holds) |
| Fallback level | 1: plain Markdown under the safety rules. 2: a placeholder. 3: ignore an unknown `hints` key or front matter key ([packaging §5](architecture/packaging.md#5-unknown-content-and-fallback)). |
| Tavola tree | The tree that the core makes from a file, with UTF-8 byte positions. Not "typed tree". |
| Canonical writer | The writer that follows W01 to W21. Parsers accept any CommonMark. |

### 2.2 Views and themes

Homes: [views-and-deck](architecture/views-and-deck.md), [themes-and-pdf](architecture/themes-and-pdf.md).

| Term | Meaning |
|---|---|
| Doc view | The file shown as one long page |
| Deck view | The file shown as slides, with notes |
| Doc model, deck model | The output of the view steps for each view |
| Slide level | L, the heading level that starts a slide: 1, 2 or 3, and 2 by default |
| Slide group | The slides that one heading with a heading level of L or less starts |
| Slide part | One slide of a slide group, after thematic breaks and splits |
| Slide item | A block that goes on a slide: a text item or a visual |
| Cell heading | A heading at level L + 1 that opens a slide cell |
| Text item | A list, a block quote, a code block or a heading at level L + 2 or more on a slide |
| Visual | An image, a GFM table or a rich block on a slide |
| Notes | The speaker notes of a slide part ([views-and-deck §3](architecture/views-and-deck.md#3-default-placement)) |
| Title group | The title slide and the blocks before the first slide heading |
| Title, section, content, statement, continuation slide | Slide kinds. Title: the file title. Section: a lone heading above level L. Content: a level L heading, or a heading above level L that slide items follow. Statement: one short claim. Continuation: a later slide part of a group. |
| Layout, layout block | Layout: one of the eight slide arrangements of [views-and-deck §5](architecture/views-and-deck.md#5-cells-and-layouts). Layout block: a [U68 block](spec/layout-blocks.md), such as `grid`. |
| Card, lead | Card: a heading at the card heading level of a `grid`, with its blocks; `highlight` marks one. Lead: the content before the first card ([layout blocks §2](spec/layout-blocks.md#2-grid-and-cards)). |
| Tile, tone | Tile: one `kpi` block KPI, with optional `trend`. Tone: a tile's `good`, `bad` or `neutral` colour ([layout blocks §5](spec/layout-blocks.md#5-kpi-tiles)). |
| Titled callout | An alert whose first content line is all bold ([layout blocks §6](spec/layout-blocks.md#6-titled-callouts)) |
| View marker | A marker that sets where content shows: `slide`, `slide-only`, `notes-only` or `doc-only` |
| Presenter window | The second window of the deck view: current and next slide, notes and time ([views-and-deck §8](architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view)). Not "presenter view". |
| Marker token | `[!name]` or `[!layout NAME]` at the start of a block quote |
| Marker block | A block quote whose first paragraph starts with a marker token |
| Section scope | A marker block with no content. It applies to the heading before it and to its section. |
| Block scope | A marker block with content. It applies to that content only. |
| Layout override | A marker block with the marker token `[!layout NAME]`. It chooses the layout of one slide. |
| Budget class | A size class of a slide region: Full, Half, Narrow, Grid cell or Title limit. It sets the count budgets of the region ([pins §14](architecture/pins.md#14-deck-budgets)). |
| Doc PDF, deck PDF | The PDF of the doc view; the PDF of the deck view, one slide on each page ([themes and PDF §5](architecture/themes-and-pdf.md#5-pdf-export)) |
| Tagged PDF | A PDF with a structure tree of headings, lists, tables and text alternatives, for assistive technology |
| Accent rule | A line in the `accent` colour role that marks a block or a slide |
| "Document info" | The viewer panel of the front matter fields that the page does not show, unused assets and the decision report |
| Deck fit | Validator stage 8: the slide list against the count budgets |
| Page contract | For each view: the DOM structure, ARIA roles, style sheet and theme properties that the renderer, the pre-render and the PDF share |
| Display plan | A test record of a render: each block and the fallback that it shows, for browser tests |
| Theme file | One `<name>.resolver.json` file in the DTCG Resolver format |
| Theme compiler | The code that turns a theme file into CSS, a Vega-Lite `config` and Mermaid `themeVariables` |
| Colour role | A named colour in a theme, such as `text`, `accent` or `chart.category-1` |
| Contrast gate | The theme check of contrast rules. The `tavola` theme replaces a theme that fails. |
| Catalogue entry | The data that defines one block type: schema, render output, fallback and limits ([scene format §5](spec/scene-format.md#5-catalogue-entry)) |
| Chart compiler | The renderer code that compiles a `chart` block to a locked Vega-Lite spec |
| Locked Vega-Lite profile | The fixed Vega-Lite subset that a `chart` block compiles to, with inline values only |
| Colour group | One set of chart marks with one colour, from `chart.category-1` to `chart.category-8` |
| Outline | The text form of a diagram: one line for each group, edge or message |
| Scene converter | The diagram frame code that turns Mermaid output into a scene |
| Scene check | The renderer check of each scene before it draws |
| Render request | The canonical JSON input of an extension call: block body, datasets, theme roles and size |
| Canonical JSON | JSON in the RFC 8785 form |
| Determinism rule | On one Wasm runtime, an extension module gives the same bytes for the same request ([components §10](architecture/components.md#10-extensions)). |
| Scene source | Code that returns a scene: the chart engine, the diagram frame or an extension module |
| Scene | An inert drawing of six shapes that a drawing engine or an extension returns |
| Scene text | The `content` strings of the text nodes of a scene |
| Placeholder | What a block shows when it cannot display, built from its source |
| Fill marker | A `{{fill: …}}` text from a `hasPlaceholders` fix, for a person or an agent to complete. Not a placeholder. |

### 2.3 Browser, trust and data

Homes: [browser](architecture/browser.md), [security](architecture/security.md), [data-policy](architecture/data-policy.md).

| Term | Meaning |
|---|---|
| Renderer | `@tavola/view`, the browser code that shows the doc view and the deck view |
| Native rendering | The renderer shows the `.tavola.md` file in the reader's browser, with no converter |
| Browser mode | Embedded mode, standalone mode or pre-rendered mode |
| Embedded mode | The renderer in a third-party host page, which sets the policy |
| Standalone mode | The renderer in `tavola-viewer.html`, the viewer web app or a managed viewer build |
| Public standalone viewer | The standalone viewer or viewer web app that anyone can get, not a managed viewer build ([data policy §7](architecture/data-policy.md#7-what-v1-ships)). Not "public viewer". |
| Pre-rendered mode | A static page that `tavola build` or the publish action writes, with no script |
| Publish action | The GitHub Action that validates a folder, pre-renders each file and writes a static site ([browser §4.1](architecture/browser.md#41-five-ways-in)) |
| Pre-render | Static HTML that the renderer writes at build time: a cache, not an export |
| Standalone viewer | `tavola-viewer.html`: one file with all bundle chunks inline |
| Viewer web app | The installable web app that runs standalone mode. Not "hosted viewer" or "viewer page". |
| Managed viewer build | A v1.1 standalone viewer that Tavola generates for one organisation, with its locked policy ([browser §5.1](architecture/browser.md#51-directives-for-each-browser-mode)) |
| Diagram frame | The sandboxed frame whose Worker turns Mermaid into a scene or PNG bytes ([components §5](architecture/components.md#5-the-mermaid-block)): a `srcdoc` frame, or a renderer origin frame under `isolation="origin"` ([browser §4.3](architecture/browser.md#43-isolation-options)). |
| Scene frame | The sandboxed frame whose Worker runs Vega or an extension and returns a scene. It has the form of the diagram frame. |
| DOM shim | Code that gives a Worker the DOM calls of Mermaid, such as linkedom with `OffscreenCanvas` text widths ([EXP-08 report](../features/012-mermaid-subset-fit/report.md#7-worker)) |
| Frame page | The HTML page of a diagram frame or a scene frame: a fixed page that `@tavola/view` builds from its boot script (U45), never file content |
| Boot script | The one script of a frame page. It starts the Worker for the frame bundle and passes messages through ([browser §1](architecture/browser.md#1-frames-and-data-flow)). |
| Frame bundle | The third-party code that a frame runs in its Worker: Mermaid, Vega or an extension host. A build artefact, never file content. |
| Image box | What a remote image shows until it loads: a box with its alt text and its network host |
| Restricted mode | A renderer state: each rich block shows its source as code. Not a browser mode ([browser §4.4](architecture/browser.md#44-restricted-mode)). |
| Trust zone | Untrusted, trusted or sandboxed. [Security §1](architecture/security.md#1-trust-boundaries) gives what each zone holds. |
| Safety claim | The public text "Safe to open from anyone": three promises and a "does not cover" list |
| Hidden carrier | Content that a reader can miss, such as an HTML comment |
| Hidden-content table | Each hidden carrier, with what the validator, the viewer and the agent view do |
| Invisible character | One of the five code points of `safety.invisible-character`: U+200B, U+200C, U+200D, U+2060 or U+FEFF ([rules](spec/rules.md#safety-rules)) |
| View source | The viewer control that shows the file source as text, with comments and `hints` values ([security §8](architecture/security.md#8-hidden-content-and-agent-input)). Not the "Show source" disclosure of a placeholder. |
| Plain-text view | The file source as plain text, with no Markdown parse, over a file limit ([security §7](architecture/security.md#7-resource-limits)) |
| Show text | The control of a chart, diagram or extension block that opens its long text alternative |
| Show hidden content | The viewer switch that shows a marker for each invisible character ([security §8](architecture/security.md#8-hidden-content-and-agent-input)) |
| Renderer origin | The separate origin that serves the frames under the `isolation="origin"` option |
| Leak matrix | The EXP-03 test of each leak channel in each browser engine, under each kind of host page CSP |
| Leak channel | One way to send data out, such as fetch or CSS `url()` |
| Canary host | A test network host: any request to it shows a leak |
| Signature line | The optional line 2 comment `# -----BEGIN TAVOLA SIGNATURE----- …`, or the reserved `C2PA MANIFEST` form |
| Signature state | `unsigned`, `valid_trusted`, `valid_unknown`, `invalid` or `not_checked` |
| Key fingerprint | The SHA-256 of a signer's public key, which the viewer shows |
| Trust store | The reader's or the organisation's list of known signer keys |
| Safety ceiling | A resource limit that every viewer applies, in [pins §10](architecture/pins.md#10-resource-limits). A schema can be stricter (C23). |
| Schema | One JSON Schema file of `docs/spec/schemas/`, such as the chart schema. `@tavola/schemas` builds a check from each one. |
| Schema limit | A stricter limit in a block schema, under a safety ceiling. [Rules](spec/rules.md#rule-ids) give the rule id of each. |
| Schema mismatch | One way in which a value does not match a JSON Schema: the failing keyword and its JSON Pointer. Not yet a diagnostic. |
| Static data | The rows that a block holds in the file. The block shows them before live data, or in place of it. |
| Data source | A URL for live data that the front matter `sources` map declares. Also "external" or "declared" data source. |
| Document key | The key of a remembered data answer: signer key and `id`, or the file SHA-256 if unsigned |
| Organisation policy | A `tavola-policy` file of `allow`, `deny` and `prompt` rules for external data sources and extensions |
| Locked rule | A policy rule with `locked: true`, which the reader cannot change |
| Policy layer | One of the four ordered rule sets of the policy gate: admin rules, reader choice, organisation defaults, the request of the file |
| Decision report | The record of each policy decision ([data policy §6.4](architecture/data-policy.md#64-decision-report)) |
| Policy gate | The renderer code that applies the policy layers before any fetch. Not "decision function". |

### 2.4 Agents, validation and search

Homes: [validator](architecture/validator.md), [search-and-citations](architecture/search-and-citations.md).

| Term | Meaning |
|---|---|
| Validator | The `@tavola/core` code that checks a file in eight ordered stages |
| Validator stage | Parse, structure, schema, references, content, safety, accessibility, deck fit |
| Diagnostic | One finding: a rule id, a severity, a message, a location and fixes |
| Rule registry | The [rules](spec/rules.md#registry) table of every rule id |
| Rule setting | A rule's severity or `off` in [tool configuration](architecture/validator.md#2-where-the-validator-runs) |
| Rule id | The name of a diagnostic rule, `category.name`, such as `deck.split` |
| Severity | `error`, `warning` or `note`. [Validator §3](architecture/validator.md#3-diagnostics) gives the meaning of each. |
| Conformance set | The `error` rules of the [rule registry](spec/rules.md#registry) that the conformance suite tests. Not "core set". |
| Fix level | `machineApplicable` (`--fix` applies it), `maybeIncorrect` or `hasPlaceholders` (a person or an agent reviews or completes it). Not "applicability level". |
| Quick fix | An editor action that applies one diagnostic fix |
| Problem panel | The editor or viewer panel that lists the diagnostics of a file |
| Agent format | The `--format agent` output of `tavola check`: short diagnostics for a language model ([validator §5](architecture/validator.md#5-messages)) |
| Fence repair | Six deterministic steps that repair fence errors before any language model round. The SYN-R5 re-parse check gates them. |
| Repair loop | The language model rounds of repair after fence repair, up to a [limit](architecture/pins.md#10-resource-limits). Then the agent runs `--degrade`. |
| Agent Skill | The package that teaches an agent to write and check Tavola |
| Agent Skills format | The open folder format of a Skill: `SKILL.md`, then `references/`, `assets/` and `scripts/` ([validator §7](architecture/validator.md#7-agent-skill)) |
| Syntax trap | One of the five syntax errors that agents make most; four have a rule id ([validator §7](architecture/validator.md#7-agent-skill)) |
| Retrieval agent | An agent that finds, quotes and cites passages from a library of files |
| Agent view | A file's doc view text, for an agent. The [hidden-content table](architecture/security.md#8-hidden-content-and-agent-input) gives the form of each hidden carrier. |
| Provenance envelope | The wrapper of each passage for an agent: file, anchor, signature state and hidden content |
| Search profile | The normative rules for search chunks, context lines and index text |
| Language model | An LLM that writes or repairs a file for an agent |
| Embedding model | A neural network that turns text into vectors for search |
| Search chunk | One retrieval unit. It never crosses a heading or a rich block. |
| Chunker | The code that splits the agent view into search chunks by the search profile |
| Context line | A line from the metadata before each search chunk |
| Index text | The text of a block that search uses ([search §2.2](architecture/search-and-citations.md#22-index-text)) |
| Reference indexer | `@tavola/index`: the TypeScript indexer and its MCP server |
| Citation object | A W3C Web Annotation with the explicit id, the slug, a quote and a target hash |
| Re-anchor outcome | `exact`, `moved`, `changed`, `relocated` or `orphaned` |
| Text directive | The `:~:text=` URL fragment that selects a quote |

### 2.5 Code and process

Homes: [implementation](architecture/implementation.md), [engineering](architecture/engineering.md), [roadmap](architecture/roadmap.md).

| Term | Meaning |
|---|---|
| Native binary | The `tavola` executable: a Node.js SEA with the CLI and its services ([implementation §3.2](architecture/implementation.md#32-the-binary)) |
| Wrapper | The Go or Python package that starts the native binary and sends JSON lines |
| Release folder | The renderer files that a host page copies, such as `view.js` and `tavola-csp.json` |
| Extension | A WebAssembly core module with zero imports that draws an extension block as a scene |
| Trust level | An extension class: `bundled`, `verified`, `community` or `private`. It waits for O23 (C51). |
| Prefix holder | The person or organisation that registered an extension prefix |
| Extension host | The renderer code in `exthost.js` that runs extension modules |
| Conformance class | Parser, Producer, Validator, Viewer, Browser Viewer, Exporter or Indexer |
| Conformance suite | The JSON test cases and the example file |
| Specification example | A specification `example` fence that becomes a conformance case |
| Gap list | Requirement ids with no case yet (U73) |
| Requirement coverage | A case or gap list row for each requirement id ([conformance §2](spec/conformance.md#2-conformance-case)) |
| Must-pass case | The example file. [Implementation §4.1](architecture/implementation.md#41-classes) gives its pass rule. |
| Conformance harness | The program that runs the conformance suite against an implementation |
| Adapter | A program that connects an implementation to the conformance harness |
| Node adapter | The adapter of `@tavola/core`, in `tools/conformance` |
| Results file | The JSON file of one conformance run: `conformance/results/<implementation>/<version>.json` ([conformance §4.2](spec/conformance.md#42-results-file)) |
| Corpus | `conformance/corpus/`: real documents that CI checks ([engineering §2](architecture/engineering.md#2-repository-layout)) |
| Hermetic test | A test that uses no network |
| Unit test | A test of test layer 1, run by Vitest, `go test` or pytest ([engineering §5.1](architecture/engineering.md#51-test-layers)) |
| Browser test | A test of test layer 5, run by Playwright Test in a browser engine ([engineering §5.1](architecture/engineering.md#51-test-layers)) |
| Property test | A test that checks one rule on many generated inputs |
| Differential test | A test that gives one input to two implementations and compares their output |
| Mutation score | The share of mutants that the tests of a mutation test set detect |
| Mutant | One injected code fault of a mutation run |
| Survivor | A mutant that no test detects |
| Equivalent mutant | A mutant that changes no behaviour, so no test can detect it |
| Mutation test set | The tests of one mutation run: the `unit`, `all` or `cases` set (U53) |
| Calibration factor | The ratio from a CI time to a reference laptop time |
| Conformant | Passes every required test of its conformance class |
| Reference laptop, reference phone | The devices of the time budgets ([pins §9](architecture/pins.md#9-time-budgets)) |
| Rebuild check | The nightly CI check that rebuilds the newest release and compares the unsigned SHA-256 values ([engineering §9](architecture/engineering.md#9-provenance-and-supply-chain)) |
| HIGH finding | A security finding or advisory rated HIGH or CRITICAL |
| 7-day advisory rule | The deadline of a patch for a HIGH finding ([pins §13](architecture/pins.md#13-release-rules)) |
| Release candidate | A `1.0.0-rc.N` release of milestone M5 ([pins §13](architecture/pins.md#13-release-rules)) |
| Merge queue | The GitHub feature that tests each pull request on the newest `main` before the merge |
| Ruleset | A set of GitHub branch or tag protection rules |
| Required check | A check that a ruleset needs before a merge: `ci-ok`, CodeQL or `dependency-review` (ENG-14, C45) |
| Attestation | A Sigstore-signed statement about one artefact: SLSA provenance or an SBOM |
| Trusted publishing | npm and PyPI accept a short-lived OIDC token from one workflow, not a stored token |
| Lazy consensus | A proposal passes when no editor objects by the end of its last call |
| Last call | The fixed review time before the editors decide an RFC ([implementation §5.1](architecture/implementation.md#51-change-process)) |
| Review terms | Approver, delta review, Route A/B: [review standard §3, §9](REVIEW-STANDARD.md#3-roles) |
| Owner role | The maintainer of a file or an open item: the specification editor, or the core, renderer, security or agent tools lead |
| v1.1 | The release after v1.0 that adds policy enforcement |
| 1.x | Any minor release after v1.0, v1.1 included. Work marked only 1.x has no date. |
| Archive | `docs/archive/`: evidence only. Never take a rule from it. |

### 2.6 Software factory

Homes: [factory](factory/README.md), [guardrails](factory/guardrails.md), [code intelligence](factory/code-intelligence.md), [names](factory/names.md), [delivery roadmap](architecture/delivery-roadmap.md).

| Term | Meaning |
|---|---|
| Software factory | The agents, gates and records that take a change from idea to release |
| Spec Kit | The GitHub toolkit for spec-driven work: spec, plan, tasks, then code |
| Preset, Spec Kit extension | Local parts that change or add Spec Kit commands and templates |
| Slice | One outcome on the [delivery roadmap](architecture/delivery-roadmap.md#1-how-to-use-this-roadmap) that one feature folder builds, from brief to merge |
| Contract slice | A slice that freezes a seam, such as a schema or a protocol, before other slices build on it |
| Brief | One page that scopes an idea: problem, user, lane, appetite, non-goals |
| Lane | Fix, Small, Feature or Experiment: how much process a change gets |
| Appetite | The target size, in changed lines of code and config, that a brief sets (U36, U52). [Factory §2](factory/README.md#2-lanes) gives the rule. |
| Forecast | A brief's size of code and config, tests, test data and review fixes, from the closest finished slice. [Slice size](factory/sizing.md#2-forecast-steps) gives the steps. |
| Size log | The table of each slice's appetite, forecast and size before review ([size log](architecture/size-log.md#1-rows), U52) |
| Goal result | A measured result against a feature or quality target, with a verdict: `meets`, `partly`, `misses` or `baseline` ([goal results](architecture/goal-results.md#1-results), U67) |
| Goal tracker | The generated page of results for each feature and quality target, and of parser case counts. Not OpenSSF Scorecard ([goal tracker](architecture/goal-tracker.md#1-features)) |
| User docs | The generated pages for authors in [`docs/user/`](user/README.md) (U75) |
| Test data | Cases, examples and fixtures that tests read. [Slice size §1](factory/sizing.md#1-what-each-class-counts) gives the paths. |
| Non-goal | A thing that a brief or spec says the change does not do |
| Scenario | A given, when, then case in a spec, with an id such as `S-004` |
| Trace matrix | The table from requirement to decision, rule id, scenario and test |
| Red-first | Tests fail on their own commit before the code exists |
| Setup commit | A commit before the red commit that holds runner files and no product source (U40) |
| Agent harness | The program that runs an agent session and gives it tools, such as Claude Code, OpenCode, Codex or Antigravity |
| Antigravity | The agent harness of Google: an app, a CLI and IDE extensions, with remote agents ([factory §8](factory/README.md#8-agents), U42) |
| Hook | A command that an agent harness runs before or after a tool call |
| Hook input | The JSON that an agent harness sends a hook on standard input: the tool and its input |
| Edited path | A file path that a hook input names as added, changed, moved or deleted |
| Patch body | The text of one tool input that changes one or more files, with a `*** Add File:`, `*** Update File:`, `*** Delete File:` or `*** Move to:` line for each path |
| Edit guard | The hook, `factory edit-guard`, that blocks an edit to a frozen scenario test in each agent harness |
| Fixture | A temporary folder or Git repository that a factory test builds, with the files that the test needs |
| Complexity ledger | The `plan.md` table that gives the scenario behind each new part |
| Ratchet | A CI check that a metric is no worse than on `main` |
| Ratchet baseline | The committed list of old faults that a ratchet allows, such as `tools/factory/names-baseline.json` |
| Name check | One check of a name rule of [names §7](factory/names.md#7-checks), run by `factory:names` |
| Symbol | A named thing in code, such as a function, type, class, constant or variable |
| Commit | One git commit, with a message in the form of [names §5.3](factory/names.md#53-commands-files-and-records) |
| Repository | A Git repository: this one, a fixture, or one on GitHub, named `owner/name` |
| Workflow run | One run of a GitHub Actions workflow, with a numeric run id |
| Risk class | High, medium or low, set by the paths that a change touches |
| Class charter | A review charter that the owner approves once for one risk class |
| Review panel | The six review agents, each with one lens |
| Factory graph | The JSON graph from symbol to file, CALM node and scenario |
| CALM conformance | The check that code dependencies match CALM relationships |
| Lexicon | The glossary terms, which each name in code uses, in the case of its language ([names §2](factory/names.md#2-the-lexicon)) |
| Verb lexicon | The verbs that start a function name, each with one meaning and one result ([names §3](factory/names.md#3-the-verb-lexicon)) |
| Exemplar module | A short module in each language that follows every name rule. Agents read it before they write code. |

## 3. Words with one meaning

| Write | Meaning | Do not write |
|---|---|---|
| owner | The project owner, who sets the requirements and U1 to U14. In an L3 header, **Owner:** names the role or topic file that maintains the file. | "owner" for a prefix, code, policy or security owner |
| user | A person who uses Tavola or its tools | "owner" for such a person |
| core | `@tavola/core` only. "WebAssembly core module" and "CPU core" are the only other uses. | "core" for other code, such as "core block" |
| built-in | A block, block name, theme or catalogue entry that ships with Tavola | "core" |
| WebAssembly core module | A [WebAssembly](architecture/pins.md#3-standards) module, not a WebAssembly component | "core" alone |
| Skill main files | The `SKILL.md` body and `references/vocabulary-card.md`, which an agent always loads | "Skill core" |
| trusted viewer code | The core, plus the renderer's DOM builder, policy gate and fetcher | "viewer core" |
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
| deck profile | The validator option `--profile deck`. Stage 8 runs as [validator §1](architecture/validator.md#1-stages) gives. | "profile" alone |
| document, Tavola document | Any Markdown file that a Tavola tool reads, in either parse mode. This repository has "docs"; YAML has "YAML document". | "document" for a doc |
| file, in code | A path or the bytes on disk. A name in code calls the content that a Tavola tool reads `document` (U28). | `file` or `doc` for a parsed document |
| file region | One of the three regions of a file, in order: front matter (with the optional line 2 signature), body, asset section | "region" alone, if it could mean a slide region |
| slide region | A fixed area of the slide canvas that a layout fills ([deck model §1](spec/deck-model.md#1-region-geometry)) | "region" alone, if it could mean a file region |
| slide cell | A group of slide items that a layout places in one slide region | "cell" alone, if it could mean a table cell |
| table cell | One cell of a GFM table or a CSV dataset | "cell" alone, if it could mean a slide cell |
| language model, embedding model, doc model, deck model | The full term. [Section 2](#2-terms) defines each one. | "model" alone |
| source | The text of a file or a block | "source" alone for a data source |
| fix | A diagnostic fix: the edits that the validator offers for one diagnostic | "fix" for "set" or "decide"; "fix" for a security "patch" |
| layer | Use only with a qualifier: "documentation layer", "format layer", "policy layer", "test layer" or "Tavola layer". In L0 files and STANDARD, "layer" alone means documentation layer. | "layer" alone elsewhere |
| mode | Use only with a qualifier: "parse mode", "browser mode", "restricted mode" or "Vitest browser mode" | "mode" alone; "light mode" for a colour scheme |
| level | Use only with a qualifier. The qualifiers are "heading level", "card heading level", "slide level", "fix level", "fallback level", "nesting level", "trust level", "SLSA level", "WCAG conformance level" or "top level" | "level" alone, or for a severity |
| part, item | Use only with a qualifier: "slide part", "slide item", "text item", "list item" or "open item". A generic table column is "Section" or "Entry". | "part" or "item" alone |
| component | A WebAssembly component, which v1 does not allow | "component" for a "block type" |
| origin | A web origin: scheme, host and port. The decision report field `origin` is the policy source. | "origin" for who decided |
| extension | Alone, a Tavola extension ([§2.5](#25-code-and-process)). Qualify the others: "GFM extension" (a GFM syntax addition, such as tables) or "VS Code extension". | "extension" alone for a GFM or VS Code extension |
| container | Use only with a qualifier. "Reserved container": `:::name`. "Block container": the document, a block quote or a list item. Also "ZIP container" and "scroll container" (a box that scrolls). | "container" alone |
| token | Use only with a qualifier. "Design token": a typed DTCG theme value. "Publish token": a registry credential. "Per-reader token": a value in the path or query of a URL that names one reader. Also "marker token" and "language model token". | "token" alone |
| manifest | Use only with a qualifier: "extension manifest", "web app manifest" or "C2PA manifest" | "manifest" alone |
| Producer class | The conformance class of a tool that writes Tavola files: a "Producer-class tool" | "producer" alone |
| reader | A person who reads a file. In [STANDARD](STANDARD.md#1-who-reads-these-docs-and-how), a person or an agent who reads the docs. | "reader" for a program: write "parser" or "viewer" |
| policy enforcement | A managed viewer build (v1.1) applies the locked rules, and the host page and the reader cannot change them. The decision report says `enforced`. | "enforce" in the ordinary sense: write "apply" |
| above, higher (heading) | With a smaller heading level number: level 1 is above level 2 | "deeper" or "less" for a heading, with no level number |


### 3.1 Synonyms not used in code

A name in code never uses a word of the first column. It uses the glossary term of the second column, in the case of its language (U33). `factory:names` reads this table.

| Synonym | Term |
|---|---|
| presentation | deck |
| slideshow | deck |
| frontmatter | front matter |

## 4. Id families

| Id | Meaning | Home |
|---|---|---|
| K1 to K15 | The 15 key decisions | [overview §2](architecture/README.md#2-the-15-key-decisions) |
| SYN-, CMP-, VIE-, SEC-, AGT-, PKG-, PPT-, BRW-, ENG-nn | Decision ids by area: syntax, blocks, views, security, agents, packaging, PowerPoint, browser, engineering | [decision register](architecture/decision-register.md) |
| U1 to U45, U48 to U78, U80, U83 | Owner decisions, which override every other decision. The register explains each gap. | [decision register](architecture/decision-register.md#owner-decisions-u) |
| C01 to C71 | Conflicts between earlier decisions, and their resolutions | [conflict log](architecture/conflict-log.md) |
| EXP-01 to EXP-22 | Validation experiments | [experiments](architecture/experiments.md#1-product-experiments) |
| X-ENG-1 to X-ENG-8 | Engineering platform experiments | [experiments](architecture/experiments.md#2-platform-experiments) |
| O1 to O46, O49, O50, O53, O54, O59, O62, O63 | Open items, each with an owner role and a due milestone. Work in flight reserves some ids before their rows merge. | [open items](architecture/open-items.md) |
| RK1 to RK7 | Main risks | [roadmap §3](architecture/roadmap.md#3-main-risks) |
| SL-01 to SL-76 | Delivery roadmap slices | [delivery roadmap](architecture/delivery-roadmap.md#2-rules-for-the-slice-graph) |
| `S-NNN` | Scenario ids, unique within one feature folder | [factory §5](factory/README.md#5-proof-by-tests) |
| `R-<AREA>-<NNN>` | Requirement ids: one for each BCP 14 requirement of the specification, such as `R-PKG-001` | [implementation §4.3](architecture/implementation.md#43-language-policy) |
| M0 to M5 | Milestones before v1.0 | [roadmap](architecture/roadmap.md#1-milestones) |
| P1 to P5 | The five principles | [requirements](requirements.md#v1-scope) |
| W01 to W21 | Canonical writer rules | [format §11](architecture/format.md#11-canonical-writer-rules) |
| SYN-R1 to SYN-R5 | The fence rules of SYN-12 | [conflict log](architecture/conflict-log.md), C18 |
| F1 to F12 | Fuzz targets | [engineering](architecture/engineering.md#52-fuzz-targets) |
| LC1 to LC18 | Leak channels of the EXP-03 leak test | [security §2.1](architecture/security.md#21-leak-channels) |
| L0 to L4 | Documentation layers: map, overview, topic file, record, archive | [STANDARD](STANDARD.md#1-who-reads-these-docs-and-how) |
| BRW-A1, BRW-A2, BRW-N1, BRW-N2, BRW-H1, BRW-H2 | The six options of BRW-01. BRW-H2 is the chosen option. | [browser, option table](architecture/browser.md#why-this-design) |
| Criterion names | The names of the v1 quality targets, such as "Safety" | [pins §11](architecture/pins.md#11-quality-targets-for-v1) |
| `category.name` | Diagnostic rule ids, such as `deck.split` | [rule registry](spec/rules.md#rule-ids) |
| `tav-` | The DOM id prefix of the renderer's fragment map in embedded mode | [browser §4.2](architecture/browser.md#42-embedded-mode) |

## 5. Abbreviations and units

| Abbreviation | Meaning |
|---|---|
| ABI | Application binary interface |
| ABNF, EBNF | Augmented and Extended Backus–Naur form: notations for grammars |
| AI | Artificial intelligence |
| API | Application programming interface |
| ARIA | WAI-ARIA, the W3C attributes that give roles and names to assistive technology |
| ASCII | The 7-bit US character set |
| AVIF, GIF, JPEG, PNG, WebP | Raster image formats |
| BCP 14, BCP 47 | IETF best current practice: requirement keywords; language tags |
| Bidi | Bidirectional text. Bidi controls are code points with no visible form that change the display order. |
| BM25 | A keyword ranking function |
| C2PA | Coalition for Content Provenance and Authenticity |
| CC BY 4.0, CC0 | Creative Commons licences: attribution; public domain |
| CDATA | An XML text section that is not markup |
| CDN | Content delivery network |
| CALM | FINOS Common Architecture Language Model |
| CI | Continuous integration |
| CISO | Chief information security officer |
| CLA | Contributor licence agreement |
| CLI | Command-line interface: the `tavola` command |
| CORS | Cross-Origin Resource Sharing |
| CPU | Central processing unit |
| CR, LF, CRLF | Line-end characters: carriage return, line feed, and the pair |
| CSP | Content Security Policy |
| CSS, CSSOM | Cascading Style Sheets, and its object model in the browser |
| CSV | Comma-separated values |
| CVE | Common Vulnerabilities and Exposures: a public vulnerability id |
| CVSS | Common Vulnerability Scoring System |
| DCO | Developer Certificate of Origin: a commit sign-off |
| DNS | Domain Name System |
| DOM | Document Object Model |
| DSSE | Dead Simple Signing Envelope |
| DTCG | W3C Design Tokens Community Group |
| FTS5 | SQLite full-text search, version 5 |
| GC | Garbage collection |
| GFM | GitHub Flavored Markdown |
| HSM | Hardware security module |
| HTML | HyperText Markup Language |
| HTTP, HTTPS | Hypertext Transfer Protocol, and its encrypted form |
| IANA | Internet Assigned Numbers Authority |
| IETF | Internet Engineering Task Force |
| IP address | Internet Protocol address |
| ISO | International Organization for Standardization |
| JDF | Joint Development Foundation |
| JIT | Just-in-time compilation |
| JSON, JSONL | JavaScript Object Notation; JSON lines, one JSON value on each line |
| JWS | JSON Web Signature |
| KiB, MiB | 1,024 bytes; 1,048,576 bytes |
| KPI | Key performance indicator |
| LLM | Large language model |
| LSP | Language Server Protocol |
| LTS | Long-term support |
| MCP | Model Context Protocol |
| MIT, ISC, BSD, Apache-2.0, MPL, GPL, LGPL, AGPL, SSPL | Software licences |
| NaN | Not a number: a floating-point value whose bit pattern can differ between Wasm runtimes |
| NFC | Unicode Normalization Form C |
| OCI | Open Container Initiative |
| OIDC | OpenID Connect |
| OS | Operating system |
| OSV | Open Source Vulnerabilities database |
| OV certificate | An organisation-validated code-signing certificate |
| OWF, OWFa | Open Web Foundation, and its patent agreement |
| PAE | Pre-authentication encoding: the DSSE bytes that a signature covers |
| PDF, PDF/UA, PDF/A | Portable Document Format; its ISO profiles for accessibility and for archives |
| PEP | Python Enhancement Proposal |
| REUSE | A specification for licence and copyright data in each file |
| RFC | With a number, such as RFC 8785: an IETF Request for Comments. With no number: a Tavola change proposal ([implementation §5.1](architecture/implementation.md#51-change-process)). |
| RGI | "Recommended for general interchange", a Unicode emoji status |
| RRF | Reciprocal rank fusion of a keyword list and a vector list |
| SCIP | SCIP Code Intelligence Protocol: an open format for code indexes |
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
| SSH | Secure Shell |
| STRIDE | Spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege |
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
| ARIA live region | A page region whose changes a screen reader announces |
| ATX heading | A Markdown heading that starts with `#` |
| Authenticode | The Windows code-signature format |
| `blob:` URL | A browser URL that points to data in the memory of the page |
| closed disclosure | A `<details>` element that shows only its summary until the reader opens it |
| CODEOWNERS | The GitHub file that names the reviewers of each folder |
| confusable | A character that looks like another character (UTS #39) |
| default-ignorable code point | A Unicode code point with no visible form, such as U+034F |
| DOM clobbering | An attack in which an element id overwrites a global JavaScript name |
| Frictionless v2 | Frictionless Data Table Schema v2: field types for tables |
| Fullscreen API | The browser API that shows one element on the whole screen |
| idempotent | Gives the same result when it runs again on its own output |
| info string | The text after the opening fence of a fenced code block. Tavola reads its first word as the block name. |
| `Intl.Collator` | The JavaScript API that sorts text by language rules |
| isolate | A bidi isolate: text that cannot change the display order of the text around it |
| JSON Pointer | An RFC 6901 path into a JSON or YAML body, such as `/y` |
| LatentMD | A study of agent Markdown output that measured fence errors ([validator §6](architecture/validator.md#6-fence-repair)) |
| lazy continuation | A line with no `>` mark that CommonMark joins to the paragraph above it in a block quote |
| library link | A relative link to a `.md` file or a path, inside the library root |
| library root | The top folder of a library. A viewer uses the folder that it opened. The MCP server and the indexer get their library roots when the MCP server starts. |
| `light-dark()` | The CSS function that picks one of two colours by the colour scheme |
| magic bytes | The first bytes of a file, which identify its format |
| Mark of the Web | The operating system flag on a file that came from the internet |
| mdast | The Markdown syntax tree format of the [unified](architecture/pins.md#72-other-named-tools-and-services) project |
| opaque origin | A unique origin that matches no other origin, such as a sandboxed frame without `allow-same-origin` |
| parser differential | Two parsers that read the same bytes in different ways |
| Private Network Access | A browser rule: a public page needs permission to reach a private address |
| pull diagnostics | The LSP request `textDocument/diagnostic`, by which the editor asks for diagnostics |
| punycode | The ASCII form of an internationalised domain name, which starts with `xn--` |
| registrable domain | The domain under a public suffix, such as `example.com.au` |
| request interception | A headless browser feature that allows or aborts each request of a page |
| setext heading | A Markdown heading whose text has a `===` or `---` line under it |
| shadow root | The root of a DOM subtree that the page styles and ids cannot reach |
| SharedArrayBuffer | Memory that Workers share, only under cross-origin isolation |
| special-use name | A DNS name that IANA reserves for special use, such as `localhost` or a `.local` name |
| `srcdoc` frame | A frame whose page comes from its `srcdoc` attribute, not from a URL |
| thematic break | A Markdown line of `***`, `---` or `___`: a horizontal rule |
| Trusted Types | A browser API that blocks strings in HTML sinks |
| VisCoder2 | A benchmark of the chart code that language models write |
| web app manifest | The JSON file that names an installable web app, its icons and its start page |
| Web Crypto | The browser and Node.js cryptography API, such as `crypto.subtle.digest` |
| WIT world | The WIT description of the imports and exports of a Wasm component |
| Worker | A browser or Node.js thread that runs a script apart from the page |
| Zipdown | A Markdown format with embedded assets. Tavola keeps its asset model, not its container. |

## 7. Read next

- [Documentation index](README.md): the section that answers each common question.
- [Pins](architecture/pins.md#7-tools): each tool and library, with its version.
- [STANDARD](STANDARD.md#4-one-fact-one-place): the home of each term and id.
