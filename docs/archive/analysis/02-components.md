# Use three typed core blocks and one inert scene contract for all visual components

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


Workstream WS2 (Components). ID prefix `CMP`. Date: 11 December 2026.

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| CMP-01 | Define each component type by a catalogue entry with a JSON Schema. Change it only by additions. Unknown top-level fields make the block fall back. | High | Hard |
| CMP-02 | Use a small Tavola `chart` block with Vega-Lite field names, not a Vega-Lite subset | Medium | Hard |
| CMP-03 | Support six chart types: `bar`, `line`, `area`, `scatter`, `pie`, `donut`. Limit pie and donut to six slices. | Medium | Easy |
| CMP-04 | Compile charts in the host to a locked Vega-Lite 6 profile: inline values, synthetic field names, no transforms, no expressions | High | Easy |
| CMP-05 | Draw chart hover detail, keyboard focus and "Show data" in the host, from a row key on each mark | High | Easy |
| CMP-06 | Use a `dataset` block with a YAML body: a `fields` map and a `csv` literal | Medium | Hard |
| CMP-07 | Use RFC 4180 with comma, double quote and a header row, and nine Frictionless v2 types with one strict lexical form each | High | Hard |
| CMP-08 | Show each dataset as a sortable table, with right-aligned numbers and host hover detail | High | Easy |
| CMP-09 | Keep GFM pipe tables for display only. A chart cannot use them as data in v1. | Medium | Easy |
| CMP-10 | Let several charts use one dataset by id. Aggregate and reshape in the host. | High | Hard |
| CMP-11 | Accept a Tavola-defined Mermaid subset: `flowchart` and `sequenceDiagram`. Draw architecture as grouped flowcharts. Reject `architecture-beta` and defer D2. | Medium | Easy |
| CMP-12 | Draw Mermaid with a locked host configuration, Mermaid 12.4.1 as the reference pin, and a theme map | High | Easy |
| CMP-13 | Use the source text and a generated outline as the diagram fallback and text alternative. Reject author SVG. | High | Easy |
| CMP-14 | Define an extension as a Wasm component with zero imports and one export, `render` | High | Hard |
| CMP-15 | Use one inert scene format for charts and extensions, with host-drawn interactions | Medium | Hard |
| CMP-16 | Show a placeholder with title, description, data table and source for each block that cannot display | High | Hard |
| CMP-17 | Require a short and a long text alternative for each visual, at most six colour groups, and no colour-only meaning | High | Easy |
| CMP-18 | Make index text a fixed function of the block source. Search sees nothing that the reader cannot see. | Medium | Easy |
| CMP-19 | Make the browser the primary display. Draw tables and scenes as DOM and SVG in the page, run Vega in a worker, run Mermaid in a sandboxed iframe, and load each engine only when a block needs it. | High | Easy |

Changes to the baseline:

- Charts (confirmed, refined): the chart block keeps Vega-Lite field names. The host does all data work, so the Vega-Lite profile has no `transform` at all.
- Data tables (refined): the typed header is a YAML `fields` map in a YAML body, not a header-row suffix and not an info string. The block name is `dataset`.
- Diagrams (refined): "grouped architecture diagrams" means `flowchart` with `subgraph` groups. `architecture-beta` is out of v1. Tavola defines the subset grammar itself.
- Extensions (refined): the inert scene is also the output of the core chart compiler.
- Fallback (refinement for WS6): unknown properties are ignorable only under a reserved `hints` key.
- New user requirement (11 December 2026): "the format must render in browsers easily and securely". The browser renderer is the primary display, not an export. CMP-19 and §5.6 give the browser render contract for each component.

## 2. Requirements covered

| Requirement (feature, user or principle) | Decisions |
|---|---|
| Rich blocks by name | CMP-01, CMP-02, CMP-06, CMP-11 |
| Check before sharing | CMP-01, CMP-07, CMP-11, CMP-14 (error output) |
| Predictable for agents | CMP-02, CMP-03, CMP-06, CMP-11 |
| Charts and data tables, with sorting and hover detail | CMP-03, CMP-05, CMP-08, CMP-10 |
| Diagrams: flows, sequences and architectures | CMP-11, CMP-12, CMP-13 |
| Doc and deck from one file | CMP-14 (`view.kind`), CMP-15 |
| Consistent look | CMP-04 (Vega-Lite `config`), CMP-12 (Mermaid theme), CMP-15 (colour roles) |
| Searchable by meaning; precise citations | CMP-18, CMP-10 |
| Safe to open from anyone | CMP-04, CMP-12, CMP-13, CMP-14, CMP-15 |
| Self-contained by default | CMP-04 (no URL data), CMP-07 (data only in the file) |
| New components, same safety | CMP-14, CMP-15 |
| Graceful fallback | CMP-01, CMP-16 |
| Users: authors and writing agents | CMP-02, CMP-06, CMP-11 |
| Users: retrieval agents | CMP-10, CMP-18 |
| Users: readers | CMP-05, CMP-08, CMP-16, CMP-17 |
| Users: security and platform owners | CMP-04, CMP-12, CMP-14 |
| Users: extension builders | CMP-14, CMP-15, CMP-16 |
| Principle 1: safe by construction | CMP-04, CMP-14, CMP-15 |
| Principle 2: plain text first | CMP-06, CMP-11, CMP-13 |
| Principle 3: agents are first-class users | CMP-02, CMP-18 |
| Principle 4: one source, many views | CMP-10, CMP-15, CMP-18 |
| New requirement: render in browsers easily and securely | CMP-19, CMP-04, CMP-05, CMP-08, CMP-12, CMP-15 |

## 3. Architecture view

The first diagram shows how one block becomes a visual, a text alternative and index text. Only the host draws to the page.

```mermaid
flowchart LR
  B["Fenced block (source)"] --> P["Parse and validate (catalogue schema)"]
  P -->|"error"| F["Placeholder (CMP-16)"]
  P --> R["Resolve datasets (typed tables)"]
  R --> C["Chart compiler"]
  C --> V["Vega with interpreter, no loader"]
  V --> S["Inert scene"]
  R --> X["Extension (Wasm, zero imports)"]
  X --> S
  P --> M["Mermaid subset parser"]
  M --> O["Outline (text alternative)"]
  M --> D["Mermaid in isolation (WS4)"]
  S --> H["Host renderer and interactions"]
  D --> H
  P --> I["Index text (CMP-18)"]
```

The second diagram shows the fallback decision for one block.

```mermaid
flowchart TD
  A["Viewer reads a rich block"] --> B{"Block name known?"}
  B -->|"No"| P["Placeholder: unknown type"]
  B -->|"Yes"| C{"All top-level fields known?"}
  C -->|"No"| Q["Placeholder: newer or invalid block"]
  C -->|"Yes"| D{"Valid, within limits?"}
  D -->|"No"| Q
  D -->|"Yes"| E{"Renderer or extension succeeds?"}
  E -->|"No"| R["Placeholder: render error"]
  E -->|"Yes"| G["Visual, text alternative, Show data"]
```

The third diagram shows one extension call.

```mermaid
sequenceDiagram
  participant H as Host viewer
  participant W as Wasm sandbox (WS4)
  participant E as Extension
  H->>H: Parse body to canonical JSON, resolve datasets
  H->>W: Instantiate with fuel and memory limits
  W->>E: render(input)
  E-->>W: result of scene, accessible output or error
  W-->>H: Output bytes
  H->>H: Validate scene, apply caps, draw, add interactions
```

## 4. Decisions

### CMP-01: Define each component by a catalogue entry, and change it only by additions

**Context.** The baseline names three v1 visuals and a sandboxed extension path. A2UI 1.0 defines catalogues as JSON Schema documents (Report: "Agent-era interface protocols use Tavola's model, but none is a durable file"). Renderers never fetch them. glTF and A2UI let readers ignore unknown properties (Report: "Use glTF-style versions and a three-level fallback"). But agents often invent fields such as `filter: region == APAC`. A viewer that ignores such a field draws the wrong data with no warning.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Catalogue entries; ignore all unknown fields | ⚠️ wrong data from ignored fields | ✅ | ⚠️ silent errors | ✅ | ✅ | ⚠️ |
| B. Catalogue entries; unknown top-level field gives a placeholder; unknown keys under `hints` are ignored | ✅ | ✅ | ✅ clear error | ⚠️ typo gives a placeholder | ✅ | ✅ |
| C. Prose specification only, no machine catalogue | ⚠️ | ✅ | ❌ no schema for agents | ✅ | ⚠️ | ❌ |

**Decision.** Option B. Each component type has one catalogue entry (spec in §5.1). The entry holds the block name, version, body syntax, JSON Schema and dataset reference paths. It also holds the render contract, accessible output, index text rule, fallback rule, limits and export hints.

- Core components take the version of the Tavola format minor version that last changed them, for example `chart` 1.0.
- A minor version can add optional fields, enum values and block types. It never removes a field, changes a default or changes a meaning.
- A field that changes which data a block shows goes at the top level. Older viewers then show the placeholder, not wrong data.
- A field that changes only presentation goes under `hints`. Viewers ignore unknown hints. v1 defines no hints.
- An unknown enum value, such as a new chart `type`, gives the placeholder.
- Tools keep unknown fields when they save a file.

**Consequences.** Positive: no viewer draws data from a block that it does not fully understand. The schemas feed the validator, the Agent Skill and structured outputs. Negative: a typo such as `titel` gives a placeholder in an unvalidated file. The placeholder still shows the title, the description and the data table.

**Confidence** High. **Reversibility** Hard. **Change it if** the chart vocabulary test (E1) shows that agents add cosmetic fields so often that placeholders hurt readers.

### CMP-02: Use a small Tavola chart block with Vega-Lite field names

