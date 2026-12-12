# Tavola v1 decision register

This register lists every decision ID from the nine analyses, with its final status after integration and after the [independent review](../archive/review.md). Revision 2, 12 December 2026. The [architecture](README.md) gives the rules and the reasons. The conflict IDs (C01 to C38) point to the [conflict resolution log](conflict-log.md). The REV IDs point to the [review resolution log](README.md#10-review-resolution-log). U6 to U12 are user decisions in [README §2.3](README.md#23-user-decisions).

| Status | Meaning |
|---|---|
| Accepted | The decision stands as the analysis wrote it. |
| Changed by integration | The decision stands with the change in the "Final statement" column. |
| Changed by review | The decision stands with a change from the review or a user decision, and any earlier integration change. The statement names the REV ID. |
| Superseded | Another decision replaces it. The column names the replacement. |
| Rejected | The integration does not adopt it. |

## Summary

| Analysis | Decisions | Accepted | Changed by integration | Changed by review | Superseded | Rejected |
|---|---|---|---|---|---|---|
| 01 SYN | 12 | 8 | 1 | 2 | 1 | 0 |
| 02 CMP | 19 | 9 | 3 | 7 | 0 | 0 |
| 03 VIE | 15 | 8 | 3 | 4 | 0 | 0 |
| 04 SEC | 19 | 4 | 3 | 12 | 0 | 0 |
| 05 AGT | 13 | 7 | 2 | 4 | 0 | 0 |
| 06 PKG | 21 | 10 | 1 | 10 | 0 | 0 |
| 07 PPT | 6 | 6 | 0 | 0 | 0 | 0 |
| 08 BRW | 8 | 6 | 0 | 2 | 0 | 0 |
| 09 ENG | 20 | 20 | 0 | 0 | 0 | 0 |
| **Total** | **133** | **78** | **13** | **41** | **1** | **0** |

Some parts of decisions are withdrawn or deferred to 1.x. The end of this register lists them.

## 01 Syntax and document model (SYN)

| ID | Status | Final statement |
|---|---|---|
| SYN-01 | Accepted | Use CommonMark 0.31.2, four GFM extensions, GitHub footnotes and the five GitHub alerts, pinned by tests. |
| SYN-02 | Accepted | Put only the block name on the fence line; put the id and the parameters in the body. |
| SYN-03 | Accepted | Use undotted core names and `prefix.name` extension names, active only in Tavola mode. |
| SYN-04 | Accepted | Use two body kinds: a mapping, or a payload with an optional `---` YAML header. |
| SYN-05 | Accepted | Use Tavola YAML: YAML 1.2.2 with no anchors, aliases, tags or merge keys; the schema sets types. |
| SYN-06 | Accepted | Write heading ids as a final `<!-- id: x -->` comment; keep GitHub slugs as aliases; give paragraphs no ids in v1. |
| SYN-07 | Changed by review | Use `---` YAML front matter at byte 0 with 15 fields: add `deck` and `requires`, drop `signature`, take the `sources` and `extensions` shapes from SEC-07 and PKG-11 (C10, C14, C29). Require `tavola`, `title`, `description` and `date`; warn with `meta.self-describing` when `topics` or `audience` is absent; show `description` under the H1 and every other field in "Document info" (REV-10, REV-15). |
| SYN-08 | Changed by integration | Show raw HTML as text and map four inline tags. Show HTML comments, other than the three structural forms, as "Hidden comment" markers (C13). |
| SYN-09 | Accepted | Reserve `:::name[label]{attrs}` containers; v1 shows their content in place. |
| SYN-10 | Accepted | Define the Tavola tree as an mdast profile with UTF-8 byte positions and one JSON form. |
| SYN-11 | Changed by review | Follow canonical writer rules W01 to W21; W21 forbids flow mappings in block bodies (REV-14). |
| SYN-12 | Superseded | Replaced by the AGT-06 six-step repair procedure; the R5 re-parse check stays as its final gate (C18). |

## 02 Components (CMP)

| ID | Status | Final statement |
|---|---|---|
| CMP-01 | Changed by review | Define each component by a catalogue entry with a JSON Schema; change it only by additions. The `export` field keeps only `pdf` (C21). An unknown top-level block field is the error `schema.unknown-property`, except under `hints` (C32, REV-16). |
| CMP-02 | Accepted | Use a small Tavola `chart` block with Vega-Lite field names. |
| CMP-03 | Changed by review | Support `bar`, `line`, `area`, `scatter`, `pie` and `donut`; limit pie and donut to 2–6 slices. `line` and `area` accept `date`, `datetime`, `yearmonth`, `year`, `integer`, `number` or `string` on `x` (REV-04). The rationale no longer cites PowerPoint (C21). |
| CMP-04 | Changed by review | Compile charts in the host to a locked Vega-Lite 6 profile: inline values, aliased fields, no transforms, no expressions. A conformance test checks that no file string reaches a `signal` or `expr` property (REV-17). |
| CMP-05 | Accepted | Draw chart hover detail, keyboard focus and "Show data" in the host, from a row key on each mark. |
| CMP-06 | Accepted | Use a `dataset` block with a YAML body: a `fields` map and a `csv` literal (C15). |
| CMP-07 | Accepted | Use RFC 4180 CSV and nine Frictionless v2 types, each with one strict lexical form. |
| CMP-08 | Accepted | Show each dataset as a sortable table, with right-aligned numbers and host hover detail. |
| CMP-09 | Accepted | Keep GFM pipe tables for display only. |
| CMP-10 | Accepted | Let several charts use one dataset by id; aggregate in the host. |
| CMP-11 | Changed by review | Accept a Tavola Mermaid subset: `flowchart` and `sequenceDiagram`; the header holds only `id` (C16). Plain mode draws a block that passes the subset check; `--fix` adds an absent `id` header (REV-09). |
| CMP-12 | Changed by integration | Draw Mermaid with a locked configuration and a theme map; reference Mermaid 12.4.1, exact pins in each release, `layout: "dagre"`, `maxEdges: 300`, no Office slot names (C06, C21, C23). |
| CMP-13 | Accepted | Use the source and a generated outline as the diagram fallback and long text alternative. |
| CMP-14 | Changed by review | Define an extension as a WebAssembly 2.0 core module that exports the canonical ABI lowering of the `block-renderer` WIT world, with zero imports (C33, REV-06). |
| CMP-15 | Changed by integration | Use one inert scene format for charts and extensions; paint uses the VIE-10 colour roles (C26). |
| CMP-16 | Accepted | Show a placeholder with title, description, data and source for each block that cannot display. |
| CMP-17 | Changed by integration | Require short and long text alternatives and no colour-only meaning; at most 8 colour groups from `chart.category-1` to `chart.category-8` (C26). |
| CMP-18 | Changed by review | Make index text a fixed function of the block source; the core adds every scene `text` string of an extension to its index text (REV-17). |
| CMP-19 | Changed by review | Make the browser the primary display. The diagram frame converts Mermaid output to a checked scene (or PNG), Vega runs in a Worker inside the scene frame, and BRW-04 budgets apply (C03, C04, C07, REV-01). |

## 03 Views, theming and export (VIE)

| ID | Status | Final statement |
|---|---|---|
| VIE-01 | Accepted | Start a slide at each heading at the slide level, which is 2 by default. |
| VIE-02 | Accepted | Make a top-level thematic break start a continuation slide; the writer uses `***` (C11). |
| VIE-03 | Accepted | Put structure on slides, and send paragraphs to speaker notes. |
| VIE-04 | Changed by review | Mark view exceptions with `[!slide]`, `[!slide-only]`, `[!notes-only]` and `[!doc-only]`, in one registry with the GitHub alerts (C12). A section-scope marker stands after its heading with only blank lines between them (REV-14). |
| VIE-05 | Changed by review | Choose one of eight Tavola layouts from the slide cells by default. `[!layout NAME]` overrides with one of the same eight, adds no grid block, and falls back to the automatic layout when it cannot hold the cells; rules `deck.layout-unknown`, `deck.layout-duplicate`, `deck.layout-position` and `deck.layout-mismatch` (user decision U12). |
| VIE-06 | Changed by integration | Use a 1280×720 px canvas, count budgets, a 24 px minimum and deterministic splits. Deck tables scroll and sort; only deck PDF cuts rows (C27). |
| VIE-07 | Changed by integration | Specify both views as a view model and one page contract, for native rendering only; the converter column is void (C22). |
| VIE-08 | Accepted | Show the doc view as one responsive column with a contents list and print rules. |
| VIE-09 | Accepted | Present the deck in the browser with keyboard control, fullscreen and a presenter window. |
| VIE-10 | Changed by integration | Store a theme as one DTCG 2025.10 resolver file with view roles and 8 chart colours; any DTCG colour space, with a required `hex` fallback (PPT-A02). |
| VIE-11 | Accepted | Compile tokens through one fixed table to CSS, Vega-Lite and Mermaid. |
| VIE-12 | Accepted | Express dark mode as a `mode` modifier with `light-dark()` pairs. |
| VIE-13 | Changed by review | Name the theme in front matter and never fetch it; names are `name` or `prefix.name` (C24). Forced, then installed themes win; a file theme needs an `x-` name (REV-17). |
| VIE-14 | Accepted | Allow no author CSS; generate all styles from typed tokens; reject themes that fail contrast. |
| VIE-15 | Changed by review | Export only tagged PDF: headless Chromium prints the `static` pre-render with JavaScript off and every request aborted except `data:`, `blob:` and renderer files (C30, REV-07). No running headers or page-numbered contents (user decision U9). |

## 04 Security and trust (SEC)

| ID | Status | Final statement |
|---|---|---|
| SEC-01 | Accepted | Treat the file, the engines, the extensions and the data sources as hostile; trust only the viewer core. |
| SEC-02 | Changed by review | Use three browser modes with the same trust zones; engines run in `srcdoc` frames with their own CSP, a renderer origin is optional, and the element is `<tavola-view>` (C02, C19). The host policy MUST have a `frame-src` rule, else restricted mode (REV-02). In M1, trust equals host trust: no signer names, and consent accepts only trusted events (REV-08). |
| SEC-03 | Changed by integration | Build pages only from the typed tree, with Trusted Types and a strict CSP; prefix DOM ids with `tav-` only in M1 (C05). |
| SEC-04 | Changed by integration | Never output raw HTML; map four tags, not five; show comments as "Hidden comment" markers (C13). |
| SEC-05 | Accepted | Allow four link kinds, show the real destination, and navigate only on a click. |
| SEC-06 | Changed by review | Show embedded raster images only, after a size, hash and magic-byte check; SVG is not an asset type in v1; no `blob:` or `data:` URL for SVG, HTML or XML; remote images only with consent (REV-01). |
| SEC-07 | Changed by review | Declare external sources as exact HTTPS GET URLs; fetch them only in the core. Each declaration names its blocks in a `blocks` list (C25). The prompt shows the full URL; Private Network Access covers names that resolve to private addresses (REV-17). |
| SEC-08 | Changed by review | Show the static fallback first. Decide each source by four layers: locked admin rules, reader choice, organisation defaults, then the document request. Organisation policy may pre-approve with no prompt. v1 ships the `tavola_policy` schema with `locked`, one decision function and a policy report; enforcement from a managed source follows in v1.1 (user decision U11). |
| SEC-09 | Changed by review | Run extensions as Wasm 2.0 core modules with zero imports, a 2 s time limit, 64 MiB of memory and a new instance for each call. Pin the published module, and check the pin before any transform. Canonical fuel moves to 1.x (C33, REV-06). |
| SEC-10 | Changed by review | Run the Wasm in a Worker inside an opaque-origin frame in browsers, and in the native `tavola` binary elsewhere (REV-05). |
| SEC-11 | Accepted | Run only pinned extensions; trust decides whether code runs, never what it can do. |
| SEC-12 | Changed by review | Run pinned Mermaid in an opaque-origin frame; the frame converts its SVG to a checked scene, or to PNG; the two-level pin policy and dagre apply (C06, REV-01). |
| SEC-13 | Accepted | Compile charts to a locked Vega-Lite profile, run Vega headless in a sandboxed Worker, and accept a scene. |
| SEC-14 | Changed by review | Put one optional signature comment on line 2, with a strict grammar: the labels, then base64url only, at most 64 KiB. v1 ships one scheme, Ed25519 over DSSE PAE. The `C2PA MANIFEST` label is reserved in the C2PA A.9 shape; SSH, JWS and C2PA verification move to 1.x (C10, REV-03, REV-11, user decision U6). |
| SEC-15 | Changed by review | Show five verification states in the viewer's own toolbar; a signature never changes safety; M1 shows no signer names (REV-08). |
| SEC-16 | Changed by review | Make hidden text visible on request, and label it for agents, with the full SEC §6.8 table plus five new carriers. Agents get the agent view, never raw bytes (REV-03, REV-15). |
| SEC-17 | Changed by review | Enforce fixed limits, with a fallback for each block; vocabularies can be stricter (C23). A body byte limit replaces the 2 s parse limit, which stays as a backstop; assets total at most 22 MiB (REV-05, REV-16). |
| SEC-18 | Changed by integration | Make the PDF export static: no scripts, no network, no formulas. The PowerPoint row is void (C21). |
| SEC-19 | Changed by review | Publish three promises and a "does not cover" list; give the claim to a browser only after the leak test. Promise 3 covers the viewer's own controls; promise 2 adds that locked organisation rules come first; the list adds pre-rendered pages and the host page in M1 (REV-07, REV-08, REV-17, U11). |

## 05 Agent authoring, validation and retrieval (AGT)

| ID | Status | Final statement |
|---|---|---|
| AGT-01 | Accepted | Run one validator core with eight ordered stages behind every tool. |
| AGT-02 | Accepted | Use one diagnostic object with byte offsets, mapped to LSP 3.17 and SARIF 2.1.0. |
| AGT-03 | Accepted | Name rules `category.name`, never reuse a name, and let "error" mean non-conformance; WS1 and WS3 codes join this registry. |
| AGT-04 | Accepted | Offer fixes at three applicability levels; apply only meaning-preserving fixes automatically. |
| AGT-05 | Accepted | Write every message to one template; give agents a format with at most 20 diagnostics. |
| AGT-06 | Changed by integration | Repair fence errors in six deterministic steps, then gate the result with the SYN-12 R5 re-parse check (C18). |
| AGT-07 | Accepted | Check references, types and data shape in v1; keep heuristic prose checks out of conformance. |
| AGT-08 | Changed by review | Ship an Agent Skill with a core of 4,500 tokens or fewer and a capped repair loop; put a `mermaid` example first, use block-style YAML, and include the SEC §6.8 agent guidance (REV-14, REV-15). |
| AGT-09 | Changed by review | Chunk the agent view at headings and around rich blocks, with a context line from metadata; use the WS1 field names (C14, REV-15). |
| AGT-10 | Changed by review | Address sections and blocks with `#id`, and quotes with the WICG text directive; no paragraph ids; "HTML export" means the pre-render (C17, C22). Citations carry both the explicit id and the slug (REV-09). |
| AGT-11 | Accepted | Store citations as W3C Web Annotation selectors with a target hash; re-anchor with five outcomes. |
| AGT-12 | Changed by integration | Require rich block ids; write heading ids when a tool first links to a section; no paragraph ids in v1 (C17). |
| AGT-13 | Changed by review | Ship a search profile and a thin TypeScript reference indexer, `@tavola/index`, on SQLite FTS5 from `node:sqlite` with vector scores in JavaScript, and an MCP server (C31, C34, C36, user decision U7). Bundle a default embedding model, chosen in M1 (REV-10). |

## 06 Packaging, governance and implementation (PKG)

| ID | Status | Final statement |
|---|---|---|
| PKG-01 | Changed by review | Put assets in one final HTML comment with a header line for each asset; it is the last region, and the signature is on line 2 (C10). A final CR and trailing blanks do not change the marker match; any other line is an error; an unused asset is an error (REV-03, REV-16). |
| PKG-02 | Accepted | Define a Zipdown-compatible profile, not the Zipdown container. |
| PKG-03 | Changed by review | Support the single file and the folder form, with no ZIP form in v1. Until O10 closes, `assets/P` resolves only to the embedded asset (REV-13). |
| PKG-04 | Accepted | Use the suffix `.tavola.md` (C09). |
| PKG-05 | Changed by review | Use the media type `text/markdown; charset=UTF-8; variant=tavola` with the AGT §6.9 fragment grammar; declare OS types; start the IANA registration, but do not gate v1 on it (REV-11, REV-16). |
| PKG-06 | Accepted | Mark a file with `tavola: MAJOR.MINOR`, read by a fixed line grammar; the writer quotes the value (C28). |
| PKG-07 | Accepted | Use `MAJOR.MINOR` versions with no `minVersion`. |
| PKG-08 | Accepted | Ignore unknown content on read, keep it on save, and warn by declared version; CMP-01 governs unknown block fields (C32). |
| PKG-09 | Accepted | Use three fallback levels and a banner for absent required extensions. |
| PKG-10 | Accepted | Name extensions `prefix.name` with a registered prefix. |
| PKG-11 | Accepted | Pin each extension with an exact version and the SHA-256 of its file, with a `requires` list (C29). |
| PKG-12 | Changed by review | Ship one WebAssembly 2.0 core module for each extension; in v1, install a local `.wasm` file by its pin. OCI distribution moves to 1.x (C33, REV-06, REV-11). |
| PKG-13 | Changed by review | Apply trust levels and an organisation policy file to extensions. Sigstore signatures and SLSA provenance move to 1.x (REV-11). |
| PKG-14 | Accepted | Write executable specification examples, and extract them into a JSON suite. |
| PKG-15 | Changed by review | Define seven conformance classes; Exporter covers PDF only, Browser Viewer has the three BRW-08 profiles, and Indexer tests the agent view (C21, REV-15). The example file is a must-pass case (REV-04). |
| PKG-16 | Accepted | Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy. |
| PKG-17 | Changed by review | Decide by staged RFCs, and move to a JDF project after v1; the move does not gate v1 (REV-11). |
| PKG-18 | Changed by review | Build one TypeScript core. Go and Python wrap one native `tavola` binary (a Node single executable application) over JSON on standard I/O; Javy stays research. No `export-pptx`; the indexer stays TypeScript, `@tavola/index` (C08, C21, C31, C34, REV-05). |
| PKG-19 | Changed by integration | Deliver the native renderer through one package with BRW-07 entry points, BRW-04 budgets and an open shadow root (C07, C19, C20). |
| PKG-20 | Changed by review | Use one monorepo with a published suite mirror at `github.com/Obsidian-Owl/tavola`. Its addresses serve schema `$id` values, rule pages and package paths until M0 ends; the project domain is an M0 exit criterion; the npm and PyPI names are reserved in M0 (user decision U10). ENG-09 gives the folder layout (C35). |
| PKG-21 | Changed by review | Release v1 after milestones M0 to M5, with the content and exit criteria in README §8.3 (REV-11, REV-16). |

## 07 PowerPoint decision record (PPT)

| ID | Status | Final statement |
|---|---|---|
| PPT-01 | Accepted | Remove PowerPoint export from v1, from the requirements and from the baseline. |
| PPT-02 | Accepted | Make the browser renderer the surface to read, present and share a Tavola file. |
| PPT-03 | Accepted | Make tagged PDF, printed from the browser renderer, the only v1 export. |
| PPT-04 | Accepted | Replace each PowerPoint-derived decision as the audit table says; the integration applied each change (C21, C26, C27). |
| PPT-05 | Accepted | Add the principle: no format feature exists only to serve an export target. |
| PPT-06 | Accepted | Build no PowerPoint converter in v1; do not forbid third-party converters outside the specification. |

## 08 Browser rendering architecture (BRW)

| ID | Status | Final statement |
|---|---|---|
| BRW-01 | Accepted | Use native rendering; pre-render with the same renderer only as a cache (C01). |
| BRW-02 | Changed by review | Put the document in the host DOM in an open shadow root; run each engine in a sandboxed `srcdoc` frame with its own CSP, under a host `frame-src` rule (REV-02). |
| BRW-03 | Accepted | Keep a TypeScript core in the browser, behind a parser interface (C08). |
| BRW-04 | Accepted | Ship engines as lazy chunks of the same release, from the renderer's own base URL; Mermaid with dagre. |
| BRW-05 | Accepted | Put all interaction in renderer code, and give a useful static base. |
| BRW-06 | Accepted | Present with the Fullscreen API, and control a presenter window from the main window. |
| BRW-07 | Accepted | Offer five ways in, each one step. |
| BRW-08 | Changed by review | Define three Browser Viewer profiles, and test each in three browser engines; the Pre-render profile is `static` only in v1 (REV-11). |

## 09 Engineering platform (ENG)

| ID | Status | Final statement |
|---|---|---|
| ENG-01 | Accepted | Build on Node 26 LTS, TypeScript 7.0, Go 1.27 and Python 3.15; support Node 24 or later, Go 1.26 or later and Python 3.11 or later; target ES2022 (C37). |
| ENG-02 | Accepted | Limit the `@tavola/core` runtime dependencies to micromark with GFM; add an in-house Tavola YAML parser and ajv validators that compile at build time. |
| ENG-03 | Accepted | Use vscode-languageserver 11, the MCP server package 2.5, `node:sqlite` with FTS5, vector scores in JavaScript, and puppeteer-core 26 with a pinned headless Chrome; no native addon in the binary (C36). |
| ENG-04 | Accepted | Build the binary with `node --build-sea` on Node 26 for six targets; ship it inside Python wheels; let Go install it by a hash that the Go module holds. |
| ENG-05 | Accepted | Admit a runtime dependency only through a written checklist; pin all versions exactly; wait 7 days for each new release, except for security fixes. |
| ENG-06 | Accepted | Use pnpm 12 workspaces with catalogs, `tsc` 7, esbuild 0.28, oxlint 1.97 with type-aware rules, and the Biome 2.6 formatter. |
| ENG-07 | Accepted | Give the Go and Python wrappers zero runtime dependencies; use golangci-lint and govulncheck for Go, and uv, hatchling, ruff, mypy and pytest for Python. |
| ENG-08 | Accepted | Pin all tools and define all tasks in one `mise.toml`; CI runs the same tasks through `mise-action`. |
| ENG-09 | Accepted | Use one repository with `packages/`, `go/` and `python/` at the top, one owner role for each top-level folder and a CODEOWNERS file; no `export-pptx` and no `core-wasm/` (C34, C35). |
| ENG-10 | Accepted | Test in eight layers with Vitest 5, Playwright Test 1.66, `go test` and pytest; require 95% line coverage and an 80% mutation score for the core. |
| ENG-11 | Accepted | Run fast-check and Hypothesis property tests in each pull request, and 12 Jazzer.js fuzz targets each night in a private fuzz repository. |
| ENG-12 | Accepted | Enforce size budgets to the byte, speed by an A/B test against the merge base, and accessibility with axe-core, in each pull request. |
| ENG-13 | Accepted | Run the conformance suite through five adapters; run the example file in each pull request, and the corpus in the merge queue and each night. |
| ENG-14 | Accepted | Use seven workflows, one aggregate required check `ci-ok`, a merge queue, and rulesets for `main` and the release tags. |
| ENG-15 | Accepted | Harden each workflow: SHA pins that GitHub enforces, `permissions: {}` by default, no `pull_request_target`, harden-runner, and zizmor and actionlint as gates. |
| ENG-16 | Accepted | Give all published artefacts one SemVer version, separate from the `MAJOR.MINOR` format version; use Changesets, a 6-week minor train and a 7-day advisory path. |
| ENG-17 | Accepted | Publish to npm and PyPI by trusted publishing and to Go by tag; ship the binary and the release folder as immutable GitHub release assets with signatures and SRI hashes. |
| ENG-18 | Accepted | Attach SBOMs and SLSA provenance to each artefact; reach SLSA Build Level 3 by M5; prove reproducible builds each night; run CodeQL, Scorecard and secret scanning. |
| ENG-19 | Accepted | Publish the conformance suite as a versioned archive and a read-only mirror, the schemas on GitHub Pages with one `$id` form set at the M0 exit, and the Agent Skill as an attested zip (C38). |
| ENG-20 | Accepted | Apply one platform quality gate at the end of each milestone, M0 to v1.1 ([README §8.3](README.md#83-roadmap)). |

## Withdrawn parts of decisions

| Part | Status | Replacement |
|---|---|---|
| The `signature` front matter key (SYN-07) | Rejected | The line-2 signature comment (SEC-14, C10) |
| The `table` block with a CSV payload (SYN example) | Superseded | The `dataset` block (CMP-06, C15) |
| Mermaid display frames (CMP-19) | Superseded | A checked scene from the diagram frame (SEC-12, C03, REV-01) |
| Mermaid output as `<img>` from a `blob:` URL (C03) | Superseded | A checked scene, or PNG (REV-01) |
| SVG as an asset type (SEC-06, PKG-01) | Rejected for v1 | Raster images only (REV-01) |
| `<details>` with `<summary>` as a mapped tag (SEC-04) | Rejected for v1 | A minor version can add it after a corpus scan (SYN-08) |
| `^id` paragraph markers (AGT-10, AGT-12) | Rejected | Quotes with the text directive (SYN-06, C17) |

## Deferred to 1.x

These parts stay in the analyses as design input. v1 does not build them (REV-11, U11).

| Part | Source | Reason |
|---|---|---|
| Canonical fuel across engines | SEC-09, EXP-12 | Determinism across engines is not a requirement (REV-06, C33). |
| The `enhanced` pre-render profile | C20, BRW-08 | `static` serves crawlers, readers with JavaScript off and the PDF (REV-07). |
| SSH and JWS signatures, C2PA verification | SEC-14 | User decision U6 keeps one minimal scheme (REV-11). |
| OCI distribution, Sigstore and SLSA provenance for extensions, the Go extension store | PKG-12, PKG-13 | v1 installs a local module by its pin (REV-11). |
| Go and Python hosts on Wasm (Javy) | PKG-18 | QuickJS is 15 times slower than V8; a research item (REV-05). |
| Enforcement of locked policy rules from a managed source, with the `enforced` status | SEC-08 | Ships in v1.1 (user decision U11). v1 ships the hooks. |

