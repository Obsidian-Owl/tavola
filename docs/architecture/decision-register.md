# Tavola v1 decision register

**Status:** current. **Purpose:** the final status and title of each of the 144 decision ids, and the owner decisions U1 to U45, U48 to U52, U56 to U62. **Owner:** specification editor.

This register lists every decision id from the nine analyses, with its final status, and the owner decisions U1 to U45, U48 to U52. The Title column gives the short title that every topic Decisions table uses. The topic files in this folder give the rules and the reasons. Conflict ids (C01 to C71) point to the [conflict log](conflict-log.md). REV ids point to the [archived review](../archive/review.md). The [glossary](../glossary.md) defines every id family.

The owner decision id after U45 is reserved for SL-05, and the next one stays a gap.

To find one row, search for `^| SEC-07 |`.

| Status | Meaning |
|---|---|
| Accepted | The decision stands as the analysis wrote it. The statement MAY add detail from the analysis that holds the decision. |
| Changed by integration | The decision stands with the change in the "Final statement" column. The restructure moved PKG-08 and PKG-09 to this status from Accepted, because their statements carry the integration changes of C32. |
| Changed by review | The decision stands with a change and any earlier integration change. The change comes from the review, an owner decision, the restructure (C39 to C68) or a pull request review (C69). The statement names the REV, U or C id. The restructure also corrected C12 and C37 in place, and their **[Changed]** notes give the reason. C64 changed the byte unit of the C07 and C08 budgets, and of the AGT-01 and BRW-08 time budgets, to KiB and MiB. |
| Superseded | Another decision replaces it. The column names the replacement. |
| Rejected | The integration does not adopt the whole decision. |
| Withdrawn | v1 drops one part of a decision. [Withdrawn parts of decisions](#withdrawn-parts-of-decisions) names the part. |

## Decision counts by status

| Analysis | Decisions | Accepted | Changed by integration | Changed by review | Superseded | Rejected |
|---|---|---|---|---|---|---|
| 01 SYN | 12 | 7 | 1 | 3 | 1 | 0 |
| 02 CMP | 19 | 9 | 2 | 8 | 0 | 0 |
| 03 VIE | 15 | 8 | 2 | 5 | 0 | 0 |
| 04 SEC | 19 | 3 | 2 | 14 | 0 | 0 |
| 05 AGT | 13 | 6 | 2 | 5 | 0 | 0 |
| 06 PKG | 21 | 6 | 3 | 12 | 0 | 0 |
| 07 PPT | 6 | 6 | 0 | 0 | 0 | 0 |
| 08 BRW | 8 | 5 | 0 | 3 | 0 | 0 |
| 09 ENG | 31 | 30 | 0 | 1 | 0 | 0 |
| **Total** | **144** | **80** | **12** | **51** | **1** | **0** |

v1 drops eleven parts of decisions: it withdraws them, another decision supersedes them, or they wait for an open item. v1 defers nine to 1.x. The end of this register lists them, after the owner decisions.

## 01 Syntax and document model (SYN)

| ID | Title | Status | Final statement |
|---|---|---|---|
| SYN-01 | CommonMark with GitHub extensions and alerts | Accepted | Use CommonMark 0.31.2, four GFM extensions, GitHub footnotes and the five GitHub alerts, pinned by tests. |
| SYN-02 | Only the block name on the fence line | Changed by review | Put only the block name on the fence line; put the id and the parameters in the body. Other words on the fence line give only a warning, so the rule is a SHOULD (C60). |
| SYN-03 | Built-in names and dotted extension names | Accepted | Use undotted built-in names and `prefix.name` extension names, active only in Tavola mode. |
| SYN-04 | Two body kinds: mapping and payload | Accepted | Use two body kinds: a mapping, or a payload with an optional `---` YAML header. |
| SYN-05 | Tavola YAML, a strict YAML subset | Accepted | Use Tavola YAML: YAML 1.2.2 with no anchors, aliases, tags or merge keys; the schema sets types. |
| SYN-06 | Heading id comments; GitHub slugs as aliases | Accepted | Write heading ids as a final `<!-- id: x -->` comment; keep GitHub slugs as aliases; give paragraphs no ids in v1. |
| SYN-07 | YAML front matter with four required fields | Changed by review | Use `---` YAML front matter at byte 0 with 15 fields. Add `deck` and `requires`, and drop `signature`. Take the `sources` and `extensions` shapes from SEC-07 and PKG-11 (C10, C14, C29). Require `tavola`, `title`, `description` and `date`. Warn with `meta.self-describing` when `topics` or `audience` is absent. Show `description` under the H1 and every other field in "Document info" (REV-10, REV-15). |
| SYN-08 | Raw HTML shows as text | Changed by integration | Show raw HTML as text and map four inline tags. Show HTML comments, other than the three structural forms, as "Hidden comment" markers (C13). Two of the forms are HTML comments; the line-2 signature is a YAML comment. |
| SYN-09 | Reserved `:::` containers | Accepted | Reserve `:::name[label]{attrs}` containers; v1 shows their content in place. |
| SYN-10 | The Tavola tree | Accepted | Define the Tavola tree as an mdast profile with UTF-8 byte positions and one JSON form. |
| SYN-11 | Writer rules W01 to W21 | Changed by review | Follow canonical writer rules W01 to W21 ([format §11](format.md#11-canonical-writer-rules)). W21 forbids flow mappings in block bodies (REV-14). W12 writes each list of scalars in block style (C59). W17 allows the heading id comment and the asset section (C47). |
| SYN-12 | Fence repair rules, replaced by AGT-06 | Superseded | AGT-06 replaces it with six fence repair steps. The SYN-R5 re-parse check stays as the final gate (C18). |

## 02 Components (CMP)

| ID | Title | Status | Final statement |
|---|---|---|---|
| CMP-01 | One catalogue entry for each block type | Changed by review | Define each block type by a catalogue entry with a JSON Schema; change it only by additions. The `export` field keeps only `pdf` (C21). An unknown top-level block field is the error `schema.unknown-property`, except under `hints` (C32, REV-16). |
| CMP-02 | A small `chart` block | Accepted | Use a small Tavola `chart` block with Vega-Lite field names. Its own keys, such as `x-title`, use kebab-case (C71). |
| CMP-03 | Six chart types | Changed by review | Support `bar`, `line`, `area`, `scatter`, `pie` and `donut`; limit pie and donut to 2–6 slices. `line` and `area` accept `date`, `datetime`, `yearmonth`, `year`, `integer`, `number` or `string` on `x` (REV-04). A `y` list has at most 8 columns (C43). `line` takes `labels` and not `stack`; `area` takes `stack` and not `labels` (C63). The rationale no longer cites PowerPoint (C21). |
| CMP-04 | Charts compiled to locked Vega-Lite | Changed by review | Compile charts in the renderer to a locked Vega-Lite 6 profile: inline values, aliased fields, no transforms, no expressions. A conformance test checks that no file string reaches a `signal` or `expr` property (REV-17). The profile sets `aria: false`, and the renderer writes the mark labels from the scene (C65). Each unit spec has an `order` channel on `_row` (C66). |
| CMP-05 | Chart interaction in the renderer | Accepted | Draw chart hover detail, keyboard focus and "Show data" in the renderer, from a row key on each mark. |
| CMP-06 | The `dataset` block | Accepted | Use a `dataset` block with a YAML body: a `fields` map and a `csv` literal (C15). Field options, such as `number-format`, use kebab-case (C71). |
| CMP-07 | One CSV dialect and nine field types | Accepted | Use RFC 4180 CSV and nine Frictionless v2 types, each with one strict lexical form. |
| CMP-08 | Each dataset shows as a sortable table | Accepted | Show each dataset as a sortable table, with right-aligned numbers and renderer hover detail. |
| CMP-09 | GFM pipe tables for display only | Accepted | Keep GFM pipe tables for display only. |
| CMP-10 | Charts share a dataset by id | Accepted | Let several charts use one dataset by id; aggregate in the renderer. |
| CMP-11 | A Mermaid subset | Changed by review | Accept a Tavola Mermaid subset: `flowchart` and `sequenceDiagram`; the header holds only `id` (C16). Plain mode draws a block that passes the subset check; `--fix` adds an absent `id` header (REV-09). |
| CMP-12 | Mermaid with a locked configuration | Changed by review | Draw Mermaid with a locked configuration and a theme map. Reference Mermaid 12.4.1, exact pins in each release, `layout: "elk"` (U48), `maxEdges: 300`, no Office slot names (C06, C21, C23). |
| CMP-13 | Source and outline as diagram fallback | Accepted | Use the source and a generated outline as the diagram fallback and long text alternative. |
| CMP-14 | Extensions as zero-import Wasm modules | Changed by review | Define an extension as a WebAssembly 2.0 core module with zero imports. The canonical ABI lifts its exports to the `block-renderer` WIT world (C33, REV-06). Requests and results are canonical JSON (RFC 8785), and an error is `{code, message, path, hint}` (C42). |
| CMP-15 | One inert scene format | Changed by integration | Use one inert scene format for charts and extensions; paint uses the VIE-10 colour roles (C26). |
| CMP-16 | A placeholder with the block content | Accepted | Show a placeholder with title, description, data and source for each block that cannot display. |
| CMP-17 | Short and long text alternatives | Changed by integration | Require short and long text alternatives and no colour-only meaning; at most 8 colour groups from `chart.category-1` to `chart.category-8` (C26). |
| CMP-18 | Index text from fixed rules and pinned modules | Changed by review | Make index text a fixed function of the block source, and for an extension block also of its pinned module. For an extension block, the indexer runs the pinned module under the determinism rule. It takes the `content` string of each text node in the scene. The citation records the module digest. An absent or failed module gives the block `description`. Validators never run modules (REV-17, C48). |
| CMP-19 | One render path for each block type | Changed by review | Make the browser the primary display. The diagram frame converts Mermaid output to a checked scene (or PNG). Vega runs in a Worker inside the scene frame, and BRW-04 budgets apply (C03, C04, C07, C62, REV-01). |

<a id="03-views-theming-and-export-vie"></a>

## 03 Views, themes and export (VIE)

| ID | Title | Status | Final statement |
|---|---|---|---|
| VIE-01 | Slides start at the slide level | Accepted | Start a slide at each heading at the slide level, which is 2 by default. |
| VIE-02 | A thematic break starts a continuation slide | Accepted | Make a top-level thematic break start a continuation slide; the writer uses `***` (C11). |
| VIE-03 | Structure on slides, paragraphs in notes | Accepted | Put structure on slides, and send paragraphs to speaker notes. |
| VIE-04 | Four view markers, one registry with alerts | Changed by review | Mark view exceptions with `[!slide]`, `[!slide-only]`, `[!notes-only]` and `[!doc-only]`, in one registry with the GitHub alerts (C12). An empty marker block SHOULD stand directly after its heading, with only blank lines between them (REV-14, C60). |
| VIE-05 | Eight layouts from the cells, with override | Changed by review | Choose one of eight Tavola layouts from the slide cells by default. `[!layout NAME]` overrides with one of the same eight, and adds no grid block. It falls back to the automatic layout when it cannot hold the cells. Rules: `deck.layout-unknown`, `deck.layout-duplicate`, `deck.layout-position` and `deck.layout-mismatch` (U12, C54). A `layout` marker SHOULD have section scope (C60). |
| VIE-06 | Fixed canvas, count budgets, fixed splits | Changed by integration | Use a 1280×720 px canvas, count budgets, a 24 px minimum and deterministic splits. Deck tables scroll and sort; only deck PDF cuts rows (C27). |
| VIE-07 | One page contract for each view | Changed by integration | Specify both views as a view model and one page contract, for native rendering only. The converter column is void (C22). |
| VIE-08 | Responsive doc view with a contents list | Accepted | Show the doc view as one responsive column with a contents list and print rules. |
| VIE-09 | The deck presents in the browser | Accepted | Present the deck in the browser with keyboard control, fullscreen and a presenter window. |
| VIE-10 | One DTCG theme file, view roles, 8 colours | Changed by review | Store a theme as one DTCG 2025.10 resolver file with view roles and 8 chart colours. Any DTCG colour space, with a required `hex` fallback (PPT-A02). A theme sets `size.deck-title` from 36 to 72 px and each other `size.deck-*` design token from 24 to 72 px (C61). The Tavola key `theme-version` uses kebab-case (C71). |
| VIE-11 | One fixed table compiles the design tokens | Accepted | Compile design tokens through one fixed table to CSS, Vega-Lite and Mermaid. |
| VIE-12 | The dark colour scheme is a `mode` modifier | Accepted | Express the dark colour scheme as a `mode` modifier with `light-dark()` pairs. |
| VIE-13 | Front matter names the theme, never fetched | Changed by review | Name the theme in front matter and never fetch it; names are `name` or `prefix.name` (C24). Forced, then installed themes win; a file theme needs an `x-` name (REV-17). |
| VIE-14 | No author CSS, and a contrast gate | Accepted | Allow no author CSS; generate all styles from typed tokens; reject themes that fail contrast. |
| VIE-15 | Tagged PDF from the `static` pre-render | Changed by review | Export only tagged PDF. Headless Chromium prints the `static` pre-render with JavaScript off, and aborts every request except `data:`, `blob:` and renderer files (C30, REV-07). No running headers or page-numbered contents (U9). |

## 04 Security and trust (SEC)

| ID | Title | Status | Final statement |
|---|---|---|---|
| SEC-01 | Trust only trusted viewer code | Accepted | Treat the file, the drawing engines, the extensions and the data sources as hostile; trust only the trusted viewer code. |
| SEC-02 | Three browser modes, same trust zones | Changed by review | Use three browser modes with the same trust zones. Drawing engines run in `srcdoc` frames with their own CSP, and the element is `<tavola-view>` (C02, C19). Pre-rendered mode writes the `static` pre-render, with no script (C20, C22). The host page policy MUST have a `frame-src` rule, else restricted mode (REV-02). The `isolation="origin"` option sets `frame-src` to the renderer origin only (C40). In embedded mode, trust equals host page trust: no signer names, and consent accepts only trusted events (REV-08). |
| SEC-03 | Typed DOM, Trusted Types, strict CSP | Changed by integration | Build pages only from the Tavola tree, with Trusted Types and a strict CSP. Prefix DOM ids with `tav-` only in embedded mode (C05). |
| SEC-04 | No raw HTML; comments as markers | Changed by integration | Never output raw HTML; map four tags, not five; show comments as "Hidden comment" markers (C13). |
| SEC-05 | Four link kinds; navigate only on click | Changed by review | Allow four link kinds: in-document `#` links, web links (`https:`, `http:`), `mailto:` links and library links. Show the real destination, and navigate only on a click. An in-document link SHOULD name an anchor that exists (C60). |
| SEC-06 | Checked raster images; remote images need consent | Changed by review | Show embedded raster images only, after a size, hash and magic-byte check. SVG is not an asset type in v1. No `blob:` or `data:` URL for SVG, HTML or XML. Remote images load only with consent, and only from a declared `image` data source (REV-01, C49). |
| SEC-07 | Exact declared HTTPS `GET` sources | Changed by review | Declare external data sources as exact HTTPS GET URLs. The renderer fetches them; the core does no I/O (C44). Each declaration names its blocks in a `blocks` list (C25). The prompt shows the full URL. Private Network Access covers names that resolve to private addresses (REV-17). The public standalone viewer never fetches in v1. A v1.1 managed viewer build fetches only from the origins that its locked policy approves (C39). A data source has no `refresh` key: after approval, it loads on open (C50). A data source name is a Tavola id (C59). Its keys, such as `max-bytes`, use kebab-case (C71). |
| SEC-08 | Static data first; four policy layers | Changed by review | Show the static fallback first. The renderer decides each data source by four policy layers (C44): locked admin rules, reader choice, organisation defaults, then the document request. Organisation policy may pre-approve with no prompt. v1 ships the `tavola-policy` schema (C71) with `locked`, one policy gate and a decision report. Enforcement through a managed viewer build follows in v1.1 (U11, C39). In v1, data policy applies in embedded mode only, because the public standalone viewer never fetches. The standalone viewer applies the extension rules of a policy file that the reader imports (C68). The policy file keeps the `rules` shape (C55). The gate reports `policy.unknown-key` for an unknown policy key at any level (U31). The consent prompt does not show the signature state (C59). |
| SEC-09 | Pinned Wasm extensions within call limits | Changed by review | Run extensions as Wasm 2.0 core modules with zero imports, within the extension call limits of [pins](pins.md#10-resource-limits). Pin the published module, and check the pin before any transform. Canonical fuel moves to 1.x (C33, REV-06). |
| SEC-10 | Extension Wasm in an opaque-origin frame | Changed by review | Run the Wasm in a Worker inside an opaque-origin frame in browsers, and in the native `tavola` binary elsewhere (REV-05). The four CSPs that C41 lists add `'wasm-unsafe-eval'` (C41). |
| SEC-11 | Only pinned extensions run | Accepted | Run only pinned extensions; trust decides whether code runs, never what it can do. |
| SEC-12 | Mermaid in an opaque-origin frame | Changed by review | Run pinned Mermaid in an opaque-origin frame. The frame converts its SVG to a checked scene, or to PNG. The two-level pin policy and the ELK layout apply (C03, C06, C62, REV-01, U48). |
| SEC-13 | Vega in a sandboxed Worker | Accepted | Compile charts to a locked Vega-Lite profile, run Vega headless in a sandboxed Worker, and accept a scene. |
| SEC-14 | One optional signature line | Changed by review | Put one optional signature comment on line 2, with a strict grammar. It holds the labels, then base64url only, at most 64 KiB. In v1, one scheme ships: Ed25519 over DSSE PAE. It also reserves the `C2PA MANIFEST` label in the C2PA A.9 shape. SSH, JWS and C2PA verification move to 1.x (C10, REV-03, REV-11, U6). |
| SEC-15 | Five signature states in the toolbar | Changed by review | Show five signature states in the viewer's own toolbar. A signature never changes safety. Embedded mode shows no signer names (REV-08). |
| SEC-16 | Hidden text visible and labelled | Changed by review | Mark each hidden carrier; show invisible characters on request. Label hidden text for agents, with the hidden-content table of [security](security.md). Agents get the agent view, never raw bytes (REV-03, REV-15). |
| SEC-17 | Fixed resource limits, with a fallback | Changed by review | Apply fixed limits, with a fallback for each block; vocabularies can be stricter (C23). A body byte limit replaces the 2 s parse limit, which stays as a backstop; assets total at most 22 MiB (REV-05, REV-16). A block over a limit shows its source as code or its placeholder, as the limit sets (C58). |
| SEC-18 | Static PDF export: no scripts, no network | Changed by review | Make the PDF export static: no scripts, no network, no formulas. The PowerPoint row is void (C21). "Copy as CSV" escapes formula starters in text cells only (C69). |
| SEC-19 | The safety claim and its limits | Changed by review | Publish three promises and a "does not cover" list. Give the claim to a browser only after the leak test. Promise 3 covers the viewer's own controls. Promise 2 adds that locked organisation rules come first. The list adds pre-rendered pages and the host page in embedded mode (REV-07, REV-08, REV-17, U11). |

<a id="05-agent-authoring-validation-and-retrieval-agt"></a>

## 05 Agents: files, validation and retrieval (AGT)

| ID | Title | Status | Final statement |
|---|---|---|---|
| AGT-01 | One validator, eight ordered stages, every tool | Changed by review | Run one validator, in `@tavola/core`, with eight ordered stages behind every tool. Its time budgets give file sizes in KiB and MiB ([pins §9](pins.md#9-time-budgets), C64). Stage 3, Schema, checks theme contrast (C67). |
| AGT-02 | One diagnostic object with byte offsets | Accepted | Use one diagnostic object with byte offsets, mapped to LSP 3.17 and SARIF 2.1.0. |
| AGT-03 | Stable `category.name` rule ids in one registry | Accepted | Name rules `category.name`, never reuse a name, and let "error" mean non-conformance; WS1 and WS3 codes join this registry. |
| AGT-04 | Three fix levels; only safe fixes are automatic | Accepted | Offer fixes at three fix levels; apply only meaning-preserving fixes automatically. |
| AGT-05 | One message template and an agent format | Accepted | Write every message to one template; give agents a format with at most 20 diagnostics. |
| AGT-06 | Six-step fence repair, then a re-parse check | Changed by integration | Repair fence errors in six deterministic steps, then gate the result with the SYN-R5 re-parse check (C18). |
| AGT-07 | Deterministic reference, type and data checks | Accepted | Check references, types and data shape in v1; keep heuristic prose checks out of conformance. |
| AGT-08 | Agent Skill with a capped repair loop | Changed by review | Ship an Agent Skill with main files of 4,500 tokens or fewer and a capped repair loop. Put a `mermaid` example first, use block-style YAML, and include the agent guidance of [security](security.md). Its script needs Node.js 24 or later (C37, REV-14, REV-15). |
| AGT-09 | Chunk the agent view, with a context line | Changed by review | Chunk the agent view at headings and around rich blocks, with a context line from metadata. Use the WS1 field names (C14, REV-15, C53). |
| AGT-10 | Address by `#id`, quotes by text directive | Changed by review | Address sections and blocks with `#id`, and quotes with the WICG text directive. Use no paragraph ids. "HTML export" means the pre-render (C17, C22). Citations carry both the explicit id and the slug (REV-09). |
| AGT-11 | Web Annotation citations with a target hash | Accepted | Store citations as W3C Web Annotation selectors with a target hash; re-anchor with five outcomes. |
| AGT-12 | Rich block ids; heading ids at first link | Changed by integration | Require rich block ids. Write heading ids when a tool first links to a section. Use no paragraph ids in v1 (C17). |
| AGT-13 | Search profile, reference indexer and MCP server | Changed by review | Ship a search profile, an MCP server and a thin TypeScript reference indexer, `@tavola/index`. It uses SQLite FTS5 from `node:sqlite`, with vector scores in JavaScript (C31, C34, C36, U7). Bundle a default embedding model, chosen in M1 (REV-10). |

## 06 Packaging, governance and implementation (PKG)

| ID | Title | Status | Final statement |
|---|---|---|---|
| PKG-01 | Assets in one final HTML comment | Changed by review | Put assets in one final HTML comment with a header line for each asset. It is the last region, and the signature is on line 2 (C10). A final CR and trailing blanks do not change the marker match. Any other line is an error. An unused asset is an error (REV-03, REV-16). |
| PKG-02 | Zipdown asset model, not its container | Accepted | Define a Zipdown-compatible profile, not the Zipdown container. |
| PKG-03 | One file; folder form waits for O10 | Changed by review | Support the single file only in v1 (C52). The folder form waits for open item O10; until then, `assets/P` resolves only to the embedded asset (REV-13). v1 has no ZIP form. |
| PKG-04 | The suffix `.tavola.md` | Accepted | Use the suffix `.tavola.md` (C09). |
| PKG-05 | Media type variant and system types | Changed by review | Use the media type `text/markdown; charset=UTF-8; variant=tavola` with the fragment grammar of [search-and-citations](search-and-citations.md). Declare OS types. Start the IANA registration, but do not gate v1 on it (REV-11, REV-16). |
| PKG-06 | A version line read from the raw line | Changed by review | Mark a file with `tavola: MAJOR.MINOR`, read by a fixed line grammar. Parsers accept a quoted or a bare value, and the canonical writer quotes it (C28). PKG-06 wrote the value bare. In Tavola mode, the front matter MUST hold a `tavola:` line, and SHOULD hold at most one (C60). |
| PKG-07 | `MAJOR.MINOR` versions with no `minVersion` | Accepted | Use `MAJOR.MINOR` versions with no `minVersion`. Only a major version removes a feature. Viewers MUST show the previous major version for five years. |
| PKG-08 | Ignore, keep and warn on unknown content | Changed by integration | Ignore unknown content on read, keep it on save, and warn by declared version. CMP-01 governs unknown block fields: an unknown top-level field gives the placeholder. Fallback level 3 applies only to `hints` keys and front matter keys (C32). |
| PKG-09 | Three fallback levels and a banner | Changed by integration | Use three fallback levels and a banner for absent required extensions. Level 3, ignore and keep, applies only to `hints` keys and front matter keys. CMP-01 gives other unknown block fields the placeholder (C32). |
| PKG-10 | Extension names `prefix.name` | Changed by review | Name extensions `prefix.name` with a registered prefix. The prefix `x` is for private extensions only (C47). |
| PKG-11 | Exact pins with a SHA-256 | Accepted | Pin each extension with an exact version and the SHA-256 of its file, with a `requires` list (C29). |
| PKG-12 | One WebAssembly core module for each extension | Changed by review | Ship one WebAssembly 2.0 core module for each extension; in v1, install a local `.wasm` file by its pin. OCI distribution moves to 1.x (C33, REV-06, REV-11). |
| PKG-13 | Organisation policy for extensions | Changed by review | Apply the extension rules of the organisation policy file ([data policy §6.5](data-policy.md#65-extension-rules), C56). Trust levels wait for open item O23 (C51). Sigstore signatures and SLSA provenance move to 1.x (REV-11). |
| PKG-14 | Executable examples extracted into a JSON suite | Accepted | Write executable specification examples, and extract them into a JSON suite. |
| PKG-15 | Seven conformance classes and a language policy | Changed by review | Define seven conformance classes. Exporter covers PDF only, Browser Viewer has the three BRW-08 profiles, and Indexer tests the agent view (C21, REV-15). The example file is a must-pass case (REV-04). |
| PKG-16 | Open licences and a trademark policy | Accepted | Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy. |
| PKG-17 | Staged RFCs; a foundation after v1 | Changed by review | Decide by staged RFCs, with at most two format minor versions each year. Move to a JDF project after v1; the move does not gate v1 (REV-11). |
| PKG-18 | One TypeScript core; wrappers call one binary | Changed by review | Build one TypeScript core. Go and Python wrap one native `tavola` binary (a Node single executable application) over JSON on standard I/O. Javy stays research. No `export-pptx`; the indexer stays TypeScript, `@tavola/index` (C08, C21, C31, C34, REV-05). |
| PKG-19 | Native renderer in one package | Changed by integration | Deliver the native renderer through one package. It has the BRW-07 entry points, the BRW-04 budgets and an open shadow root (C07, C19, C20). The pre-render is a cache, not an HTML export (C22). |
| PKG-20 | One monorepo with a suite mirror | Changed by review | Use one monorepo at `github.com/Obsidian-Owl/tavola`, with a read-only suite mirror at `Obsidian-Owl/tavola-conformance`. Its GitHub addresses, and its GitHub Pages site for schemas (C38), serve schema `$id` values, rule pages and package paths until M0 ends. The project domain is an M0 exit criterion. The project reserves the npm and PyPI names in M0 (U10). ENG-09 gives the folder layout (C35). |
| PKG-21 | Release v1 after milestones M0 to M5 | Changed by review | Release v1 after milestones M0 to M5, with the content and exit criteria in [roadmap](roadmap.md). The milestones hold no PowerPoint work (C21, REV-11, REV-16). The plan assumes five to six engineers. |

## 07 PowerPoint decision record (PPT)

| ID | Title | Status | Final statement |
|---|---|---|---|
| PPT-01 | No PowerPoint export in v1 | Accepted | Remove PowerPoint export from v1, from the requirements and from the baseline. |
| PPT-02 | The browser renderer is the main surface | Accepted | Make the browser renderer the surface to read, present and share a Tavola file. |
| PPT-03 | Tagged PDF is the only export | Accepted | Make tagged PDF, printed from the browser renderer, the only v1 export. |
| PPT-04 | Replace each PowerPoint-derived decision | Accepted | Replace each PowerPoint-derived decision as the audit table says; the integration applied each change (C21, C26, C27). |
| PPT-05 | No feature only for an export target | Accepted | Add the principle: no format feature exists only to serve an export target. |
| PPT-06 | No PowerPoint converter in v1 | Accepted | Build no PowerPoint converter in v1; do not forbid third-party converters outside the specification. |

## 08 Browser rendering architecture (BRW)

| ID | Title | Status | Final statement |
|---|---|---|---|
| BRW-01 | Native rendering; pre-render only as a cache | Accepted | Use native rendering; pre-render with the same renderer only as a cache (C01). |
| BRW-02 | Shadow root and sandboxed `srcdoc` frames | Changed by review | Put the document in the host page DOM in an open shadow root. Run each drawing engine in a sandboxed `srcdoc` frame with its own CSP. Each frame also needs a `frame-src` rule in the host page (REV-02). |
| BRW-03 | TypeScript core behind a parser interface | Accepted | Keep a TypeScript core in the browser, behind a parser interface (C08). |
| BRW-04 | Lazy bundle chunks from one release | Changed by review | Ship drawing engines as lazy bundle chunks of the same release, from the renderer's own base URL; Mermaid with the ELK layout (U48). The bundle chunk budgets are in KiB ([pins §8](pins.md#8-bundle-chunk-budgets), C64). |
| BRW-05 | All interaction in renderer code | Accepted | Put all interaction in renderer code, and give a useful static base. |
| BRW-06 | Fullscreen deck and presenter window | Accepted | Present with the Fullscreen API, and control a presenter window from the main window. |
| BRW-07 | Five ways in, each one step | Accepted | Offer five ways in, each one step. |
| BRW-08 | Three Browser Viewer profiles, three browser engines | Changed by review | Define three Browser Viewer profiles, and test each in three browser engines. In v1, the only pre-render profile is `static` (REV-11). The first render budget gives its file sizes in KiB ([pins §9](pins.md#9-time-budgets), C64). |

## 09 Engineering platform (ENG)

| ID | Title | Status | Final statement |
|---|---|---|---|
| ENG-01 | Runtimes and their supported ranges | Accepted | Build on Node.js 26 LTS, TypeScript 7.0, Go 1.27 and Python 3.15. Support Node.js `^24.11.0 \|\| >=26.0.0`, Go 1.26 or later and Python 3.11 or later. Target ES2022 (C37). |
| ENG-02 | Core limited to micromark, in-house YAML, precompiled ajv | Accepted | Limit the `@tavola/core` runtime dependencies to micromark with GFM. Add an in-house Tavola YAML parser and ajv validators that compile at build time. |
| ENG-03 | Pinned Node libraries; no native addon | Accepted | Use vscode-languageserver 11, the MCP server package 2.5, and `node:sqlite` with FTS5 and vector scores in JavaScript. Use puppeteer-core 26 with a pinned headless Chrome. No native addon in the binary (C36). |
| ENG-04 | Single executable binary for six targets | Accepted | Build the binary with `node --build-sea` on Node 26 for six targets. Ship it inside Python wheels. Let Go install it by a hash that the Go module holds. |
| ENG-05 | Dependency checklist, exact pins, 7-day wait | Accepted | Admit a runtime dependency only through a written checklist. Pin all versions exactly. Wait 7 days for each new release, except for security fixes. |
| ENG-06 | pnpm, `tsc`, esbuild, oxlint and Biome | Accepted | Use pnpm 12 workspaces with catalogs, `tsc` 7, esbuild 0.28, oxlint 1.97 with type-aware rules, and the Biome 2.6 formatter. |
| ENG-07 | Wrappers with zero runtime dependencies | Accepted | Give the Go and Python wrappers zero runtime dependencies. Use golangci-lint and govulncheck for Go, and uv, hatchling, ruff, mypy and pytest for Python. |
| ENG-08 | One `mise.toml` for tools and tasks | Accepted | Pin all tools and define all tasks in one `mise.toml`; CI runs the same tasks through `mise-action`. |
| ENG-09 | One repository, one owner role per folder | Accepted | Use one repository with `packages/`, `go/` and `python/` at the top. Give each top-level folder one owner role, in a CODEOWNERS file. No `export-pptx` and no `core-wasm/` (C34, C35). |
| ENG-10 | Eight test layers with coverage targets | Accepted | Test in eight layers with Vitest 5, Playwright Test 1.66, `go test` and pytest. Require 95% line coverage for the core, and a core mutation score of 80% at M2 and 85% at M5. |
| ENG-11 | Property tests per pull request; nightly fuzz rotation | Accepted | Run fast-check and Hypothesis property tests in each pull request. Run 12 Jazzer.js fuzz targets in a private fuzz repository, three each night in rotation (analysis 09). |
| ENG-12 | Size, speed and accessibility gates | Accepted | In each pull request, check size budgets to the byte, and accessibility with axe-core. Check speed by an A/B test against the merge base. |
| ENG-13 | Conformance suite through five adapters | Accepted | Run the conformance suite through five adapters. Run the example file in each pull request. Run the corpus in the merge queue, each night and in each pull request that changes `packages/core` (analysis 09). |
| ENG-14 | Seven workflows, three required checks, merge queue | Changed by review | Use seven workflows, one aggregate check `ci-ok`, a merge queue, and rulesets for `main` and the release tags. The rulesets require three checks: `ci-ok`, the CodeQL jobs and `dependency-review` (C45). ENG-21 sets the approval rules (C70). |
| ENG-15 | Harden workflows with checks that fail | Accepted | Harden each workflow: SHA pins that GitHub requires, `permissions: {}` by default, no `pull_request_target`, harden-runner, and zizmor and actionlint as gates. |
| ENG-16 | One SemVer version; 7-day advisory rule | Accepted | Give all published artefacts one SemVer version, separate from the `MAJOR.MINOR` format version. Use Changesets, a 6-week minor train and a 7-day advisory rule. |
| ENG-17 | Trusted publishing; signed, immutable releases | Accepted | Publish to npm and PyPI by trusted publishing and to Go by tag. Ship the binary and the release folder as immutable GitHub release assets with signatures and SRI hashes. |
| ENG-18 | SBOMs, provenance, SLSA, reproducible builds | Accepted | Attach SBOMs and SLSA provenance to each artefact. Reach SLSA Build Level 3 by M5. Prove reproducible builds each night. Run CodeQL, Scorecard and secret scanning. |
| ENG-19 | Stable addresses for published artefacts | Accepted | Publish the conformance suite as a versioned archive and a read-only mirror. Publish the schemas on GitHub Pages, with one `$id` form set at the M0 exit. Publish the Agent Skill as an attested zip (C38). |
| ENG-20 | One platform gate for each milestone | Accepted | Apply one platform quality gate at the end of each milestone, M0 to v1.1 ([roadmap §2.2](roadmap.md#22-platform-gates)). |
| ENG-21 | Risk classes set who approves a merge | Accepted | Paths set three risk classes. A code owner approves each high or medium change. A low-risk change merges with no person after every gate passes and the review closes by Route A ([factory §10](../factory/README.md#10-risk-classes-and-merge), C70, U16). |
| ENG-22 | Spec Kit with a local preset and extension | Accepted | Run feature work through Spec Kit in `features/`, with three lanes. Change its behaviour only through the local `tavola-preset` and `tavola-factory` extension (U17, U19). |
| ENG-23 | Each scenario proven by a browser or conformance test | Accepted | Map each scenario id to a layer 3, 5 or 6 test. CI checks the trace matrix, the red-first commit and that only the test author changed a scenario test (U22). |
| ENG-24 | CALM model of the architecture in CI | Accepted | Keep a FINOS CALM model in `calm/`. Each node names its folders. CI runs `calm validate --strict` and the CALM conformance check in `ci-ok`. |
| ENG-25 | Agent team and review panel | Accepted | Give each agent one job and the tools of that job. Run reviews to the review standard, tailored for factory pull requests ([factory §9](../factory/README.md#9-reviews), U15, U21). |
| ENG-26 | Simplicity guardrails | Accepted | Require lanes, an appetite, non-goals and a complexity ledger. Ratchet dead code, duplication and complexity against `main`. Add the `review-simplicity` agent. |
| ENG-27 | Factory graph on open formats | Accepted | Build one graph from SCIP, CALM, SARIF, git history and scenario coverage with project scripts. Run it through `mise` factory tasks. Give agents Serena (U18). |
| ENG-28 | Tavola security queries and threat model | Accepted | Add Tavola CodeQL queries, STRIDE threats in CALM and a `review-security` agent that reads SARIF. Add no Semgrep and no gitleaks. |
| ENG-29 | Scheduled audits that open issues | Accepted | Run weekly drift, simplicity and security audits and monthly docs and factory health audits. Audits only open issues. |
| ENG-30 | Name rules and lexicon checks | Accepted | Name each concept with its glossary term, and each function with a verb of one meaning. Check case, lexicon, paths, format keys and commits in CI, with a ratchet ([names](../factory/names.md#7-checks), U27 to U30, C71). |
| ENG-31 | Edit guard in every agent harness | Accepted | Claude Code, OpenCode and Codex each call the same `edit-guard` and `names --hook` commands from their own hook file. Antigravity calls only `edit-guard`. One reader finds the edited paths of each hook input. Codex runs project hooks only under the conditions of [factory §8](../factory/README.md#8-agents). Its hook also matches `Bash`, because some models send a patch through the shell tool ([003 research §2](../../features/003-harness-guards/research.md#2-facts-from-the-harness-docs)). The Antigravity hook denies an edit when the guard cannot run (U42). CI stays the authority ([guardrails §1](../factory/guardrails.md#1-where-guardrails-sit), U39). |

## Owner decisions (U)

These decisions override every analysis. "Question" names the question that each one answers. RQ1 to RQ6 are the archived review's questions, and Q1 to Q5 are the former questions to the owner. The owner is the person who sets the requirements. The Owner decision column quotes the owner's words. In U11, "source" means a data source.

| ID | Title | Owner decision | Question | Applied in |
|---|---|---|---|---|
| U1 | Browser is the primary surface | The format renders in browsers easily and securely. The browser is the primary surface. HTML is never an export. | Requirements, principle 5 | [browser](browser.md); K1, K10; BRW-01; C01, C22 |
| U2 | No PowerPoint or Word export | PowerPoint and Word export are out of scope. No format decision comes from an office suite. | Requirements, v1 scope | [views-and-deck](views-and-deck.md), [themes-and-pdf](themes-and-pdf.md); PPT-01; C21, C26, C27 |
| U3 | Native rendering unless a fault appears | Converter or native rendering: adopt BRW-01 unless it has a fault. | The open decision of the analysis brief ([archive](../archive/analysis/00-brief.md)) | [browser](browser.md); K1; BRW-01; C01 |
| U4 | Themes not limited to Office slots | Themes are not limited to the Office colour slots. | The analysis brief ([archive](../archive/analysis/00-brief.md)) | [themes-and-pdf](themes-and-pdf.md); VIE-10; C26 |
| U5 | PDF is the only launch export | Exports at launch: PDF only. | Requirements, open question 2 | [themes-and-pdf](themes-and-pdf.md); VIE-15 |
| U6 | Optional signatures, separate from safety | Signatures are optional in v1 and separate from safety. An unsigned file is equally safe to open. | Q1, RQ1; requirements, open question 1 | [security](security.md); K14; SEC-14, SEC-15 |
| U7 | Search profile and a reference indexer | Search ships both a search profile and a thin reference indexer with an MCP server. | Q2, RQ2; requirements, open question 3 | [search-and-citations](search-and-citations.md); AGT-09, AGT-13 |
| U8 | GitHub alerts are v1 callouts | The five GitHub alerts are v1 callouts. | Q4 | [format](format.md), [views-and-deck](views-and-deck.md); SYN-01; C12 |
| U9 | Chromium print is enough for PDF | The doc PDF needs no section titles in page headers and no page-numbered contents. Chromium print is enough. | Q5 | [themes-and-pdf](themes-and-pdf.md); VIE-15; C30 |
| U10 | GitHub addresses until the editor sets the domain | Use `github.com/Obsidian-Owl/tavola` addresses for schema `$id` values, rule pages and package paths until M0 ends. Decide the domain before M1 publishes schemas. Reserve the npm and PyPI names in M0. | Q3 | GitHub addresses: the github.com repository and its GitHub Pages site (PKG-20). [implementation](implementation.md), [engineering](engineering.md); ENG-19; C38; O15 |
| U11 | Policy design in v1, enforcement in v1.1 | Organisation policy may pre-approve a source, with no prompt. Admins can also enforce allow, deny or prompt rules that readers cannot override. Enforcement can ship after v1, but v1 must make it possible. | RQ4 | [data-policy](data-policy.md); SEC-08; EXP-21. See C39, U13. |
| U12 | Layout override in v1, no grid block | The author layout override `> [!layout NAME]` is in v1. It chooses one of the eight slide layouts and adds no grid block. | RQ5 | [views-and-deck](views-and-deck.md); VIE-05; EXP-09 |
| U13 | Public standalone viewer fetches no data in v1 | Accept C39 for v1. The public standalone viewer does not fetch live data in v1. Embedded mode fetches approved data sources in v1. The managed viewer build fetches admin-approved origins in v1.1. Live data in the public standalone viewer is O14 (1.x). | C39; owner answer of 12 December 2026 | [data-policy](data-policy.md), [browser](browser.md); SEC-07, SEC-08; C39; O14 |
| U14 | Go and Python wrappers ship in v1 | Ship the Go and Python wrappers over the native `tavola` binary in v1, built in M1. | RQ3, O19; owner answer of 12 December 2026 | [implementation](implementation.md); PKG-18; C08; REV-05 |
| U15 | Subscription token for Claude in CI | Use the owner's Claude subscription token in CI for now. Move to an API key when use grows or more people join. | Factory proposal, decision 2; owner answer of 12 December 2026 | [factory §8](../factory/README.md#8-agents); ENG-25 |
| U16 | Automatic merge for low-risk changes | Low-risk pull requests that pass every gate merge with no person. Medium and high risk need the owner's approval. | Factory proposal, decision 3; owner answer of 12 December 2026 | [factory §10](../factory/README.md#10-risk-classes-and-merge); ENG-21; C70 |
| U17 | Own Spec Kit preset and extension | Write a local preset and extension. Do not install community extensions. | Factory proposal, decision 4; owner answer of 12 December 2026 | [factory §4](../factory/README.md#4-spec-kit); ENG-22 |
| U18 | Own code graph and Serena | Build the code graph on SCIP, CALM and SARIF. Use Serena for agents, and try CodeGraphContext once. | Factory code graph question; owner answer of 12 December 2026 | [code intelligence §1](../factory/code-intelligence.md#1-tool-choice); ENG-27 |
| U19 | Feature work in `features/` | Spec Kit puts feature work in `features/`, so `spec/` means only the format specification. | Folder name question; owner answer of 12 December 2026 | [factory §4](../factory/README.md#4-spec-kit); ENG-22 |
| U20 | Glossary budget of 6,500 words | Raise the glossary word budget from 5,500 to 6,500 for the factory terms. | Glossary budget question; owner answer of 12 December 2026 | [STANDARD §7](../STANDARD.md#7-budgets) |
| U21 | Review standard tailored for the factory | Tailor the review roles to the factory. The first architecture did not design a software factory. | Approver question; owner answer of 12 December 2026 | [factory §9](../factory/README.md#9-reviews); ENG-25 |
| U22 | End-to-end and integration tests prove features | End-to-end (Playwright) and integration tests are critical. Unit tests guard regressions but prove little on their own. | Factory brief, 11 December 2026 | [factory §5](../factory/README.md#5-proof-by-tests); ENG-23 |
| U23 | Pins budget of 5,500 words | Raise the pins word budget from 5,000 to 5,500 for the factory tool versions. | Pins budget question; owner answer of 12 December 2026 | [STANDARD §7](../STANDARD.md#7-budgets) |
| U24 | Admin bypass on pull requests while solo | While one maintainer works alone, repository admins may bypass the main ruleset, on pull requests only. Remove the bypass when a second maintainer joins. | Ruleset question; owner answer of 12 December 2026 | [engineering §7](engineering.md#7-ci-on-github-actions); ENG-21 |
| U25 | No required approval while solo | While one maintainer works alone, the main ruleset needs no code owner review. The required checks, the merge queue and the review panel gate each merge. The maintainer approves a pull request when they add it to the merge queue. Turn code owner review back on when a second maintainer joins. | Merge approval question; owner answer of 13 December 2026 | [engineering §7](engineering.md#7-ci-on-github-actions), [factory §10](../factory/README.md#10-risk-classes-and-merge); ENG-21; U16, U24 |
| U26 | Latest Opus for Audit reviews, latest Sonnet for the rest | The review panel uses the latest Claude Opus for an Audit, and the latest Claude Sonnet for Standard and Light. It names each model by its family alias, not by a fixed version. | Panel model question; owner answer of 14 December 2026 | [factory §9](../factory/README.md#9-reviews); ENG-25 |
| U27 | Kebab-case format keys | Every key that an author writes uses kebab-case: "Matches theme tokens and CSS custom properties, and reads well in YAML." | Key case question; owner answer of 14 December 2026 | [names §5.2](../factory/names.md#52-format-keys-and-values); ENG-30; C71 |
| U28 | Document is the code word for a Tavola file | "document": "Reads naturally in the API (validateDocument). Ban 'doc' in identifiers; keep 'file' only for bytes on disk." | File term question; owner answer of 14 December 2026 | [names §4](../factory/names.md#4-words-to-avoid); ENG-30 |
| U29 | Verbs split by result | "validate* returns Diagnostic[]; assert* throws; check* runs a factory gate and returns a gate result; verify is reserved for the factory verify step and signatures." | Verb question; owner answer of 14 December 2026 | [names §3](../factory/names.md#3-the-verb-lexicon); ENG-30 |
| U30 | Path names checked by a project script | "A glob table in factory.config.json, checked by tools/factory. No new dependency or ledger row." | Path linter question; owner answer of 14 December 2026 | [names §7](../factory/names.md#7-checks); ENG-30 |
| U31 | Warn on unknown policy keys | A viewer warns on an unknown policy key: "Add a diagnostic for an unknown top-level policy key." A second answer widened it: "One diagnostic (e.g. policy.unknown-key, warning) on load in every mode, for unknown keys at any depth, by JSON path. Shown in Document info and sent to the host via onDiagnostics." | Policy key questions from the security reviews of PR 10 and PR 11; owner answers of 14 December 2026 | [data policy §6.1](data-policy.md#61-rules-and-actions); SEC-08 |
| U32 | Word check in the factory script | The word and synonym check of code names runs in `factory:names`, not cspell: "factory:names already reads every name; no new dependency to admit." | Word check question from the simplicity review of PR 10; owner answer of 14 December 2026 | [names §7](../factory/names.md#7-checks); ENG-30 |
| U33 | Synonym table in the glossary | The synonym list of the word check is a glossary table, "Synonyms not used in code". Each row gives a synonym and its term. | Synonym list question from the SL-50 spec; owner answer of 14 December 2026 | [SL-50 spec §6](../../features/001-name-checks/spec.md#6-answers); ENG-30 |
| U34 | Layer 3 proof for factory tools | A layer 3 integration test proves each scenario of a factory tool. It runs the real command on a fixture folder. U38 amends it. | Test layer question from the SL-50 spec; owner answer of 14 December 2026 | [SL-50 spec §6](../../features/001-name-checks/spec.md#6-answers); [factory §5](../factory/README.md#5-proof-by-tests) |
| U35 | Commit scope for feature folders | A commit that changes only feature folders uses the scope `features`. | Commit scope question from the SL-50 plan; owner answer of 14 December 2026 | [names §5.3](../factory/names.md#53-commands-files-and-records); ENG-30 |
| U36 | Appetite as a guide | The appetite is a target for parsimony, not a gate. Over it, the agent records a warning and a reason. Over twice it, the project lead decides. It counts code, config and tests only. The plan checks it again against the spec, and a brief with more than three parts proposes a split. U52 amends it. | Appetite question from the SL-50 plan: "a guideline and warning to try to get AI to think about parsimony. Not a hard gate"; owner answers of 14 December 2026, the second after the SL-50 size review | [factory §2](../factory/README.md#2-lanes); [guardrails §2.1](../factory/guardrails.md#21-size-the-work-scope-step); ENG-26 |
| U37 | Parser for the TypeScript name check | `factory:names` reads TypeScript with `oxc-parser`. TypeScript 7 has no compiler API in JavaScript. | Parser question from the SL-50 code step; owner answer of 14 December 2026 | [names §7](../factory/names.md#7-checks); ENG-30 |
| U38 | Layer 3 proof of a repository fact | A factory test of a fact about this repository MAY run the real command on the real repository. Name faults and task names are such facts. It amends U34. | U34 exemption question from the SL-51 review; owner answer of 15 December 2026 | [SL-51 plan §2](../../features/002-name-fixes/plan.md#2-architecture); [factory §5](../factory/README.md#5-proof-by-tests) |
| U39 | Supported agent harnesses | The factory supports Claude Code, OpenCode and Codex with the edit guard and the name hook (ENG-31). Codex has no secret read block yet ([guardrails §3](../factory/guardrails.md#3-guardrail-matrix)). Cursor, Copilot and Gemini work through the files that they already read, and get no files of their own yet. | Harness scope question from the 003 plan; owner answer of 16 December 2026 | [003 plan §2](../../features/003-harness-guards/plan.md#2-architecture); [factory §8](../factory/README.md#8-agents) |
| U40 | Setup commit before the red commit | A slice MAY add a setup commit before its red commit. It holds no product source. Examples of what it holds: runner pins, the lockfile, runner, build and lint config, ignore files, `mise` tasks, CI jobs, the factory risk config, CODEOWNERS and package manifests. So [Article 2](../../.specify/memory/constitution.md#article-2-red-before-green) counts it as not code. | Commit order question from the SL-01 analysis; owner answer of 26 December 2026 | [SL-01 research](../../features/004-end-to-end-skeleton/research.md#1-decisions); [factory §5](../factory/README.md#5-proof-by-tests) |
| U41 | A feature's spec and test map are high risk | The `spec.md` and `test-map.json` of each feature folder are high risk. The test map says which test proves each scenario, and a spec change lets scenario tests change outside a red commit. Experiment and decision slices then use the Audit charter too. | Risk gap found while building SL-01; owner approval of the SL-52 brief, 26 December 2026 | [factory §10](../factory/README.md#10-risk-classes-and-merge); [SL-52 brief](../../features/005-spec-risk-class/brief.md#3-cost-to-feature-work) |
| U42 | Antigravity as a fourth agent harness | The factory supports Antigravity, locally and in remote agents. Its workspace hook runs the edit guard (ENG-31). Remote agents may not run it, so CI stays the authority. The hook denies an edit when the guard cannot run. It has no secret read block, no name hook and no subagents yet. It amends U39. | Setup question in PR 9, answer of 14 December 2026. Fail mode question from the SL-53 brief, answer of 26 December 2026. | [SL-53 research](../../features/006-antigravity-harness/research.md#1-decisions); [factory §8](../factory/README.md#8-agents); U39 |
| U43 | Conformance harness before the first parser | The Node adapter claims no class until `@tavola/core` can parse, and the `conformance` job joins `ci-ok` now. The harness checks each case in code, with no JSON Schema and no new dependency. The slice may change 911 lines, over twice its appetite of 450 (U36). | Two choices from the SL-02 brief, and its appetite after review round 2; answers of 26 December 2026 | [SL-02 spec](../../features/007-conformance-harness/spec.md#3-rules); [conformance §4](../spec/conformance.md#4-adapters-and-results) |
| U44 | Schema examples and types from the spec | Each schema of `docs/spec/schemas/` proves itself on the examples in `schemas/examples/`, one folder for each schema, and on the `examples` keyword of the schema. The build of `@tavola/schemas` makes the tree and diagnostic types from the spec files, so the package holds no copy of them. | Two questions from the SL-03 brief; owner answers of 26 December 2026 | [SL-03 research](../../features/008-schemas-and-tree-types/research.md#1-decisions); [engineering §3](engineering.md#3-languages-and-tools) |
| U45 | Third-party code runs in a Worker in each frame | The Diagram frame and the Scene frame each run their frame bundle in a Worker. The frame window runs only its boot script. A Chromium spike showed a DNS preconnect when frame code navigates the frame, even under `frame-src 'none'`. A Worker cannot navigate. It amends SEC-12: Mermaid runs in the Worker of the Diagram frame, and open item O39 asks how it lays out with no DOM. The frame CSP pins only the boot script. `tavola-release.json` lists the SRI hash of the frame bundle and of `view.js` ([engineering §8](engineering.md#8-releases)). `@tavola/view` builds each frame page. | Design question from the SL-16 plan, answer of 26 December 2026 | [SL-16 research](../../features/009-frame-sandbox/research.md#1-decisions); [browser §1](browser.md#1-frames-and-data-flow) |
| U48 | ELK layout, its budgets and the Worker cost of Mermaid | Mermaid uses its own ELK layout, because dagre has four times the layout defects on grouped flowcharts. It needs no `@mermaid-js/layout-elk` package. [Pins §8](pins.md#8-bundle-chunk-budgets) and [pins §9](pins.md#9-time-budgets) hold the budgets and the O17 limit of the scene converter. The converter meets that limit outside a Worker. The Diagram frame runs Mermaid in a Worker (U45), where linkedom misses it. So SL-24 waits on O41, for a DOM shim within the limit and a cap for the PNG fallback. If Tavola returns to dagre, dagre misses the O17 limit at the block limits. Then C62 applies, with PNG for all diagrams, unless a decision lowers the block limits. | O17; EXP-08 result; owner answers of 26 December 2026 | [EXP-08 report](../../features/012-mermaid-subset-fit/report.md#7-worker) |
| U49 | elkjs under EPL-2.0 | ENG-05 accepts EPL-2.0 for elkjs only, which Mermaid's ELK layout loads (U48). elkjs offers `EPL-2.0 OR GPL-3.0-or-later`, and Tavola takes EPL-2.0. It ships unmodified. `diagram.js` and `tavola-viewer.html` carry its notice, its licence name and a link to its source. SL-24 adds them. Any other EPL package still needs an owner decision. | O42; owner answer of 26 December 2026 | [engineering §4](engineering.md#4-dependencies); [EXP-08 report](../../features/012-mermaid-subset-fit/report.md#8-records) |
| U50 | Core parse cut and its interim rules | SL-09 parses the file regions, the version line and base syntax. SL-54 builds Tavola YAML in parallel, and SL-10 wires it into front matter `fields`. SL-55 owns the HTML mapper and the containers. An in-house builder makes the tree from micromark events, and a differential test holds it to `mdast-util-from-markdown`. The parser interface becomes `parse(bytes, options)`. Until O33 closes, invalid UTF-8 decodes with U+FFFD and keeps the original byte positions. O46 holds the slow cases of micromark. Each caller of untrusted files sets a time limit. ENG-02 admits the packages of micromark, and `@tavola/core` lists four micromark helpers. The slice may change about 3,000 lines. | Two splits and the brief of SL-09, the helper and appetite cards, and the O33 card; owner answers of 27 December 2026 | [SL-09 spec](../../features/013-core-parse/spec.md#3-rules); [SL-09 research](../../features/013-core-parse/research.md#1-decisions) |
| U51 | Tavola YAML keeps the scalar source | `parseTavolaYaml` in `packages/core/src/yaml/` returns a node tree and diagnostics. Each scalar keeps its scalar style and its source text, so a schema can type it later. Spans are UTF-8 byte offsets, moved by the YAML text start of the caller. | The SL-54 brief; answer of 27 December 2026: "Approve as drafted (Feature)" | [SL-54 research](../../features/014-tavola-yaml/research.md#1-decisions); [grammar §8](../spec/tavola-grammar.md#8-tavola-yaml) |
| U52 | Appetite of code and config, with a forecast | The appetite counts code and config only, not tests or test data. It is the forecast of code and config. The brief forecasts code, tests, test data and review fixes from the closest finished slice. Each slice adds its forecast without review fixes, and its size before review, to the size log. It amends U36, and the project lead approved a Small slice of docs and prompts with no scenario tests. | Estimates that came in low, and the SL-56 brief; owner answers of 27 December 2026 | [slice size](../factory/sizing.md#2-forecast-steps); [size log](size-log.md#1-rows); [SL-56 brief](../../features/015-estimation-rubric/brief.md#1-problem) |
| U56 | Default embedding model | `@tavola/index` bundles `granite-embedding-small-english-r2` from IBM as int8 ONNX. It is Apache-2.0, English only, with 384 dimensions and 8,192 tokens. IBM states that its training data leaves out MS MARCO, which has a non-commercial licence. The bundled files stay within 64 MiB. EXP-05 can replace it. | O7; The SL-20 cards; owner answers of 27 December 2026 | [pins §6](pins.md#6-libraries), [pins §10](pins.md#10-resource-limits); AGT-13; [SL-20 brief](../../features/019-m1-decisions/brief.md#1-problem) |
| U57 | Extension prefix registry in the repository | The registry is a file in this repository. A requester opens an issue and proves control of a domain, by a DNS TXT record, or of a GitHub organisation. The specification editor merges each entry. CI checks the prefix rules, and GitHub Pages publishes the file. | O11; The SL-20 cards; owner answers of 27 December 2026 | [packaging §6.1](packaging.md#61-names); PKG-10; [SL-20 brief](../../features/019-m1-decisions/brief.md#1-problem) |
| U58 | One release approval while solo | While one maintainer works alone, one release manager approves a patch tag and the jobs of `release-signing`. Two approvals return when a second maintainer joins. With this, the steps of engineering §8 meet the 7-day advisory rule. `SECURITY.md` states the report path, and private vulnerability reports are on. | O12; The SL-20 cards; owner answers of 27 December 2026 | [engineering §8](engineering.md#8-releases); [`SECURITY.md`](../../SECURITY.md); ENG-16, ENG-18; U24, U25 |
| U59 | Fuzz on the Free plan with 1-CPU runners | The organisation stays on the GitHub Free plan. The nightly fuzz rotation runs five targets for 12 minutes each, on the 1-CPU `ubuntu-slim` runner. Its jobs stop at 15 minutes. Jazzer.js uses one core, so this costs about $4 of the $12 monthly credit. | O21; The SL-20 cards; owner answers of 27 December 2026 | [pins §9](pins.md#9-time-budgets), [pins §10](pins.md#10-resource-limits); ENG-11; X-ENG-7 |
| U60 | Form of the fragment grammar URL | The `conformsTo` value of a fragment is `https://<domain>/spec/1.0/fragment`, at the project domain. A published citation keeps it, so it waits for O15. Until then, drafts use the GitHub Pages address. | O26; The SL-20 cards; owner answers of 27 December 2026 | [implementation §4.4](implementation.md#44-published-addresses); U10; O15 |
| U61 | Form of the Apple type identifier | The exported Apple type identifier is the project domain in reverse order, then `.tavola`. A shipped app keeps it, so it waits for O15. | O27; The SL-20 cards; owner answers of 27 December 2026 | [packaging §2](packaging.md#2-suffix-media-type-and-system-types); PKG-05; O15 |
| U62 | When to send the IANA template | The project lead sends the template of the variant `tavola` when the specification pages work at the project domain. IANA checks each reference when it gets the template. | IANA template; The SL-20 cards; owner answers of 27 December 2026 | [packaging §2](packaging.md#2-suffix-media-type-and-system-types); [IANA template](../../features/019-m1-decisions/iana-template.md#2-template); PKG-05 |

U14 confirms the REV-05 answer to RQ3: Go and Python wrappers over one native binary ship in v1, built in M1. No U row answers RQ6. REV-08 decides it: the safety claim holds in embedded mode only with a `frame-src` rule in the host page, else restricted mode. It stands as decided. U13 and U14 close open item O19.

## Withdrawn parts of decisions

| Withdrawn part | Status | Replacement |
|---|---|---|
| The `signature` front matter key (SYN-07) | Withdrawn | The line-2 signature comment (SEC-14, C10) |
| The `table` block with a CSV payload (SYN example) | Superseded | The `dataset` block (CMP-06, C15) |
| Mermaid display frames (CMP-19) | Superseded | A checked scene from the diagram frame (SEC-12, C03, REV-01) |
| Mermaid output as `<img>` from a `blob:` URL (C03) | Superseded | A checked scene, or PNG (REV-01) |
| SVG as an asset type (SEC-06, PKG-01) | Withdrawn for v1 | Raster images only (REV-01) |
| `<details>` with `<summary>` as a mapped tag (SEC-04) | Withdrawn for v1 | A minor version can add it after a corpus scan (SYN-08) |
| `^id` paragraph markers (AGT-10, AGT-12) | Withdrawn | Quotes with the text directive (SYN-06, C17) |
| The source key `refresh` (SEC-07) | Withdrawn | A data source loads on open after approval (C50) |
| Extension trust levels `bundled`, `verified`, `community` and `private` (PKG-13) | Waits for O23 | The extension rules of the organisation policy file (C51, C56) |
| The policy key `remote_images` (analysis 04) | Withdrawn | A remote image loads only from a declared `image` data source (C49, C55) |
| The policy key `trust_store` (analysis 04) | Waits for O24 | None in v1 (C55) |

## Deferred to 1.x

These parts stay in the archived analyses as design input. v1 does not build them (REV-11, U11).

| Deferred part | Decision | Reason |
|---|---|---|
| Canonical fuel across Wasm runtimes | SEC-09, C33 | The same fuel count and the same result bytes in every Wasm runtime are not a requirement (REV-06, C33). Scene text MUST be the same in every runtime (C48). Only the other output MAY differ. |
| The `enhanced` pre-render profile | C20, BRW-08 | `static` serves crawlers, readers with JavaScript off and the PDF (REV-07). |
| SSH and JWS signatures, C2PA verification | SEC-14 | U6 keeps one minimal scheme (REV-11). |
| OCI distribution, Sigstore and SLSA provenance for extensions, the Go extension store | PKG-12, PKG-13 | v1 installs a local module by its pin (REV-11). |
| Go and Python runtimes on Wasm (Javy) | PKG-18 | QuickJS is 15 times slower than V8; a research item (REV-05). |
| Enforcement of locked policy rules through a managed viewer build, with the `enforced` status | SEC-08, C39 | Ships in v1.1, the first 1.x release (U11). v1 ships the hooks. |
| Reader-approved live data in the public standalone viewer | SEC-07, SEC-08, C39 | The public standalone viewer has no `connect-src` in v1. Open item O14. |
| The folder form | PKG-03, C52 | v1 ships the single-file form. If O10 closes "yes", the folder form enters the format in 1.x. |
| The policy keys `proxy`, `private_network` and `links.confirm_all_external` (analysis 04) | SEC-08, C55 | They are new viewer behaviour with no v1 test. Open item O30 (v1.1). |