**Context.** Vega-Lite has the best measured agent results: 84.5% first pass and 96.1% after three repair rounds for GPT-4.1 (Note 02 "LLM generation reliability"). Its grammar holds an expression language. That language had three HIGH interpreter bypasses from November 2025 to January 2026 (Report: "Each mainstream chart library accepts code in its configuration"). The main agent risk is wrong data, not broken syntax: the best displayed-data similarity was 0.81 (VisCodeBench, Note 02). Slack ships a chart block with four types and no style fields (Note 07 §1).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Tavola chart block, Vega-Lite names, host compiles | ✅ no expression surface | ✅ readable YAML | ⚠️ new vocabulary, no direct data | ✅ | ✅ one compiler | ✅ Tavola owns semantics |
| B. Vega-Lite subset with an allow-list | ⚠️ follows Vega-Lite majors | ⚠️ long JSON | ✅ measured | ⚠️ verbose | ⚠️ allow-list upkeep | ⚠️ tied to Vega-Lite |
| C. Mermaid `xychart` and `pie` | ⚠️ Mermaid CVEs | ✅ GitHub draws it | ⚠️ weak Mermaid scores | ❌ bar and line only | ✅ | ⚠️ |

**Decision.** Option A, as the baseline proposes. The body is YAML (or JSON) with these fields. §5.2 gives the schema.

| Field | Rule |
|---|---|
| `type` | Required. `bar`, `line`, `area`, `scatter`, `pie` or `donut` |
| `title` | Required, 1–120 characters. Visible title and accessible name |
| `description` | Required, 1–500 characters. Visible caption and accessible description. State the main message. |
| `data` | Required. A dataset id, or an inline dataset object (`fields`, `csv`, optional `source`) |
| `x` | Required. The category, time or number column |
| `y` | Required, except with `aggregate: count`. One value column, or a list of 1–6 value columns |
| `series` | Optional. The column that splits marks into colour groups. Not with a `y` list |
| `aggregate` | Optional. `sum`, `mean`, `median`, `min`, `max` or `count` |
| `stack` | Optional. `true`, `false` or `percent`. Bar default `false`; area default `true` |
| `horizontal` | Optional, `bar` only. Puts the categories on the vertical axis |
| `sort` | Optional. `data` (default), `ascending` or `descending`, by value. `bar`, `pie` and `donut` only |
| `xTitle`, `yTitle` | Optional. Default: the column `title` |
| `numberFormat` | Optional. `style` (`number`, `percent`, `currency`), `decimals` (0–6), `currency` (ISO 4217) |
| `labels` | Optional. Value labels. Default `true` for `pie` and `donut`, else `false` |
| `zero` | Optional, default `true`. Only `line` and `scatter` can set `false` |
| `hints` | Reserved for presentation hints (CMP-01) |

`x` always names the domain column and `y` always names the values. This rule keeps one meaning for each name across all six types and the PowerPoint export. The validator recognises the Vega-Lite habit of swapped fields. It gives the fix: swap `x` and `y`, and set `horizontal: true`. **[Void: user decision U2; see README §2.3.]**

**Consequences.** Positive: an agent writes 6–10 short lines, and the validator checks each column name and type. Negative: Tavola owns a vocabulary that has no benchmark data yet.

**Confidence** Medium. **Reversibility** Hard. **Change it if** E1 shows lower data fidelity than a Vega-Lite subset.

### CMP-03: Support six chart types, and limit pie and donut

**Context.** Readers judge position and length more accurately than angle and area. Cleveland and McGill (1984) found this, and Heer and Bostock (2010) repeated it. Skau and Kosara (EuroVis 2016) found that readers judge donut charts about as accurately as pie charts. These three studies are from the literature, outside the research notes.

But part-to-whole charts are a common report need, and Slack, Adaptive Cards, PptxGenJS and Mermaid all have a pie type (Note 02; Note 03 §5). In Tavola, a retrieval agent reads the data rows, not the pixels (Note 05 §3). So the chart form does not change agent read accuracy. The agent risk is misuse: a pie for a time series, too many slices or negative values.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Four cartesian types only | ✅ | ✅ | ✅ | ❌ no part-to-whole chart | ✅ | ✅ |
| B. Six types, pie and donut with hard rules | ✅ | ✅ | ⚠️ misuse, checked by rules | ✅ | ✅ native in PowerPoint | ✅ **[Void: user decision U2; see README §2.3.]** |
| C. Six types with no extra rules | ✅ | ✅ | ❌ misuse not checked | ⚠️ unreadable pies | ✅ | ✅ |

**Decision.** Option B. Types and rules:

| Type | `x` types | `y` types | Rules |
|---|---|---|---|
| `bar` | string, integer, year, yearmonth, date (as categories) | number, integer | `stack`, `horizontal`, `sort`, `labels` allowed |
| `line` | date, datetime, yearmonth, year, integer, number, string | number, integer | Points on each value; direct labels at the line ends |
| `area` | as `line` | number, integer | `stack: true` or `percent`. `false` is an error: use `line`. |
| `scatter` | number, integer, date, datetime, year | number, integer | No `aggregate`, `stack`, `sort` or `labels` |
| `pie`, `donut` | string | number, integer | 2–6 slices; values ≥ 0; sum > 0; no `series`, `stack` or `y` list; the viewer computes the percentages |

For all types: at most 6 colour groups. Without `aggregate`, two rows with the same `x` and `series` are an error for `bar`, `line`, `area`, `pie` and `donut`. The validator warns when a pie slice is below 3% of the total. **[Changed: 8 colour groups and the VIE-10 roles (C26).]**

**Consequences.** Positive: authors get the part-to-whole chart that they expect, and the rules block the known misuse. Negative: a seven-slice pie is an error. The fix is a bar chart or an "Other" row.

**Confidence** Medium. **Reversibility** Easy. **Change it if** E1 or the reader study (E5) shows that pie questions get at least 15 points lower accuracy than bar questions.

### CMP-04: Compile charts in the host to a locked Vega-Lite profile

**Context.** Vega-Lite 6.5.0 on Vega 6.4.0 is BSD-3-Clause and has a published JSON Schema (Note 02). Vega still evaluates expressions that Vega-Lite generates. vega-embed reads options from `usermeta` (Report: "Each mainstream chart library accepts code in its configuration"). I ran a local test with Vega 6.4.0, Vega-Lite 6.5.0 and vega-interpreter 2.3.2.

Four profile specs (grouped bar, percent stack, UTC line, donut) compiled to Vega specs with 7–12 generated expression strings each. A hostile category value, `"]); globalThis.pwned = 1; //`, appeared in no expression and did not run. Each data mark kept its row key in the Vega scene graph.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Host does data work; profile has no transforms and synthetic field names | ✅ no author text in expression source | ✅ | ✅ | ✅ | ✅ small profile | ✅ renderer is replaceable |
| B. Pass Tavola fields to Vega-Lite `transform`, `filter` and `aggregate` | ⚠️ Vega-Lite puts values into expressions | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| C. Tavola draws charts itself (scales, axes, legends) | ✅ no Vega | ✅ | ✅ | ⚠️ lower layout quality | ❌ axis layout in three languages | ✅ |

**Decision.** Option A. The compiler resolves the data, then builds a Vega-Lite spec that uses only the features below. The host checks each spec against a profile schema before it runs Vega.

| Part | Allowed |
|---|---|
| Top level | `$schema` (`https://vega.github.io/schema/vega-lite/v6.json`, never fetched), `data.values`, `mark`, `encoding`, `layer`, `width`, `height`, `autosize`, `padding`, `description`, `config` |
| Marks | `bar`, `line`, `area`, `point`, `arc`, `text`, `rule`, with `type`, `point`, `filled`, `innerRadius`, `outerRadius`, `padAngle`, `opacity`, `strokeWidth`, `strokeDash`, `size`, `shape`, `align`, `baseline`, `dx`, `dy`, `orient` |
| Channels | `x`, `y`, `xOffset`, `yOffset`, `color`, `shape`, `strokeDash`, `theta`, `radius`, `text`, `order`, `detail` |
| Channel keys | `field` (only `f0`–`f63` and `_row`), `type`, `title` (literal), `sort: null`, `stack` (`zero`, `normalize`, `null`), `scale` (`type`: `linear`, `utc`, `band`, `point`; `zero`; literal `domain`), `axis` (`title`, `format`, `labelAngle`, `grid`, `tickCount`, `labelOverlap`), `legend` (`title`, `orient`, `direction` or `null`), `format`, `value` (literal) |
| `config` | Host-made only: `background`, `font`, `view`, `axis`, `axisX`, `axisY`, `legend`, `range.category`, `mark`, `bar`, `line`, `area`, `point`, `arc`, `text`, `locale`, `aria: true` |

Forbidden in all places:

- data and code: `url`, named `data`, `datasets`, `transform`, `params`, `selection`, `expr`, `signal`, `labelExpr`, `condition`;
- output and metadata: `tooltip`, `href`, `usermeta`, `$ref`, `customFormatTypes: true`;
- derived data: `bin`, `aggregate`, `timeUnit`, `impute`;
- views and marks: `projection`, `repeat`, `facet`, `concat`, the `image` and `geoshape` marks.

Compiler rules:

1. Rename each column to `f0`, `f1` and so on. Add `_row`, the resolved row index.
2. Set a literal `title` on each channel. In the test, Vega-Lite showed `f0` and `f1` as axis titles when the compiler omitted them.
3. Do filter, fold (`y` lists), aggregation, sort and pie percentages in host code. Use `sort: null`, so that Vega-Lite never writes a sort array into an expression.
4. Send dates as epoch milliseconds with `scale.type: utc`. In the test, month labels stayed correct under `TZ=America/Los_Angeles`.
5. Set `config.mark.color` to `accent1`. Without it, a single-series line used the Vega default `#4c78a8`. **[Changed: 8 colour groups and the VIE-10 roles (C26).]**
6. Parse with `{ast: true}`. Run the View with `expressionInterpreter`, a loader that rejects each URL, `renderer: 'none'`, and no tooltip handler. Do not use vega-embed. Keep the View off `window`.

Reference pins for Tavola 1.0: Vega-Lite 6.5.0, Vega 6.4.0, vega-interpreter 2.3.2. The chart semantics live in the Tavola specification, so another renderer conforms if it gives the same resolved data and marks (E4).

**Consequences.** Positive: no document string reaches expression source, and the same resolved table feeds PowerPoint. Negative: Vega still runs, so WS4 must isolate it. **[Void: user decision U2; see README §2.3.]**

**Confidence** High. **Reversibility** Easy. **Change it if** a new Vega advisory reaches the interpreter path with literal data only.

