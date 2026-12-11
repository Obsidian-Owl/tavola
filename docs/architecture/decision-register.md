# Tavola v1 decision register

This register lists every decision ID from the eight analyses, with its final status after integration. The [architecture](README.md) gives the reasons. The conflict IDs (C01 to C32) point to its [conflict resolution log](README.md#6-conflict-resolution-log).

| Status | Meaning |
|---|---|
| Accepted | The decision stands as the analysis wrote it. |
| Changed by integration | The decision stands with the change in the "Final statement" column. |
| Superseded | Another decision replaces it. The column names the replacement. |
| Rejected | The integration does not adopt it. |

## Summary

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

Five parts of decisions are withdrawn. The end of this register lists them, with the status Rejected or Superseded.

## 01 Syntax and document model (SYN)

| ID | Status | Final statement |
|---|---|---|
| SYN-01 | Accepted | Use CommonMark 0.31.2, four GFM extensions, GitHub footnotes and the five GitHub alerts, pinned by tests. |
| SYN-02 | Accepted | Put only the block name on the fence line; put the id and the parameters in the body. |
| SYN-03 | Accepted | Use undotted core names and `prefix.name` extension names, active only in Tavola mode. |
| SYN-04 | Accepted | Use two body kinds: a mapping, or a payload with an optional `---` YAML header. |
| SYN-05 | Accepted | Use Tavola YAML: YAML 1.2.2 with no anchors, aliases, tags or merge keys; the schema sets types. |
| SYN-06 | Accepted | Write heading ids as a final `<!-- id: x -->` comment; keep GitHub slugs as aliases; give paragraphs no ids in v1. |
| SYN-07 | Changed by integration | Use `---` YAML front matter at byte 0 with 15 fields: add `deck` and `requires`, drop `signature`, take the `sources` and `extensions` shapes from SEC-07 and PKG-11 (C10, C14, C29). |
| SYN-08 | Changed by integration | Show raw HTML as text and map four inline tags. Show HTML comments, other than the three structural forms, as "Hidden comment" markers (C13). |
| SYN-09 | Accepted | Reserve `:::name[label]{attrs}` containers; v1 shows their content in place. |
| SYN-10 | Accepted | Define the Tavola tree as an mdast profile with UTF-8 byte positions and one JSON form. |
| SYN-11 | Accepted | Publish canonical writer rules W01 to W20. |
| SYN-12 | Superseded | Replaced by the AGT-06 six-step repair procedure; the R5 re-parse check stays as its final gate (C18). |

## 02 Components (CMP)

| ID | Status | Final statement |
|---|---|---|
| CMP-01 | Changed by integration | Define each component by a catalogue entry with a JSON Schema; change it only by additions. The `export` field keeps only `pdf` (C21). |
| CMP-02 | Accepted | Use a small Tavola `chart` block with Vega-Lite field names. |
| CMP-03 | Changed by integration | Support `bar`, `line`, `area`, `scatter`, `pie` and `donut`; limit pie and donut to 2–6 slices. The rationale no longer cites PowerPoint (C21). |
| CMP-04 | Accepted | Compile charts in the host to a locked Vega-Lite 6 profile: inline values, aliased fields, no transforms, no expressions. |
| CMP-05 | Accepted | Draw chart hover detail, keyboard focus and "Show data" in the host, from a row key on each mark. |
| CMP-06 | Accepted | Use a `dataset` block with a YAML body: a `fields` map and a `csv` literal (C15). |
| CMP-07 | Accepted | Use RFC 4180 CSV and nine Frictionless v2 types, each with one strict lexical form. |
| CMP-08 | Accepted | Show each dataset as a sortable table, with right-aligned numbers and host hover detail. |
| CMP-09 | Accepted | Keep GFM pipe tables for display only. |
| CMP-10 | Accepted | Let several charts use one dataset by id; aggregate in the host. |
| CMP-11 | Accepted | Accept a Tavola Mermaid subset: `flowchart` and `sequenceDiagram`; the header holds only `id` (C16). |
| CMP-12 | Changed by integration | Draw Mermaid with a locked configuration and a theme map; reference Mermaid 12.4.1, exact pins in each release, `layout: "dagre"`, `maxEdges: 300`, no Office slot names (C06, C21, C23). |
| CMP-13 | Accepted | Use the source and a generated outline as the diagram fallback and long text alternative. |
| CMP-14 | Accepted | Define an extension as a Wasm component with zero imports and one `render` export. |
| CMP-15 | Changed by integration | Use one inert scene format for charts and extensions; paint uses the VIE-10 colour roles (C26). |
| CMP-16 | Accepted | Show a placeholder with title, description, data and source for each block that cannot display. |
| CMP-17 | Changed by integration | Require short and long text alternatives and no colour-only meaning; at most 8 colour groups from `chart.category-1` to `chart.category-8` (C26). |
| CMP-18 | Accepted | Make index text a fixed function of the block source. |
| CMP-19 | Changed by integration | Make the browser the primary display; Mermaid output shows as `<img>`, Vega runs in a Worker inside the scene frame, and BRW-04 budgets apply (C03, C04, C07). |

## 03 Views, theming and export (VIE)

| ID | Status | Final statement |
|---|---|---|
| VIE-01 | Accepted | Start a slide at each heading at the slide level, which is 2 by default. |
| VIE-02 | Accepted | Make a top-level thematic break start a continuation slide; the writer uses `***` (C11). |
| VIE-03 | Accepted | Put structure on slides, and send paragraphs to speaker notes. |
| VIE-04 | Accepted | Mark view exceptions with `[!slide]`, `[!slide-only]`, `[!notes-only]` and `[!doc-only]`, in one registry with the GitHub alerts (C12). |
| VIE-05 | Accepted | Choose one of eight Tavola layouts from the slide cells; override with `[!layout NAME]`. |
| VIE-06 | Changed by integration | Use a 1280×720 px canvas, count budgets, a 24 px minimum and deterministic splits. Deck tables scroll and sort; only deck PDF cuts rows (C27). |
| VIE-07 | Changed by integration | Specify both views as a view model and one page contract, for native rendering only; the converter column is void (C22). |
| VIE-08 | Accepted | Show the doc view as one responsive column with a contents list and print rules. |
| VIE-09 | Accepted | Present the deck in the browser with keyboard control, fullscreen and a presenter window. |
| VIE-10 | Changed by integration | Store a theme as one DTCG 2025.10 resolver file with view roles and 8 chart colours; any DTCG colour space, with a required `hex` fallback (PPT-A02). |
| VIE-11 | Accepted | Compile tokens through one fixed table to CSS, Vega-Lite and Mermaid. |
| VIE-12 | Accepted | Express dark mode as a `mode` modifier with `light-dark()` pairs. |
| VIE-13 | Changed by integration | Name the theme in front matter and never fetch it; names are `name` or `prefix.name` (C24). |
| VIE-14 | Accepted | Allow no author CSS; generate all styles from typed tokens; reject themes that fail contrast. |
| VIE-15 | Changed by integration | Export only tagged PDF: headless Chromium prints the `static` pre-render with JavaScript off and the network blocked (C30). |

## 04 Security and trust (SEC)

| ID | Status | Final statement |
|---|---|---|
| SEC-01 | Accepted | Treat the file, the engines, the extensions and the data sources as hostile; trust only the viewer core. |
| SEC-02 | Changed by integration | Use three browser modes with the same trust zones; engines run in `srcdoc` frames with their own CSP by default, a renderer origin is optional, and the element is `<tavola-view>` (C02, C19). |
| SEC-03 | Changed by integration | Build pages only from the typed tree, with Trusted Types and a strict CSP; prefix DOM ids with `tav-` only in M1 (C05). |
| SEC-04 | Changed by integration | Never output raw HTML; map four tags, not five; show comments as "Hidden comment" markers (C13). |
| SEC-05 | Accepted | Allow four link kinds, show the real destination, and navigate only on a click. |
| SEC-06 | Accepted | Show embedded raster images only, SVG only as an image, and remote images only with consent. |
| SEC-07 | Accepted | Declare external sources as exact HTTPS GET URLs; fetch them only in the core. Each declaration names its blocks in a `blocks` list (C25). |
| SEC-08 | Accepted | Show the static fallback first; ask on the block; let organisation policy decide first. |
| SEC-09 | Accepted | Run extensions as Wasm 2.0 core modules with zero imports, canonical fuel, 64 MiB of memory and a new instance for each call. |
| SEC-10 | Accepted | Run the Wasm in a Worker inside an opaque-origin frame in browsers; use Wasmtime or wazero in native hosts. |
| SEC-11 | Accepted | Run only pinned extensions; trust decides whether code runs, never what it can do. |
| SEC-12 | Changed by integration | Run pinned Mermaid in an opaque-origin frame and show its SVG only as an image; the two-level pin policy and dagre apply (C06). |
| SEC-13 | Accepted | Compile charts to a locked Vega-Lite profile, run Vega headless in a sandboxed Worker, and accept a scene. |
| SEC-14 | Accepted | Reserve line 2 for one signature comment in the C2PA A.9 shape (C10). |
| SEC-15 | Accepted | Show five verification states in the viewer frame; a signature never changes safety. |
| SEC-16 | Accepted | Make hidden text visible on request, and label it for agents. |
| SEC-17 | Accepted | Enforce fixed limits, with a fallback for each block; vocabularies can be stricter (C23). |
| SEC-18 | Changed by integration | Make the PDF export static: no scripts, no network, no formulas. The PowerPoint row is void (C21). |
| SEC-19 | Accepted | Publish three promises and a "does not cover" list; give the claim to a browser only after the leak test. |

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
| AGT-08 | Accepted | Ship an Agent Skill with a core of 4,500 tokens or fewer and a capped repair loop. |
| AGT-09 | Changed by integration | Chunk at headings and around rich blocks, with a context line from metadata; use the WS1 field names (C14). |
| AGT-10 | Changed by integration | Address sections and blocks with `#id`, and quotes with the WICG text directive; no paragraph ids; "HTML export" means the pre-render (C17, C22). |
| AGT-11 | Accepted | Store citations as W3C Web Annotation selectors with a target hash; re-anchor with five outcomes. |
| AGT-12 | Changed by integration | Require rich block ids; write heading ids when a tool first links to a section; no paragraph ids in v1 (C17). |
| AGT-13 | Accepted | Ship a thin TypeScript reference indexer on SQLite FTS5 and sqlite-vec, with an MCP server (C31). |

## 06 Packaging, governance and implementation (PKG)

| ID | Status | Final statement |
|---|---|---|
| PKG-01 | Changed by integration | Put assets in one final HTML comment with a header line for each asset; it is the last region, and the signature is on line 2 (C10). |
| PKG-02 | Accepted | Define a Zipdown-compatible profile, not the Zipdown container. |
| PKG-03 | Accepted | Support the single file and the folder form, with no ZIP form in v1. |
| PKG-04 | Accepted | Use the suffix `.tavola.md` (C09). |
| PKG-05 | Accepted | Register `text/markdown; variant=tavola` and declare OS types that conform to Markdown. |
| PKG-06 | Accepted | Mark a file with `tavola: MAJOR.MINOR`, read by a fixed line grammar; the writer quotes the value (C28). |
| PKG-07 | Accepted | Use `MAJOR.MINOR` versions with no `minVersion`. |
| PKG-08 | Accepted | Ignore unknown content on read, keep it on save, and warn by declared version; CMP-01 governs unknown block fields (C32). |
| PKG-09 | Accepted | Use three fallback levels and a banner for absent required extensions. |
| PKG-10 | Accepted | Name extensions `prefix.name` with a registered prefix. |
| PKG-11 | Accepted | Pin each extension with an exact version and the SHA-256 of its file, with a `requires` list (C29). |
| PKG-12 | Accepted | Ship one Wasm file for each extension through OCI registries, and install ahead of time. |
| PKG-13 | Accepted | Sign extension releases with Sigstore, and apply organisation policy. |
| PKG-14 | Accepted | Write executable specification examples, and extract them into a JSON suite. |
| PKG-15 | Changed by integration | Define seven conformance classes; Exporter covers PDF only, and Browser Viewer has the three BRW-08 profiles (C21). |
| PKG-16 | Accepted | Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy. |
| PKG-17 | Accepted | Decide by staged RFCs, and move to a JDF project after v1. |
| PKG-18 | Changed by integration | Build one TypeScript core and run it as Wasm in Go and Python, gated by E-PKG-2 in M0; no `export-pptx`; the indexer stays TypeScript (C08, C21, C31). |
| PKG-19 | Changed by integration | Deliver the native renderer through one package with BRW-07 entry points, BRW-04 budgets and an open shadow root (C07, C19, C20). |
| PKG-20 | Accepted | Use one monorepo with a published suite mirror. |
| PKG-21 | Changed by integration | Release v1 after milestones M0 to M4, with the revised content and exit criteria in README §8.3. |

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
| BRW-02 | Accepted | Put the document in the host DOM in an open shadow root; run each engine in a sandboxed `srcdoc` frame with its own CSP. |
| BRW-03 | Accepted | Keep a TypeScript core in the browser, behind a parser interface (C08). |
| BRW-04 | Accepted | Ship engines as lazy chunks of the same release, from the renderer's own base URL; Mermaid with dagre. |
| BRW-05 | Accepted | Put all interaction in renderer code, and give a useful static base. |
| BRW-06 | Accepted | Present with the Fullscreen API, and control a presenter window from the main window. |
| BRW-07 | Accepted | Offer five ways in, each one step. |
| BRW-08 | Accepted | Define three Browser Viewer profiles, and test each in three browser engines. |

## Withdrawn parts of decisions

| Part | Status | Replacement |
|---|---|---|
| The `signature` front matter key (SYN-07) | Rejected | The line-2 signature comment (SEC-14, C10) |
| The `table` block with a CSV payload (SYN example) | Superseded | The `dataset` block (CMP-06, C15) |
| Mermaid display frames (CMP-19) | Superseded | `<img>` from a `blob:` URL (SEC-12, C03) |
| `<details>` with `<summary>` as a mapped tag (SEC-04) | Rejected for v1 | A minor version can add it after a corpus scan (SYN-08) |
| `^id` paragraph markers (AGT-10, AGT-12) | Rejected | Quotes with the text directive (SYN-06, C17) |