### CMP-05: Draw chart interactions in the host, from row keys

**Context.** The requirements ask for hover detail. vega-tooltip and ECharts tooltips had HTML paths, and ECharts CVE-2026-45249 came through a tooltip (Note 02). Vega-Lite selections compile to expressions. The local test showed that each mark in the Vega scene graph keeps `datum._row`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Host draws detail and focus from row keys | ✅ text only | ✅ | ✅ same text as the data | ✅ keyboard and touch | ✅ one implementation for charts and extensions | ✅ |
| B. Vega `tooltip` channel and default handler | ⚠️ generated expressions | ✅ | ✅ | ⚠️ pointer only | ✅ | ⚠️ |
| C. Vega-Lite selections for highlight and zoom | ❌ `params` are expressions | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ |

**Decision.** Option A. The viewer gives these interactions, and no others, in v1:

| Interaction | Behaviour |
|---|---|
| Hover or focus on a mark | A plain-text panel: `x title: value`, `series title: value`, `y title: formatted value`. Add the share for `pie`, `donut` and `percent`, and "Sum of 3 rows" for aggregates. |
| Pointer over a line or area plot | The nearest `x`, a vertical guide, and all series values at that `x`, largest first |
| Keyboard | The chart is one tab stop. Arrow keys move through marks in `x` order, then series order. Home and End go to the ends. A polite live region reads the panel text. |
| Touch | A tap gives focus to the nearest mark |
| Show data | A button under each chart opens the resolved table (CMP-08 component) |

No zoom, pan, brush, legend filter or animation in v1.

**Consequences.** Positive: hover text cannot hold HTML, and it works by keyboard. Negative: the host must map pointer positions to marks.

**Confidence** High. **Reversibility** Easy. **Change it if** WS4 runs Vega in a frame that cannot return the scene. Then use Option B with text tooltips.

### CMP-06: Use a `dataset` block with a `fields` map and a `csv` literal

**Context.** The baseline asks for a CSV block with a typed header from Frictionless. Models write CSV and YAML well: StructEval CSV scores reached 100 (Report: "Fenced code blocks appear cleanly in plain Markdown tools"). JSON Schema-constrained output works only for JSON-shaped data (Note 05 §1). Excel type guesses corrupted gene names in about one-fifth of affected papers (Note 02).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Types in the info string, `csv quarter=string revenue=number` | ✅ | ⚠️ plain parsers drop it | ❌ long line, no titles | ⚠️ | ⚠️ needs a WS1 info-string grammar | ⚠️ |
| B. CSVY-style YAML preamble between `---` lines, then raw CSV | ✅ | ✅ | ⚠️ two syntaxes, no JSON Schema for the body | ✅ | ✅ | ✅ |
| C. Header-row suffixes, `revenue:number` | ✅ | ✅ | ✅ compact | ⚠️ no titles, formats or categories | ✅ | ⚠️ odd column names in CSV tools |
| D. YAML body: `fields` map plus a `csv` literal block | ✅ | ✅ | ✅ one schema, same object inline in charts | ✅ | ✅ | ✅ |

**Decision.** Option D. The block name is `dataset`. The body has `title` (required), `description`, `source`, `display` (`table` or `none`), `fields` (required) and `csv` (required). Each `fields` entry is a type name, or an object with `type`, `title`, `description`, `numberFormat` and `categories`.

The CSV header row sets the column order. The `fields` keys MUST equal the header names. A chart can hold the same `{fields, csv}` object inline.

Rules for `display: none`: at least one chart MUST use the dataset, and a chart MUST use each column. Each chart that uses it gives "Show source data". Thus the reader can reach each value that an agent reads.

**Consequences.** Positive: one JSON Schema covers the whole body, and the same object serves tables, charts and inline data. Negative: names appear twice. The validator reports each mismatch with the list of names.

**Confidence** Medium. **Reversibility** Hard. **Change it if** E2 shows more than 2% field-header mismatches after one validator round.

### CMP-07: Use one strict CSV dialect and nine Frictionless v2 types

**Context.** RFC 4180 is informational and has no types (Note 02). Frictionless Table Schema v2 is from June 2024. I tested frictionless-py 5.21.0 with default formats. It accepted `007` as the integer 7, and it accepted `NaN`, `+5`, `TRUE`, `1`, `2026-3-1` and datetimes with no offset. It rejected `1,200`, `12%`, `yes` and `01/03/2026`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Frictionless default formats, as frictionless-py reads them | ✅ | ✅ | ⚠️ `007` becomes 7 | ⚠️ | ⚠️ lenient parsers differ | ✅ |
| B. One strict lexical form per type, a subset of what Frictionless accepts | ✅ | ✅ | ✅ errors, not guesses | ✅ | ✅ small grammars | ✅ |
| C. Locale formats such as `1.200,5` | ⚠️ | ✅ | ❌ ambiguous | ⚠️ | ❌ | ⚠️ |

**Decision.** Option B. Dialect:

- RFC 4180 records, comma delimiter, double-quote quotes, `""` for a quote inside quotes.
- The first record is the header. Each record has the same number of fields as the header. No blank records and no comment lines.
- Quoted fields can hold commas, quotes and line breaks. The parser removes spaces and tabs at both ends of an unquoted field.
- An empty field is the only absent value. A string column has no separate empty string.
- Header names: 1–64 characters, unique, no control characters. They SHOULD match `^[A-Za-z_][A-Za-z0-9_]*$`.

| Type | Lexical form |
|---|---|
| `string` | Any text |
| `number` | `-?(0\|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?`, finite. No `+`, leading zeros, group separators, `%`, currency signs, `NaN` or `INF` |
| `integer` | `-?(0\|[1-9][0-9]*)`, within ±9,007,199,254,740,991 |
| `boolean` | `true` or `false` |
| `date` | `YYYY-MM-DD`, a valid calendar date |
| `datetime` | `YYYY-MM-DDThh:mm:ss`, optional fraction of 1–9 digits, then `Z` or `±hh:mm` |
| `time` | `hh:mm:ss`, optional fraction, 24-hour clock |
| `year` | `YYYY` |
| `yearmonth` | `YYYY-MM` |

Not in v1: `object`, `array`, `list`, `duration`, `geopoint`, `geojson` and `any`.

Hard limits for each dataset:

- 512 KiB of CSV text (524,288 bytes, the GitHub CSV limit);
- 10,000 records and 64 columns;
- 2,000 characters for each field;
- 100 values in `categories`.

Display: tables show values as written. `numberFormat` changes only numbers, with group separators in the document language. A `percent` style multiplies by 100. The validator warns when a percent column holds values above 1.5.

**Consequences.** Positive: each Tavola value is valid Frictionless with default formats, and `007` must be a string. Negative: agents must write ISO dates and bare numbers.

**Confidence** High. **Reversibility** Hard. **Change it if** E2 shows that agents write locale numbers in more than 5% of tasks after one repair round.

### CMP-08: Show each dataset as a sortable table with host hover detail

**Context.** The WAI-ARIA sortable table pattern uses buttons in headers and `aria-sort` (Note 02). AG Grid injects styles at run time, and Tabulator and DataTables have HTML formatter paths (Note 02).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Small host table component on the APG pattern | ✅ text cells only | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. Third-party grid (AG Grid, Tabulator) | ⚠️ HTML and style injection | ✅ | ✅ | ✅ | ⚠️ 103–451 KB gzip | ⚠️ |

**Decision.** Option A, with these rules:

- Caption: `title`, then `description`, then "Source: …".
- Sort: each header is a button. One press sorts ascending, the next descending, the next restores file order. Sort numbers by value, dates by time, booleans `false` first, `categories` by their list order, and other strings with `Intl.Collator` in the document language. Absent values always go last. The sort is stable.
- Alignment: `number` and `integer` columns align right with tabular figures. All other columns align left.
- Hover and focus: a header shows its description, type and title. A cell shows the first column value of its row and the column title, for example "Q1 · APAC — Revenue (AUD m): 120.0".
- Length: the doc view shows 25 rows, then "Show all 1,234 rows". WS3 sets deck limits.
- Copy: "Copy as CSV" writes the canonical CSV.

**Consequences.** Positive: no third-party grid and no HTML cells. Negative: Tavola maintains its own table component in each viewer.

**Confidence** High. **Reversibility** Easy. **Change it if** readers need filters (later).

### CMP-09: Keep GFM pipe tables for display only

**Context.** GFM pipe tables have no types, and people write values such as `$1,200` and `12%` in them (Note 02). A chart that reads them must guess types, which this design forbids. GitHub shows them as static tables.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Display only; validator offers a conversion | ✅ | ✅ same as GitHub | ✅ one data path | ⚠️ no sort on GFM tables | ✅ | ✅ |
| B. Chart data with types declared in the chart | ✅ | ✅ | ⚠️ two data paths, needs table ids | ✅ | ⚠️ | ⚠️ |
| C. Chart data with type inference | ⚠️ | ✅ | ❌ guesses | ✅ | ⚠️ | ❌ |

**Decision.** Option A. A chart cannot use a GFM table as data in v1. GFM tables stay static. The validator gives an assisted fix that converts a GFM table to a `dataset` block. It proposes types, and the author or agent must confirm them.

**Consequences.** Positive: one typed path for data. Negative: an author who wants a sortable table must convert it.

**Confidence** Medium. **Reversibility** Easy. **Change it if** authors ask for sortable GFM tables often. Then add text-only sort with numeric collation.

### CMP-10: Let several charts use one dataset by id

**Context.** Vega-Lite named `datasets` let several views share data (Note 02). Agents make arithmetic errors, so totals that a viewer computes are more reliable than totals that an agent copies. One dataset can feed charts, a table, search and exports (Report: "Use one typed dataset block for charts, tables, search and exports").

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Reference by id in the same file; host aggregates and folds | ✅ | ✅ | ✅ no copied totals | ✅ | ✅ | ✅ |
| B. One dataset for each chart | ✅ | ✅ | ⚠️ copies drift | ⚠️ longer files | ✅ | ✅ |
| C. References across files | ❌ fetches other files | ⚠️ | ⚠️ | ✅ | ⚠️ | ⚠️ |

**Decision.** Option A. `data: sales-2026` names a `dataset` block anywhere in the same file. Each chart picks columns, a `y` list or `series`, and an `aggregate`. A filter on field values (a map from a column to allowed values) comes in v1.1, as a top-level field. No references across files.

**Consequences.** Positive: one source of numbers for all views. Negative: a chart is not readable alone in a plain Markdown tool. It names its dataset by id.

**Confidence** High. **Reversibility** Hard. **Change it if** E1 shows that agents mismatch ids often.

### CMP-11: Accept a Tavola-defined Mermaid subset

**Context.** GitHub and GitLab draw ```` ```mermaid ```` blocks, so they stay useful in plain tools (Report: "Use Mermaid for diagrams only in a sandbox with a pinned version"). Mermaid had nine advisories in 2026, in `classDef`, KaTeX labels, architecture `iconText`, and Gantt, XY and radar loops (Note 02). Mermaid says that `architecture-beta` "may still change in a backwards-incompatible way". In my local test, Mermaid 12.4.1 and 11.17 both parsed `click` lines and `%%{init}%%` directives. So Tavola must reject them before Mermaid sees the text. The test also showed that both versions parse the subset examples, including `subgraph`, `direction` in a group, `[(…)]` and `@{ shape: das }`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Tavola subset grammar (flowchart, sequence), parsed natively; Mermaid only draws | ✅ small surface | ✅ GitHub draws it | ✅ precise errors and outline | ✅ | ⚠️ three parsers | ✅ |
| B. Any Mermaid text, checked by Mermaid's parser | ❌ full surface | ✅ | ⚠️ JavaScript only | ✅ | ⚠️ JS runtime in Go and Python | ⚠️ |
| C. Add `architecture-beta` | ❌ `iconText` XSS history | ✅ | ⚠️ unstable | ✅ icons | ✅ | ❌ beta syntax |
| D. D2 with TALA, dagre or ELK | ⚠️ not assessed; icons and links | ❌ GitHub shows code | ❌ no agent data | ✅ good layouts | ⚠️ 4.9 MB gzip Wasm | ❌ pre-1.0 |

**D2 desk check.** D2 v0.9.0 notes say "TALA is now open source and bundled with D2, including the JavaScript/WASM package" ([D2 releases](https://github.com/terrastruct/d2/releases)). The repository at commit `d4eb674` (10 December 2026) keeps TALA in `d2layouts/d2talalayout/`. Its README says that TALA "does not carry a separate primary license in D2" and that D2's licence covers it. That licence is MPL-2.0.

The old TALA repository, which described "a paid layout engine" with a watermark, became an archive on 7 September 2026 ([TALA](https://github.com/terrastruct/TALA)). Thus Tavola can embed D2 0.9.0 or later with TALA under MPL-2.0, with file-level copyleft. D2 with dagre or ELK gives no layout gain over Mermaid with the same engines. D2 had four releases from 7 September to 9 December 2026, and 0.11.0 brought "major TALA layout and routing upgrades". It has no agent benchmark (Note 02).

So D2 is not a credible v1 choice. Reassess it at 1.0, as a candidate `d2` block with no icons, links, imports or Markdown labels.

**Decision.** Option A. The v1 subset:

| Part | Accepted | Rejected |
|---|---|---|
| Header | Optional front matter with only `id` (depends on WS1) | Front matter `config`, `title` and other keys; `%%{…}%%` directives |
| Keywords | `flowchart` (`graph` as an alias; canonical `flowchart`) with `TB`, `TD`, `BT`, `LR`, `RL`; `sequenceDiagram` | All other diagram types, for example `architecture-beta`, `C4Context`, `block`, `pie`, `xychart` |
| Both | `accTitle:` (required), `accDescr:` or `accDescr { … }` (required), `%%` comments | KaTeX `$$`, Markdown strings, HTML except `<br>` |
| Flowchart | Node shapes `[ ]`, `( )`, `([ ])`, `[[ ]]`, `[( )]`, `(( ))`, `> ]`, `{ }`, `{{ }}`, `[/ /]`, `[\ \]`; `@{ shape: …, label: "…" }` with `rect`, `rounded`, `stadium`, `subproc`, `cyl`, `circle`, `diam`, `hex`, `doc`, `docs`, `das`, `lin-cyl`; edges `-->`, `---`, `-.->`, `==>`, `--o`, `--x`, `<-->` with labels; `A & B --> C`; `subgraph id ["Title"]` … `end`, nested at most 3 deep; `direction` in a group | `click`, `href`, `call`, `style`, `classDef`, `class`, `linkStyle`, `:::`, icons, `img`, `animate`, edge ids |
| Sequence | `participant`, `actor`, `as`; `box Label` … `end` with no colour; arrows `->`, `-->`, `->>`, `-->>`, `-x`, `--x`, `-)`, `--)`, `<<->>`; `+` and `-`; `activate`, `deactivate`; `Note left of`, `right of`, `over`; `autonumber`; `loop`, `alt`, `else`, `opt`, `par`, `and`, `critical`, `option`, `break`, `end`; `create`, `destroy` | `link`, `links`, `properties`, `details`, `rect`, box colours, participant `@{…}` types |

Hard limits: 20,000 characters, 150 nodes, 300 edges, 30 groups, 20 participants, 300 messages and 200 characters for each label. The validator warns above 30 nodes or 40 messages, because the diagram will not fit one slide. Candidates for v1.1: `stateDiagram-v2`, `erDiagram` and `classDiagram`.

**Consequences.** Positive: GitHub still draws each valid Tavola diagram. Go and Python validators need no browser. The parser gives the outline for CMP-13 and CMP-18. Negative: Tavola maintains a grammar in three languages. Some Mermaid diagrams on GitHub become placeholders in Tavola viewers.

**Confidence** Medium. **Reversibility** Easy. **Change it if** E3 shows that fewer than 70% of public flowchart and sequence diagrams pass the subset.

### CMP-12: Draw Mermaid with a locked configuration, a pinned version and a theme map

**Context.** Mermaid 12.0.0 made ELK the default layout. It warned that old diagrams "will re-lay out and recolour". Its theme engine accepts only hex colours in the `base` theme (Note 02). The `secure` key list blocks directive changes to listed keys (Note 02).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Host-only configuration, exact reference pin, structural conformance | ✅ | ✅ | ✅ | ✅ themed | ✅ | ✅ |
| B. Latest Mermaid, library defaults | ⚠️ | ✅ | ✅ | ⚠️ layouts change | ✅ | ❌ |
| C. Pixel-identical pin for each format version | ✅ | ✅ | ✅ | ✅ | ⚠️ | ⚠️ blocks security patches |

**Decision.** Option A. The host passes this configuration to `mermaid.initialize`. Nothing in the document can change it:

```js
{
  startOnLoad: false, securityLevel: 'strict', htmlLabels: false, flowchart: { htmlLabels: false },
  maxTextSize: 20000, maxEdges: 300, suppressErrorRendering: true,
  deterministicIds: true, deterministicIDSeed: '<block id or index>',
  theme: 'base', themeVariables: { /* from the theme map below */ }, look: 'classic', layout: 'elk',
  secure: ['secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'maxEdges', 'suppressErrorRendering',
           'htmlLabels', 'flowchart', 'sequence', 'theme', 'themeVariables', 'themeCSS', 'look', 'layout', 'darkMode', 'fontFamily']
}
```

WS4 decides the isolation (an opaque-origin frame or a worker) and can use `securityLevel: 'sandbox'`.

Version policy:

- Tavola 1.0 names Mermaid 12.4.1 as the reference renderer.
- A viewer can use any 12.x release from 12.4.1 that passes the diagram suite. It MUST apply Mermaid security releases.
- The suite checks structure: nodes, edges, groups, labels and message order. It does not check pixels.
- A Tavola minor version can move to a new Mermaid major only after the suite passes on the new major.
- CI parses each valid subset example with the pinned Mermaid.

Theme map. WS3 owns the tokens. The Office slot is in brackets. **[Changed: 8 colour groups and the VIE-10 roles (C26).]**

| Mermaid variable | Theme role |
|---|---|
| `background`, `edgeLabelBackground`, `tertiaryColor` | background (lt1) |
| `primaryColor`, `actorBkg`, `noteBkgColor`, `clusterBkg` | surface (lt2) |
| `primaryTextColor`, `actorTextColor`, `signalColor`, `signalTextColor`, `noteTextColor`, `titleColor` | text (dk1) |
| `primaryBorderColor`, `actorBorder` | accent1 |
| `lineColor`, `clusterBorder` | line (dk2) |
| `secondaryColor` | accent2 |
| `fontFamily` | body font (minor font) |
| `darkMode` | `true` when the theme mode is dark |

**Consequences.** Positive: diagrams take the brand colours, and no file can change the security keys. Negative: a Mermaid update can move nodes. The suite accepts this.

**Confidence** High. **Reversibility** Easy. **Change it if** ELK gives worse grouped layouts than dagre in E3. Then pin `layout: 'dagre'`.

### CMP-13: Use the source and a generated outline as the diagram fallback

**Context.** GitHub clients without JavaScript "will see the original Markdown code" (Note 02). Mermaid writes `accTitle` and `accDescr` into SVG `<title>` and `<desc>`, as my test confirmed. W3C asks for a short and a long description for complex images (Note 02). An author SVG next to the source can show readers a picture that differs from the text that agents read.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Source text plus an outline from the subset parser | ✅ | ✅ | ✅ text matches the picture | ✅ | ✅ | ✅ |
| B. Author pre-rendered SVG asset | ❌ SVG sanitising, picture can differ | ⚠️ | ❌ two truths | ✅ | ⚠️ | ⚠️ |
| C. Source text only | ✅ | ✅ | ✅ | ⚠️ weak for screen readers | ✅ | ✅ |

**Decision.** Option A. Without a Mermaid renderer, a viewer shows the placeholder with `accTitle`, `accDescr`, the outline and the source. The outline is the long text alternative:

- Flowchart: one line for each group with its node labels, then one line for each edge, `Web app → API gateway: HTTPS`.
- Sequence: one numbered line for each message, `1. Browser → API: Submit cart`, and `Note:` lines.

Exports can hold an SVG or PNG that the export tool draws (WS3). Authors cannot supply one in v1.

**Consequences.** Positive: native and terminal viewers get a full text form. Negative: no picture where Mermaid cannot run.

**Confidence** High. **Reversibility** Easy. **Change it if** WS4 defines a safe SVG profile and a check that the SVG matches the source.

### CMP-14: Define the extension contract as a zero-import WIT world

**Context.** Wasmtime gives a module no access that the host does not grant. Shopify Functions run with budgets of about 11 million instructions (Report: "Run extensions as WebAssembly with no imports"). Figma moved to QuickJS in Wasm after Realms escapes (Note 04 §3). WIT has no recursive types, so a tree or a JSON value cannot be a WIT type.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Zero imports; one `render` export; body as canonical JSON; flat scene | ✅ | ✅ | ✅ typed errors | ✅ | ✅ | ✅ |
| B. One pure import, `measure-text` | ⚠️ an import to audit | ✅ | ✅ | ✅ better text fit | ✅ | ⚠️ |
| C. JavaScript in a sandboxed frame | ❌ WebRTC and navigation leaks | ✅ | ✅ | ✅ | ✅ | ⚠️ |

**Decision.** Option A. §5.5 gives the WIT world and TypeScript types.

- Input: the Tavola format version, the block name, the exact body text and the body as canonical JSON. The input also holds the resolved datasets that the body names, the theme and the view.
- The host passes only datasets at paths that the catalogue entry lists, for example `/data`.
- Theme: 10 colour roles, three font roles with font metrics (advance widths for U+0020–U+007E), the base font size and the mode. Extensions estimate text width from the metrics. The host clips text at `max-width`.
- View: `doc`, `deck`, `print` or `thumbnail`; width and height in CSS pixels; the document locale.
- Output: a scene (CMP-15), an accessible output and optional index text. The accessible output has a title, a description and at least one table or outline.
- Error: a code (`invalid-body`, `missing-field`, `wrong-type`, `unknown-dataset`, `unsupported-version`, `limit-exceeded`, `internal`), a message of at most 500 characters, a JSON Pointer `path` and a `hint`. The validator turns it into a diagnostic (WS5 format).
- The same input MUST give the same output bytes. The validator calls `render` with the `thumbnail` view to check a block.
- Extension body schemas MUST have top-level `title` and `description` strings. They SHOULD use `data` for a dataset reference.

WS4 owns the runtime, fuel, memory and time limits. WS6 owns names, pins and distribution.

**Consequences.** Positive: an extension cannot reach the network, the clock or other blocks. Negative: text layout from metrics is approximate.

**Confidence** High. **Reversibility** Hard. **Change it if** E6 shows that labels overflow in more than 5% of test scenes. Then add `measure-text` as one pure import.

### CMP-15: Use one inert scene format for charts and extensions

**Context.** An inert scene is a list of shapes and text with no code (Report: "Run extensions as WebAssembly with no imports"). A restricted SVG subset needs URL and CSS removal, and DOMPurify had 27 advisories in 2026 (Note 02). The local Vega test showed that the scene graph holds positions, angles, fills and row keys.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Typed scene: six primitives, structured paths, colour roles, keys and details | ✅ nothing to sanitise | ✅ | ✅ | ✅ host interactions | ✅ one renderer, also for PDF | ✅ |
| B. Restricted SVG string | ⚠️ parser and sanitiser | ✅ | ✅ | ✅ | ⚠️ | ⚠️ |

**Decision.** Option A, "Tavola scene 1.0":

| Element | Content |
|---|---|
| Nodes | `group`, `rect`, `circle`, `line`, `path`, `text`, in a flat list. `parent` is the index of an earlier group, so the list is always a tree. |
| Paths | Structured commands: `move-to`, `line-to`, `cubic-to`, `quad-to`, `arc-to`, `close`. No path strings. |
| Paint | `none`, a colour role (`text`, `background`, `surface`, `line`, `accent1`–`accent6`), or RGBA. No gradients, images, fonts, filters, CSS or URLs. **[Changed: 8 colour groups and the VIE-10 roles (C26).]** |
| Stroke | Paint, width 0–20, dash pattern of up to 4 numbers |
| Text | Content up to 500 characters; font role; size 6–96 px; weight; anchor; baseline; angle −90° to 90°; optional `max-width` |
| Interaction | `key` (data key), `detail` (index into `details`), `focus-order` |
| Accessibility | `role`: `none`, `object` (groups) or `symbol` (data marks). The root is a `graphics-document`. |
| Caps | 10,000 nodes, 200,000 path commands, 100,000 text characters, coordinates within ±100,000, finite numbers only |

The host validates the scene, draws it as SVG through trusted code, and adds the CMP-05 interactions from `key`, `detail` and `focus-order`. Links are not in the scene in v1.

**Consequences.** Positive: charts and extensions share one display path, one interaction model and one PDF path. Negative: the core chart needs a converter from the Vega scene graph (E4).

**Confidence** Medium. **Reversibility** Hard. **Change it if** E4 shows that the converter loses marks or labels.

### CMP-16: Show a placeholder with author content for each block that cannot display

**Context.** Adaptive Cards drop unknown elements, Notion returns an `unsupported` block, and Tiptap drops content (Report: "Use glTF-style versions and a three-level fallback").

**A2UI desk check.** The A2UI 1.0 specification has no rule for an unknown component type. It says only that renderers "should handle missing references gracefully by rendering placeholders" ([A2UI 1.0](https://a2ui.org/specification/v1.0-a2ui/)). In the reference code (`google/A2UI`, commit `0cad6bc`, 10 December 2026), the resolver makes an `unknown-type` placeholder node and sends `UNKNOWN_COMPONENT_TYPE`. Then the web renderer draws nothing and logs a warning (`render-a2ui-node.ts`).

The Angular renderer also draws nothing. Conformance feature F-RND-17 asks only for "placeholder node rendering … without crashing". The agent SDKs reject unknown types as validation errors before render.

So A2UI hides unknown content, because a live agent can repair it. A file has no agent present when a reader opens it, so an empty slot hides content.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Draw nothing (A2UI web renderer) | ✅ | ✅ | ❌ content lost | ❌ | ✅ | ⚠️ |
| B. Raw source as a code block | ✅ | ✅ | ✅ | ⚠️ hard to read | ✅ | ✅ |
| C. Placeholder: reason, title, description, data table, source | ✅ no component code runs | ✅ | ✅ | ✅ | ✅ | ✅ |

**Decision.** Option C. The host builds the placeholder from the source only. It never runs the component and never fetches anything.

1. Status line: "Chart could not be shown" plus one reason. The reasons are "This viewer has no component for `acme.waterfall`", "The block has an error: …" and "This viewer cannot draw diagrams". Two more are "This block needs Tavola 1.2" and "Your organisation's policy blocks this component".
2. Title and description: top-level `title` and `description` in YAML or JSON bodies; `accTitle` and `accDescr` in Mermaid; else the block name.
3. Data: a sortable table of up to 10 rows, then "Show all". The rows come from a top-level `data` string that names a dataset, or from an inline `{fields, csv}` object.
4. Mermaid: the outline, if the subset parser succeeds.
5. Source: a closed disclosure "Show source (acme.waterfall 1.2.0)" with the body as preformatted text.

The validator reports an error for each block that would show a placeholder, except for declared optional extensions (WS6).

**Consequences.** Positive: no reader loses the words or numbers of a block. Negative: each extension schema must follow the `title`, `description` and `data` convention.

**Confidence** High. **Reversibility** Hard. **Change it if** readers find the placeholder unclear in E5.

### CMP-17: Require text alternatives and limit colour use

**Context.** W3C asks for a short and a long description for charts and diagrams. WCAG 2.2 asks for 3:1 contrast for graphics (SC 1.4.11) and no colour-only meaning (SC 1.4.1, failure F13) (Note 02). Office themes have six accent colours (Note 03 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Required text fields, generated long descriptions, six colour groups, redundant channels | ✅ | ✅ | ✅ text for agents too | ✅ | ✅ | ✅ |
| B. Optional alt text, theme-only colour | ✅ | ✅ | ⚠️ | ❌ | ✅ | ⚠️ |

**Decision.** Option A.

| Need | Rule |
|---|---|
| Short alternative | Chart `title` and `description`; dataset `title` as `<caption>`; Mermaid `accTitle` and `accDescr`; extension `accessible.title` and `description`. All are required. |
| Long alternative | Chart: the resolved table ("Show data"). Diagram: the outline. Extension: `accessible.tables` or `outline`. |
| Colour groups | At most 6, from `accent1`–`accent6` in order **[Changed: 8 colour groups and the VIE-10 roles (C26).]** |
| Contrast | Each accent ≥ 3:1 against the background; chart text ≥ 4.5:1. WS3 and WS5 check the theme. |
| Boundaries | A 1 px stroke in the background colour between stack segments and slices |
| Not colour alone | A text legend for 2 or more groups; end labels on line series; a different shape for each scatter series (circle, square, triangle, diamond, cross, triangle-down); direct labels on pie and donut; legend order equals stack order |
| Structure | ARIA graphics roles; `aria-roledescription` such as "bar chart"; marks labelled with their detail text |
| Motion | No animation in v1 |

**Consequences.** Positive: each chart has a data table for screen readers, which PowerPoint charts lack (Note 03 §7). Negative: the six-group limit rejects some charts. **[Void: user decision U2; see README §2.3.]**

**Confidence** High. **Reversibility** Easy. **Change it if** E5 shows that readers cannot tell series apart.

### CMP-18: Derive index text from the block source by fixed rules

**Context.** Chunkers split at headings and need rich blocks to act as units with captions. Caption retrieval for charts was almost equal to a complex multimodal setup: 41.53% against 42.53% Recall@5 (Note 05 §3). Exact numbers need the data. Hidden text is a prompt-injection path (Note 04 §7).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Fixed rules on the source; index text visible to readers | ✅ no hidden text | ✅ | ✅ numbers and captions | ✅ | ✅ same in all languages | ✅ |
| B. Text from renderer output | ⚠️ | ✅ | ⚠️ depends on the viewer | ✅ | ❌ needs a renderer | ⚠️ |
| C. Raw source only | ✅ | ✅ | ⚠️ YAML noise | ✅ | ✅ | ✅ |

**Decision.** Option A. WS5 owns the search profile, chunks and context lines. Each block gives this text:

| Block | Index text |
|---|---|
| `chart` | Title; description; "Bar chart of Revenue (AUD m) by Quarter and Region"; if 50 points or fewer, one line for each point (`Q1, APAC: 120.0`), else first, last, minimum and maximum for each series; "Data: <dataset title>" |
| `dataset` | Title; description; "Source: …"; all rows as a GFM pipe table with column titles, values as written |
| `mermaid` | `accTitle`; `accDescr`; the outline |
| Extension | Accessible title, description, outline and tables, then `index-text` |
| Placeholder | Title, description and the raw body |

Each block gives at most 64 KiB of index text. The viewer shows extension `index-text` in the block's "Text" panel. Thus search sees nothing that a reader cannot see.

**Consequences.** Positive: two indexers give the same text, and numbers stay quotable. Negative: large datasets add large index entries.

**Confidence** Medium. **Reversibility** Easy. **Change it if** the WS5 retrieval test finds that summaries retrieve better than rows.

### CMP-19: Make the browser the primary display, with one render path for each component

**Context.** The user now requires that the format "must render in browsers easily and securely". The browser viewer is the main display surface, not an export. The renderer costs differ by up to 20 times (Note 02, gzip bytes on 10 December 2026). Vega-Lite 6.5.0 is 81,781 B, `vega-core` is 125,884 B and vega-interpreter 2.3.2 is 2,960 B. The full Mermaid 12.4.1 file is 1,659,473 B.

GitHub and GitLab keep Mermaid in a sandboxed iframe, and GitLab uses `sandbox="allow-scripts"` only (Note 02). Code with DOM access can leak through WebRTC and navigation, which CSP does not block (Note 04 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Each component has its own path: DOM tables, Vega in a worker to an inert scene, Mermaid in a sandboxed frame, lazy loads | ✅ no third-party code in the page | ✅ source unchanged | ✅ agents see no difference | ✅ fast first screen, page keyboard flow | ⚠️ a worker, a scene drawer and two frame types | ✅ scenes and frames are web standards |
| B. All visuals in sandboxed iframes, one for each block | ✅ each block is isolated | ✅ source unchanged | ✅ agents see no difference | ⚠️ frame cost, no shared interactions, weak keyboard flow | ⚠️ size messages for each frame | ✅ web standards |
| C. All renderers in the page, with `securityLevel: 'strict'` and CSP | ❌ Mermaid and Vega CVEs reach the page | ✅ source unchanged | ✅ agents see no difference | ✅ simple interactions | ✅ least code | ⚠️ safety depends on each upstream release |

**Decision.** Option A. The render contract for the browser:

| Component | Where the code runs | What the page gets | Interaction in the page | Load cost (gzip) |
|---|---|---|---|---|
| `dataset` | Viewer code in the page | A `<table>` that the host builds with `createElement` and `textContent` | Sort buttons with `aria-sort`; hover and focus detail | Part of the viewer core; target 15 KB for the CSV parser, table and sort |
| `chart` | Chart compiler and Vega in a dedicated worker with no DOM | A scene (CMP-15) as structured data | Host SVG built with `createElementNS`; detail, focus and "Show data" | `vega-core` + Vega-Lite + interpreter ≈ 210.6 KB, loaded once, on the first chart |
| `mermaid` | Mermaid in one sandboxed render frame for each document | An SVG string, shown in a display frame with no scripts | None in v1; "Show text" opens the outline in the page | Mermaid flowchart and sequence chunks from the ESM build; measure the target in E7 |
| Extension | Wasm in a dedicated worker (WS4) | A scene | As charts | The extension size, under 200 KB in E6 |
| Placeholder | Viewer code in the page | DOM text, a table and a `<pre>` | Sort, disclosure | Part of the viewer core |

Rules for the page:

- The host never uses `innerHTML`, `outerHTML` or `insertAdjacentHTML` for block content. WS4 can enforce this with Trusted Types.
- The host writes SVG elements only from the scene, with a fixed attribute allow-list. No `href`, `style`, `on*` or URL values reach the DOM.
- The page holds no Vega or Mermaid code. A renderer bug can corrupt only the data that the host validates.

Rules for Mermaid isolation:

1. One render frame for each document: `sandbox="allow-scripts"`, opaque origin, CSP `default-src 'none'; script-src` with the hash of the pinned Mermaid bundle, `style-src 'unsafe-inline'`.
2. The host sends each diagram text through `postMessage`, only after the subset check (CMP-11).
3. The frame returns an SVG string and its size. The host caps the string at 2 MB.
4. Each diagram shows in its own display frame: `sandbox=""` (no scripts), `srcdoc` with the SVG and the Mermaid `<style>`, CSP `default-src 'none'; style-src 'unsafe-inline'`.
5. The host sets the display frame size from the returned size. Nothing in a display frame runs.

Lazy loads:

- Before an engine loads, each block shows a frame of fixed size with its title, description and a "Show data" or "Show text" control. Thus the reader always has the content, and the page does not shift.
- The viewer loads the chart engine when the first chart comes within one viewport height of the visible area (`IntersectionObserver`, `rootMargin: 100%`). It loads Mermaid in the same way for the first diagram.
- The viewer draws at most 4 blocks at the same time. Print, PDF and deck preparation draw all blocks first.
- A document with no charts and no diagrams loads neither engine.
- A build step or a server can store the scene of each chart, because the scene is data. A browser that has the stored scene draws it with no Vega.

**Consequences.** Positive: the page runs only viewer code, so a Vega or Mermaid bug reaches a worker or a sandboxed frame, not the reader's page. A text-only document loads no engine. Negative: Mermaid diagrams have no in-page interaction in v1, and each diagram costs one display frame.

**Confidence** High. **Reversibility** Easy. **Change it if** E7 shows that 50 display frames make a page slower than 2 seconds to show its first screen on a mid-range phone.

## 5. Specification sketch

### 5.1 Catalogue entry

```ts
/** One entry for each component type. The catalogue is data. Viewers never fetch it. */
interface CatalogueEntry {
  name: string;                    // "chart", "dataset", "mermaid", or "acme.waterfall"
  version: string;                 // core: Tavola minor, e.g. "1.0"; extension: "1.2.0"
  status: "core" | "extension";
  body: { syntax: "yaml" | "mermaid-subset"; schema?: string; grammar?: string }; // schema: "urn:tavola:schema:1.0:chart"
  datasetRefs: string[];           // JSON Pointers to dataset ids, e.g. ["/data"]
  render: { output: "scene" | "table" | "mermaid"; interactions: Array<"detail" | "focus" | "show-data" | "sort"> };
  accessible: { name: string; description: string; long: "resolved-table" | "outline" | "extension" };
  index: string;                   // name of the CMP-18 rule
  fallback: { title: string; description: string; data?: string }; // JSON Pointers or Mermaid keywords
  limits: Record<string, number>;
  export: { html: "svg" | "table"; pdf: "vector" | "tagged-table"; pptx: "native-chart" | "native-table" | "picture" };  // [Void: pptx and html hints, user decisions U1 and U2]
  hints: string[];                 // ignorable presentation keys; empty in 1.0
}
```

Export hints for WS3: `bar` maps to a clustered, stacked or percent-stacked column or bar chart. `line` maps to line, `area` to stacked area and `scatter` to XY scatter. `pie` maps to pie and `donut` to doughnut. Colours follow `accent1`–`accent6`. `numberFormat` maps to an OOXML number format, for example `{style: percent, decimals: 1}` to `0.0%`. **[Void: user decision U2; see README §2.3.]**

### 5.2 JSON Schemas

The validator also applies the cross-field rules in CMP-02, CMP-03 and CMP-07. The schemas use `anyOf` and no `oneOf`, `not` or `if`, so WS5 can use them for structured outputs. **[Changed: one schema `$id` form, set at the M0 exit (C38); see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]**

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:tavola:schema:1.0:dataset",
  "title": "Tavola dataset block body, version 1.0",
  "type": "object",
  "additionalProperties": false,
  "required": ["title", "fields", "csv"],
  "properties": {
    "id": { "$ref": "#/$defs/id" },
    "title": { "type": "string", "minLength": 1, "maxLength": 120 },
    "description": { "type": "string", "minLength": 1, "maxLength": 500 },
    "source": { "$ref": "#/$defs/source" },
    "display": { "enum": ["table", "none"] },
    "fields": { "$ref": "#/$defs/fields" },
    "csv": { "$ref": "#/$defs/csv" },
    "hints": { "type": "object" }
  },
  "$defs": {
    "id": { "type": "string", "pattern": "^[a-z][a-z0-9-]{0,63}$" },
    "source": { "type": "string", "minLength": 1, "maxLength": 200 },
    "inline": {
      "type": "object",
      "additionalProperties": false,
      "required": ["fields", "csv"],
      "properties": {
        "source": { "$ref": "#/$defs/source" },
        "fields": { "$ref": "#/$defs/fields" },
        "csv": { "$ref": "#/$defs/csv" }
      }
    },
    "fields": {
      "type": "object",
      "minProperties": 1,
      "maxProperties": 64,
      "propertyNames": { "type": "string", "minLength": 1, "maxLength": 64 },
      "additionalProperties": { "anyOf": [ { "$ref": "#/$defs/type" }, { "$ref": "#/$defs/field" } ] }
    },
    "type": { "enum": ["string", "number", "integer", "boolean", "date", "datetime", "time", "year", "yearmonth"] },
    "field": {
      "type": "object",
      "additionalProperties": false,
      "required": ["type"],
      "properties": {
        "type": { "$ref": "#/$defs/type" },
        "title": { "type": "string", "minLength": 1, "maxLength": 80 },
        "description": { "type": "string", "minLength": 1, "maxLength": 300 },
        "numberFormat": { "$ref": "#/$defs/numberFormat" },
        "categories": {
          "type": "array", "minItems": 1, "maxItems": 100, "uniqueItems": true,
          "items": { "type": "string", "minLength": 1, "maxLength": 200 }
        }
      }
    },
    "numberFormat": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "style": { "enum": ["number", "percent", "currency"] },
        "decimals": { "type": "integer", "minimum": 0, "maximum": 6 },
        "currency": { "type": "string", "pattern": "^[A-Z]{3}$" }
      }
    },
    "csv": { "type": "string", "minLength": 1, "maxLength": 524288 }
  }
}
```

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:tavola:schema:1.0:chart",
  "title": "Tavola chart block body, version 1.0",
  "type": "object",
  "additionalProperties": false,
  "required": ["type", "title", "description", "data", "x"],
  "properties": {
    "id": { "$ref": "urn:tavola:schema:1.0:dataset#/$defs/id" },
    "type": { "enum": ["bar", "line", "area", "scatter", "pie", "donut"] },
    "title": { "type": "string", "minLength": 1, "maxLength": 120 },
    "description": { "type": "string", "minLength": 1, "maxLength": 500 },
    "data": {
      "anyOf": [
        { "$ref": "urn:tavola:schema:1.0:dataset#/$defs/id" },
        { "$ref": "urn:tavola:schema:1.0:dataset#/$defs/inline" }
      ]
    },
    "x": { "$ref": "#/$defs/column" },
    "y": {
      "anyOf": [
        { "$ref": "#/$defs/column" },
        { "type": "array", "minItems": 1, "maxItems": 6, "uniqueItems": true, "items": { "$ref": "#/$defs/column" } }
      ]
    },
    "series": { "$ref": "#/$defs/column" },
    "aggregate": { "enum": ["sum", "mean", "median", "min", "max", "count"] },
    "stack": { "enum": [true, false, "percent"] },
    "horizontal": { "type": "boolean" },
    "sort": { "enum": ["data", "ascending", "descending"] },
    "xTitle": { "type": "string", "minLength": 1, "maxLength": 80 },
    "yTitle": { "type": "string", "minLength": 1, "maxLength": 80 },
    "numberFormat": { "$ref": "urn:tavola:schema:1.0:dataset#/$defs/numberFormat" },
    "labels": { "type": "boolean" },
    "zero": { "type": "boolean" },
    "hints": { "type": "object" }
  },
  "$defs": {
    "column": { "type": "string", "minLength": 1, "maxLength": 64 }
  }
}
```

Validator checks that the schemas cannot express (WS5 assigns rule ids):

- column exists; column type allowed for the chart type; `fields` keys equal the header;
- record width; lexical form for each cell; size limits;
- duplicate `x` and `series` without `aggregate`; colour groups ≤ 6; pie values ≥ 0; percent values above 1.5;
- dataset id exists; hidden dataset used;
- Mermaid subset grammar; `accTitle` and `accDescr` present.

### 5.3 Examples

A dataset block. It shows as a sortable table.

````markdown
```dataset
id: sales-2026
title: Revenue by quarter and region, 2026
description: Unaudited revenue from the monthly management accounts.
source: ACME Ltd management accounts, December 2026
fields:
  quarter: string
  region: {type: string, title: Region, categories: [APAC, EMEA, Americas]}
  revenue: {type: number, title: Revenue (AUD m), numberFormat: {decimals: 1}}
  deals: {type: integer, title: Closed deals}
csv: |
  quarter,region,revenue,deals
  Q1,APAC,120.0,14
  Q1,EMEA,95.5,11
  Q1,Americas,80.0,9
  Q2,APAC,135.2,16
  Q2,EMEA,99.0,12
  Q2,Americas,88.4,10
  Q3,APAC,150.7,18
  Q3,EMEA,104.3,12
  Q3,Americas,91.0,11
  Q4,APAC,171.0,21
  Q4,EMEA,110.6,13
  Q4,Americas,97.9,12
```
````

Two chart blocks that use the same dataset. The second chart aggregates in the host.

````markdown
```chart
id: revenue-by-region
type: bar
title: Revenue by quarter and region, 2026
description: Revenue grew in every region, and APAC grew fastest, from 120.0 to 171.0 AUD million.
data: sales-2026
x: quarter
y: revenue
series: region
stack: true
yTitle: Revenue (AUD m)
```

```chart
id: deals-total
type: line
title: Closed deals by quarter, 2026
description: Closed deals rose from 34 in Q1 to 46 in Q4.
data: sales-2026
x: quarter
y: deals
aggregate: sum
yTitle: Closed deals (all regions)
```
````

A donut chart with inline data.

````markdown
```chart
id: revenue-mix
type: donut
title: Revenue mix, Q4 2026
description: Cloud subscriptions gave more than half of Q4 revenue.
data:
  fields:
    stream: string
    share: {type: number, title: Revenue (AUD m)}
  csv: |
    stream,share
    Cloud subscriptions,205.1
    Licences,111.6
    Services,62.8
x: stream
y: share
sort: descending
```
````

A diagram block. The front matter `id` depends on the WS1 id decision.

````markdown
```mermaid
---
id: order-platform
---
flowchart LR
  accTitle: Order platform architecture
  accDescr: The web app calls the API gateway, which routes to two services that share one database.
  subgraph edge["Public edge"]
    web["Web app"]
    gw["API gateway"]
  end
  subgraph core["Core services"]
    direction TB
    orders["Order service"]
    billing["Billing service"]
  end
  db[("Orders database")]
  queue@{ shape: das, label: "Event queue" }
  web -->|HTTPS| gw
  gw --> orders
  gw --> billing
  orders --> db
  billing --> db
  orders -.->|order events| queue
```
````

The outline that the subset parser makes from this diagram:

```text
Group Public edge: Web app, API gateway
Group Core services: Order service, Billing service
Web app → API gateway: HTTPS
API gateway → Order service
API gateway → Billing service
Order service → Orders database
Billing service → Orders database
Order service → Event queue: order events
```

An extension block. The `title`, `description` and `data` keys let any viewer build the placeholder.

````markdown
```acme.waterfall
title: Profit bridge, 2025 to 2026
description: Higher APAC revenue added 51.0 AUD million to profit, and higher costs removed 18.4.
data: bridge-2026
start: 2025 profit
end: 2026 profit
```
````

### 5.4 Mermaid subset grammar (sketch)

```ebnf
diagram      = [ front-matter ] , ( flowchart | sequence ) ;
front-matter = "---" , NL , "id:" , SP , block-id , NL , "---" , NL ;
flowchart    = ( "flowchart" | "graph" ) , SP , direction , NL , { fc-stmt } ;
direction    = "TB" | "TD" | "BT" | "LR" | "RL" ;
fc-stmt      = acc-stmt | comment | node-stmt | edge-stmt | subgraph | "direction" , SP , direction , NL ;
subgraph     = "subgraph" , SP , id , [ label-brackets ] , NL , { fc-stmt } , "end" , NL ;   (* depth <= 3 *)
node-stmt    = node , NL ;
node         = id , [ shape-text | "@{" , "shape:" , shape-name , "," , "label:" , quoted , "}" ] ;
edge-stmt    = node-group , { edge , [ "|" , text , "|" ] , node-group } , NL ;
node-group   = node , { "&" , node } ;
edge         = "-->" | "---" | "-.->" | "-.-" | "==>" | "===" | "--o" | "--x" | "<-->" ;
sequence     = "sequenceDiagram" , NL , { sq-stmt } ;
sq-stmt      = acc-stmt | comment | participant | box | message | note | activation
             | "autonumber" , NL | block-stmt ;
acc-stmt     = "accTitle:" , text , NL | "accDescr:" , text , NL | "accDescr" , "{" , text , "}" ;
comment      = "%%" , text-not-starting-with-brace , NL ;
text         = { char - ( "<" | "$" | "`" ) | "<br>" | "<br/>" | entity } ;
```

The full grammar, with each shape form, arrow and block keyword from the CMP-11 table, goes into the conformance suite.

### 5.5 Extension contract (WIT)

```wit
package tavola:component@1.0.0;

interface types {
  enum color-role { text, background, surface, line, accent1, accent2, accent3, accent4, accent5, accent6 }  // [Changed: VIE-10 roles (C26)]
  record rgba { r: u8, g: u8, b: u8, a: u8 }
  variant paint { none, role(color-role), color(rgba) }

  enum font-role { body, heading, mono }
  record font-metrics {
    font: font-role, units-per-em: u16, ascent: s16, descent: s16,
    default-advance: u16, advances: list<u16>,   // U+0020..U+007E, 95 values
  }
  enum color-scheme { light, dark }
  record theme { scheme: color-scheme, colors: list<tuple<color-role, rgba>>, fonts: list<font-metrics>, base-size: f32 }
  enum view-kind { doc, deck, print, thumbnail }
  record view { kind: view-kind, width: f32, height: f32, locale: string }

  enum field-type { %string, number, integer, boolean, date, datetime, time, year, yearmonth }
  variant cell { absent, text(string), number(f64), integer(s64), boolean(bool), temporal(string) }
  record column { name: string, title: string, kind: field-type }
  record table { id: string, title: string, columns: list<column>, rows: list<list<cell>> }

  record render-input {
    format-version: string,     // "1.0"
    block-name: string,         // "acme.waterfall"
    body-source: string,        // exact body text
    body-json: option<string>,  // canonical JSON of a YAML or JSON body
    datasets: list<table>,      // only datasets at the catalogue's datasetRefs
    theme: theme,
    view: view,
  }

  record point { x: f32, y: f32 }
  record arc { rx: f32, ry: f32, rotation: f32, large: bool, sweep: bool, to: point }
  variant path-command { move-to(point), line-to(point), cubic-to(tuple<point, point, point>),
                         quad-to(tuple<point, point>), arc-to(arc), close }
  record rect-shape { x: f32, y: f32, width: f32, height: f32, radius: f32 }
  record circle-shape { cx: f32, cy: f32, r: f32 }
  record line-shape { x1: f32, y1: f32, x2: f32, y2: f32 }
  enum text-anchor { start, middle, end }
  enum text-baseline { top, middle, alphabetic, bottom }
  enum font-weight { regular, semibold, bold }
  record text-shape {
    x: f32, y: f32, content: string, font: font-role, size: f32, weight: font-weight,
    anchor: text-anchor, baseline: text-baseline, angle: f32, max-width: option<f32>,
  }
  variant shape { group, rect(rect-shape), circle(circle-shape), line(line-shape),
                  path(list<path-command>), text(text-shape) }
  record stroke { paint: paint, width: f32, dash: list<f32> }
  enum node-role { none, object, symbol }
  record node {
    parent: option<u32>,        // index of an earlier group node
    shape: shape, fill: paint, stroke: option<stroke>, opacity: f32,
    translate: option<point>,   // groups only
    clip: option<rect-shape>,   // groups only
    role: node-role,
    key: option<string>,        // data key, for example "r12"
    detail: option<u32>,        // index into scene.details
    focus-order: option<u32>,
  }
  record detail-line { label: string, value: string }
  record detail { title: string, lines: list<detail-line> }
  record scene { width: f32, height: f32, nodes: list<node>, details: list<detail> }

  record outline-item { level: u8, text: string }
  record accessible { title: string, description: string, tables: list<table>, outline: list<outline-item> }
  record render-output { scene: scene, accessible: accessible, index-text: option<string> }

  enum error-code { invalid-body, missing-field, wrong-type, unknown-dataset, unsupported-version, limit-exceeded, internal }
  record render-error { code: error-code, message: string, path: option<string>, hint: option<string> }
}

world component {
  use types.{render-input, render-output, render-error};
  export render: func(input: render-input) -> result<render-output, render-error>;
}
```

The world has no `import` lines, so the component has zero imports. The host types in TypeScript follow the WIT names, for example:

```ts
type Paint = { kind: "none" } | { kind: "role"; role: ColorRole } | { kind: "color"; rgba: [number, number, number, number] };
interface SceneNode {
  parent?: number; shape: Shape; fill: Paint; stroke?: Stroke; opacity: number;
  translate?: Point; clip?: Rect; role: "none" | "object" | "symbol";
  key?: string; detail?: number; focusOrder?: number;
}
interface RenderOutput { scene: Scene; accessible: Accessible; indexText?: string }
interface RenderError {
  code: "invalid-body" | "missing-field" | "wrong-type" | "unknown-dataset" | "unsupported-version" | "limit-exceeded" | "internal";
  message: string; path?: string; hint?: string;
}
```

A minimal scene with one keyed bar:

```json
{
  "width": 120, "height": 80,
  "nodes": [
    { "shape": { "kind": "group" }, "fill": { "kind": "none" }, "opacity": 1, "role": "object" },
    { "parent": 0, "shape": { "kind": "rect", "x": 10, "y": 20, "width": 30, "height": 60, "radius": 0 },
      "fill": { "kind": "role", "role": "accent1" }, "opacity": 1, "role": "symbol",
      "key": "r0", "detail": 0, "focusOrder": 0 }
  ],
  "details": [ { "title": "Q1", "lines": [ { "label": "Revenue (AUD m)", "value": "120.0" } ] } ]
}
```

### 5.6 Browser render contract

The browser sequence for one chart, after the block comes near the visible area:

```mermaid
sequenceDiagram
  participant P as Page (viewer code)
  participant W as Chart worker (Vega, no DOM)
  P->>P: Show title, description and Show data at fixed size
  P->>W: Load engine once, then send resolved table and theme
  W->>W: Compile locked Vega-Lite, run interpreter, convert scene graph
  W-->>P: Scene (data only)
  P->>P: Validate scene, build SVG with createElementNS
  P->>P: Attach detail, focus and keyboard handlers
```

The browser sequence for one diagram:

```mermaid
sequenceDiagram
  participant P as Page (viewer code)
  participant R as Render frame (allow-scripts, opaque origin)
  participant D as Display frame (no scripts)
  P->>P: Check Mermaid subset, build outline
  P->>R: postMessage with diagram text and theme variables
  R-->>P: SVG string and size
  P->>D: srcdoc with SVG, fixed size
```

The SVG attribute allow-list for scenes follows.

- Geometry: `x`, `y`, `width`, `height`, `rx`, `cx`, `cy`, `r`, `x1`, `y1`, `x2`, `y2`, `d`, `transform` (translate only).
- Paint and text: `fill`, `fill-opacity`, `stroke`, `stroke-width`, `stroke-dasharray`, `opacity`, `font-family` (theme fonts only), `font-size`, `font-weight`, `text-anchor`, `dominant-baseline`.
- Semantics: `role`, `aria-label`, `aria-roledescription`, `tabindex`, `clip-path` (local id only).
- The host makes the `d` value from structured path commands, never from a string in the scene.

Page budget for Tavola 1.0, measured by E7:

- viewer core (parser, validator subset, table, scene SVG): at most 60 KB gzip;
- chart engine: about 211 KB gzip, on first use only;
- Mermaid: on first use only.

## 6. Interfaces and assumptions

| Workstream | Assumption or issue |
|---|---|
| WS1 | Block names `chart`, `dataset` and `mermaid` are reserved. Extension names contain a dot. |
| WS1 | YAML bodies use a YAML 1.2 core-schema subset, so `true` and `false` are the only booleans. |
| WS1 | **Issue:** the id syntax must also work for Mermaid bodies. I assume `id:` in YAML bodies and a Mermaid front matter with only `id`. Mermaid 12.4.1 accepted that front matter. |
| WS1 | Fence repair: a CSV line that starts with three backticks would close the block. The writer must use a longer outer fence. |
| WS3 | Theme roles `text`, `background`, `surface`, `line` and `accent1`–`accent6` map to the Office slots dk1, lt1, lt2, dk2 and accent1–6. WS3 supplies light and dark values and font metrics. **[Void: user decision U2; see README §2.3.]** |
| WS3 | Exports use the CMP-01 export hints. Diagrams are pictures in PowerPoint, with the outline as alt text. **[Void: user decision U2; see README §2.3.]** |
| WS4 | CMP-19 proposes the isolation: Vega and extensions in workers, Mermaid in one render frame and one display frame for each diagram. WS4 owns the final CSP, Trusted Types and leak tests. |
| WS3 | Because the browser is the primary display, the doc view and the deck view use the CMP-19 paths. PDF and PowerPoint start from the same scenes and tables. **[Void: user decision U2; see README §2.3.]** |
| WS4 | **Issue:** proposed document caps: 100 charts, 50 diagrams (GitLab precedent), 50 datasets, 2 MiB of dataset text. |
| WS4 | **Issue:** the rule "search sees nothing that the reader cannot see" covers `display: none` datasets and extension `index-text`. WS4 should add it to the hidden content rules. |
| WS5 | WS5 assigns rule ids to the checks in §5.2, owns the search profile, and adds the schemas to the Agent Skill. |
| WS6 | **Disagreement with the baseline fallback diagram:** "ignore unknown properties" is safe only for presentation. I propose that unknown top-level fields give the block placeholder, and that only `hints` keys are ignorable. |
| WS6 | Schema ids use `urn:tavola:schema:<version>:<name>`. WS6 can replace the namespace. **[Changed: one schema `$id` form, set at the M0 exit (C38); see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]** |

## 7. v1 and later

| In v1 | Later |
|---|---|
| `chart` with six types, `aggregate`, `stack`, `sort`, `horizontal` | Filters by field value (v1.1); histograms; small multiples; dual scales never |
| `dataset` with nine types, `categories`, `numberFormat` | `duration`; date display formats; table filters and search |
| Mermaid `flowchart` and `sequenceDiagram` | `stateDiagram-v2`, `erDiagram`, `classDiagram` (v1.1); theme roles for node emphasis; D2 at 1.0 |
| Scene 1.0 with six primitives and host detail and focus | Hatch patterns; in-document links; legend highlight; `measure-text` import if E6 needs it |
| Placeholder with title, description, data and source | Author-declared fallback images, after a WS4 SVG profile |

## 8. Risks and validation experiments

| Id | Experiment | Method | Success criterion | Effort |
|---|---|---|---|---|
| E1 | Chart vocabulary test (report experiment 2) | 200 prompts, 3 models, Tavola chart block against a Vega-Lite subset, one validator round. Measure schema validity, resolved-data fidelity, type choice, pie misuse and swapped axes. | Tavola fidelity ≥ Vega-Lite subset; ≥ 95% valid after one round | 3 person-days |
| E2 | Dataset syntax test | 150 tasks, 3 models; YAML `fields` and `csv` against CSVY and `name:type` headers | ≤ 2% field-header mismatches and ≤ 5% lexical errors after one round | 2 person-days |
| E3 | Mermaid subset corpus | Run the TypeScript subset parser on 1,000 public and agent diagrams; parse each accepted one with Mermaid 12.4.1; compare ELK and dagre on 50 grouped diagrams | No accepted diagram fails in Mermaid; ≥ 70% of public flowcharts and sequences pass unchanged | 4 person-days |
| E4 | Scene converter parity | Convert 50 chart specs from the Vega scene graph to scenes; compare keyed marks with the resolved tables | 100% of data marks keyed and matched | 3 person-days |
| E5 | Reader and screen reader study | 5 readers with NVDA, VoiceOver and JAWS; charts, tables and placeholders | 8 of 10 data questions correct; placeholder understood by 5 of 5 | 4 person-days |
| E6 | Extension spike | A Rust waterfall component with zero imports in Wasmtime and in a browser worker | Under 200 KB; under 20 ms for 50 bars; label overflow under 5% | 3 person-days |
| E7 | Browser cost test | A 40-page report with 20 charts, 10 diagrams and 5 datasets in Chrome, Firefox and Safari on a mid-range phone; measure bytes, first screen time and memory, with lazy loads on and off | First screen under 2 s; no engine loaded for a text-only document; Mermaid chunks for the subset under 700 KB gzip | 3 person-days |

Main risks: no agent data exists for the custom chart vocabulary (E1). Mermaid advisories continue (CMP-12 isolation and patch rule). The three subset parsers can drift (E3 corpus in CI).

## 9. Open questions

1. Where does the block id go for Mermaid bodies? WS1 must decide (§6).
2. Do readers need a value filter in v1, or can it wait for v1.1? E1 and author feedback will decide.
3. Should a theme define more than six categorical colours for dense charts? WS3 must decide when it maps themes to PowerPoint. **[Void: user decision U2; see README §2.3.]**
