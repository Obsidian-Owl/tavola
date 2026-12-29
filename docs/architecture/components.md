# Blocks: chart, dataset, kpi, mermaid and extensions

> **Summary**
> - **What:** the four built-in rich blocks and the contract for extension blocks. This file also gives the fallback, accessibility and index text rules.
> - **Who:** authors and agents who write blocks. People who build the renderer, the validator or an extension.
> - **Decision:** v1 has four typed built-in blocks: `dataset`, `chart`, `kpi` and `mermaid`. Each drawing engine and extension returns an inert scene, or diagram PNG bytes (§5), which the renderer checks and draws.

**Status:** current. **Read next:** [format](format.md) for the fence and the YAML rules, [browser](browser.md) for the frames, [spec](../spec/README.md) for the schemas and grammars.

## 1. How a block becomes a view

Only the renderer draws to the page, and only from a checked scene, checked PNG bytes of a diagram or a typed table.

The v1 built-in names are `chart`, `dataset`, `kpi` and `mermaid`. A `kpi` block is a row of tiles ([layout blocks §5](../spec/layout-blocks.md#5-kpi-tiles)), and [kpi.schema.json](../spec/schemas/kpi.schema.json) checks its body.

```mermaid
flowchart LR
  accTitle: How a block becomes a view
  accDescr: The renderer parses a rich block, resolves its data, builds tables and KPI tiles with DOM calls, and sends charts, diagrams and extensions to sandboxed frames. Each frame returns a scene, or the Diagram frame returns PNG bytes in the case of section 5. The renderer checks and draws the result.
  B["Rich block source"] --> P["Parse; check against the catalogue entry"]
  P -->|"error"| F["Placeholder"]
  P --> R["Resolve datasets to typed tables"]
  R --> T["Table built with DOM calls"]
  P --> K["KPI tiles built with DOM calls"]
  R --> C["Chart compiler: locked Vega-Lite spec"]
  C --> V["Scene frame: Vega Worker"]
  R --> X["Scene frame: extension Worker"]
  P --> M["Mermaid subset check and outline"]
  M --> D["Diagram frame: Mermaid and scene converter"]
  V --> S["Scene (data only)"]
  X --> S
  D --> S
  D -.->|"PNG bytes (section 5)"| H
  S --> H["Renderer checks the scene, builds SVG, adds interaction"]
  P --> I["Index text"]
```

## 2. Catalogue entries and versions

Each block type has one catalogue entry, with its schema, its render output, its fallback and its limits. The catalogue is data, and viewers never fetch it. Built-in entries ship with the renderer. An extension carries its entry in the `catalogue` object of its extension manifest. [Scene format](../spec/scene-format.md#5-catalogue-entry) gives the fields.

A built-in block takes the Tavola minor version that last changed it, such as `chart` 1.0. An extension uses its own SemVer version.

Rules for change:

- A minor version MAY add optional fields, enum values and block types. It MUST NOT remove a field, change a default or change what a field means.
- A new field that changes which data a block shows MUST be at the top level of the body. A new field that only changes presentation, so that a viewer can ignore it, MUST be under `hints`. The presentation fields of version 1.0, such as `sort`, stay at the top level.
- An unknown top-level field gives `schema.unknown-property`. An unknown enum value, such as a new chart `type`, gives `schema.enum`. In both cases the block shows its placeholder.
- A viewer ignores unknown keys under `hints`. Tools keep unknown fields when they save a file.

A body without a required key, such as `y`, `accTitle` or `accDescr`, gives `schema.required`. A value that breaks the type, pattern or range of its schema gives `schema.value`.

## 3. The `dataset` block

A `dataset` block holds typed data. The renderer shows it as a sortable table. Schema: [dataset.schema.json](../spec/schemas/dataset.schema.json).

| Key | Rule |
|---|---|
| `id`, `title` | Required. The title is the table caption. |
| `description` | Optional |
| `source` | Optional provenance text. It is never a URL that a viewer fetches. |
| `display` | `table` (default) or `none`. With `none`, at least one chart MUST use the dataset, and the charts together MUST use each column (`ref.dataset-unused`). |
| `fields` | Required map. Each key equals a CSV header name. Each value is a type name, or a mapping with `type`, `title`, `description`, `number-format` and `categories`. |
| `csv` | Required YAML literal block |
| `hints` | Optional. Version 1.0 defines no hint keys. A viewer ignores unknown keys, and the validator reports `safety.hints` ([packaging §5](packaging.md#5-unknown-content-and-fallback)). |

````markdown
```dataset
id: revenue-2026
title: Revenue by quarter, 2026
source: Example Pty Ltd management accounts
fields:
  quarter: string
  revenue:
    type: number
    title: Revenue (AUD m)
csv: |
  quarter,revenue
  Q1,402.5
  Q2,418.0
  Q3,436.2
  Q4,451.8
```
````

**CSV and types.** The `csv` text follows the strict RFC 4180 dialect in [dataset CSV](../spec/dataset-csv.md#1-dialect). The nine field types are `string`, `number`, `integer`, `boolean`, `date`, `datetime`, `time`, `year` and `yearmonth`. Each type has one lexical form. Thus the validator rejects `1,200`, `12%`, `NaN`, `007` as an integer, and dates in a form other than ISO 8601.

**Limits.** [Pins](pins.md#10-resource-limits) gives the limits of a `dataset` block, the length of each text key included, and the safety ceilings for a whole file.

**External data.** A data source that the front matter declares MAY refresh the rows of a block with `fields`. The block first shows its static rows. [Data policy §3](data-policy.md#3-declare-a-data-source) gives the rules.

**Display.**

- The caption is the `title`, the `description`, then "Source: …".
- Each column header is a sort button with `aria-sort`. Presses cycle from low to high, high to low, and file order. The sort is stable, and absent values go last.
- The sort uses number value, date order, `false` before `true`, the `categories` list order, or `Intl.Collator` in the document language.
- `number` and `integer` columns align right, with digits of equal width. `number-format` adds group separators in the document language, and `percent` multiplies by 100. Other values show as written.
- Hover or focus on a table cell shows the first value of its row, the column title and the cell value. An example is "Q1 — Revenue (AUD m): 402.5". A column header shows its title, type and description.
- The doc view shows the first rows, up to the doc view limit in [pins](pins.md#10-resource-limits), then "Show all 1,234 rows". "Copy as CSV" copies the rows as CSV text.
- "Copy as CSV" puts each field in double quotes and doubles each `"` in it (RFC 4180). It writes a typed value in its lexical form, so `-12` stays a number (C69).
- It puts `'` before a column name or a `string` cell that starts with a formula starter. The formula starters are `=`, `+`, `-`, `@`, a tab, a carriage return, a line feed and the full-width `＝`, `＋`, `－` and `＠`. A starter after white space or a zero-width character (U+200B to U+200D, U+2060 or U+FEFF) counts too, because some imports trim them. A spreadsheet then reads the cell as text, not as a formula ([OWASP CSV injection](https://owasp.org/www-community/attacks/CSV_Injection)).

**Pipe tables and shared data.** A GFM pipe table is for display only, and a chart cannot use it as data. The note `content.pipe-table` offers a fix that converts it to a `dataset` block, with types that a person or agent confirms. Two or more charts MAY name one dataset in the same file by id. v1 has no references across files.

## 4. The `chart` block

A `chart` block draws one chart from typed data. Schema: [chart.schema.json](../spec/schemas/chart.schema.json). The length limits of its text keys are in [pins](pins.md#10-resource-limits).

| Key | Rule |
|---|---|
| `id` | Required |
| `type` | Required: `bar`, `line`, `area`, `scatter`, `pie` or `donut` |
| `title` | Required: the visible title and the ARIA accessible name |
| `description` | Required: the visible caption and the ARIA accessible description. It SHOULD state the main message. |
| `data` | Required. A dataset id in the file (`ref.dataset-unknown`), or an inline mapping with `fields`, `csv` and an optional `source` |
| `x` | Required. The domain column: category, time or number |
| `y` | Required, except with `aggregate: count`. One value column, or a list of value columns within the count in [pins](pins.md#10-resource-limits) |
| `series` | Optional. The column that splits marks into colour groups. Not with a `y` list (`content.chart-option`) |
| `aggregate` | Optional: `sum`, `mean`, `median`, `min`, `max` or `count` |
| `stack` | Optional: `true`, `false` or `percent`. `bar` and `area` only. Default `false` for `bar` and `true` for `area` |
| `horizontal` | Optional, `bar` only: categories on the vertical axis |
| `sort` | Optional: `data` (default), `ascending` or `descending`, by value. `bar`, `pie` and `donut` only |
| `x-title`, `y-title` | Optional. Default: the column `title` |
| `number-format` | Optional: as in [dataset CSV](../spec/dataset-csv.md#3-field-options) |
| `labels` | Optional value labels. `bar`, `line`, `pie` and `donut` only. Default `true` for `pie` and `donut`, else `false` |
| `zero` | Optional, default `true`. Only `line` and `scatter` can set `false`. |
| `hints` | Optional. Version 1.0 defines no hint keys. A viewer ignores unknown keys, and the validator reports `safety.hints` ([packaging §5](packaging.md#5-unknown-content-and-fallback)). |

`x` always names the domain column, and `y` always names the values, in all six types. A key that names no column of the dataset gives `ref.column-unknown`. When the validator finds swapped fields, it reports `content.axis-swap` and proposes the fix: swap `x` and `y`, and set `horizontal: true`.

| Type | `x` types | `y` types | Rules |
|---|---|---|---|
| `bar` | `string`, `integer`, `year`, `yearmonth`, `date`, as categories | `number`, `integer` | MAY use `stack`, `horizontal`, `sort` and `labels` |
| `line` | `date`, `datetime`, `yearmonth`, `year`, `integer`, `number`, `string` | `number`, `integer` | A point marks each value. Direct labels mark the line ends. MAY use `labels`. No `stack` (C63). |
| `area` | As `line` | `number`, `integer` | `stack: true` or `percent`. `stack: false` is an error; use `line`. No `labels` (C63). |
| `scatter` | `number`, `integer`, `date`, `datetime`, `year` | `number`, `integer` | No `aggregate`, `stack`, `sort` or `labels` |
| `pie`, `donut` | `string` | `number`, `integer` | The slice count is within [pins](pins.md#10-resource-limits). Values are 0 or more, and the sum is more than 0 (`content.pie-data`). No `series`, `stack` or `y` list. The renderer computes the shares. |

A column type outside this table gives `content.field-type`. A key that a chart type does not allow, such as `sort` on a `line`, gives `content.chart-option`.

Rules for all types:

- The colour groups of a chart use `chart.category-1` to `chart.category-8` in order. [Pins](pins.md#10-resource-limits) gives the limit (`content.group-count`).
- Without `aggregate`, two rows with the same `x` and `series` give `content.duplicate-point` for `bar`, `line`, `area`, `pie` and `donut`.
- The validator warns when a pie or donut slice is below the small-slice share (`content.pie-small-slice`). It also warns when a `percent` column holds a value above the percent-scale threshold (`content.percent-scale`). [Pins](pins.md#10-resource-limits) gives both values.

**Compile.** The renderer does all data work, then compiles the block to the locked Vega-Lite profile ([locked configuration](../spec/engine-config.md#21-the-locked-vega-lite-profile)). The spec holds data only as `values`, with columns renamed `f0`, `f1` and so on. It has no expressions, parameters, transforms or URLs.

**No file string in an expression.** The profile sets `aria: false`, so Vega writes no ARIA text (C65). Each unit spec has an `order` channel on `_row`, so Vega-Lite writes no colour domain into an expression ([compiler rule 8](../spec/engine-config.md#22-compiler-rules), C66). A conformance test checks that no string from the file reaches a `signal`, `expr`, `update`, `init` or `test` property.

**Interactions.** The renderer draws all chart interaction from the row key on each mark. A file cannot add behaviour.

| Interaction | Behaviour |
|---|---|
| Hover or focus on a mark | A plain-text panel with the `x`, series and `y` titles and values |
| Share and aggregate detail | The panel adds the share for `pie`, `donut` and `percent`, and "Sum of 3 rows" for an aggregate. |
| Pointer over a line or area | A vertical guide at the nearest `x`, with all series values there, largest first |
| Keyboard | One tab stop for each chart. Arrow keys move through marks in `x` order, then series order. Home and End go to the ends. |
| Screen reader | A polite ARIA live region reads the panel. |
| Touch | A tap gives focus to the nearest mark. |
| "Show data" | A button under each chart opens the resolved table. |

v1 has no zoom, pan, brush, legend filter or animation.

## 5. The `mermaid` block

A `mermaid` block holds a diagram in the Tavola subset of Mermaid. The [Mermaid subset](../spec/mermaid-subset.md#3-grammar) gives the grammar, and its [§2](../spec/mermaid-subset.md#2-rejected-constructs) gives the rejected constructs.

- The block starts with a `---` header that holds only `id`. The `mermaid` block is the only block that keeps its id outside a YAML body.
- The diagram type is `flowchart` (with `graph` as an alias) or `sequenceDiagram`.
- The diagram MUST have `accTitle` and `accDescr`.
- `@tavola/core` rejects each construct outside the subset, such as `click`, `style` or a directive, before Mermaid receives the text.
- In plain mode, a `mermaid` block that passes the subset check draws as a diagram, as on GitHub.
- Two node ids that differ only in letter case or in one character give `content.diagram-near-duplicate`.

[Pins](pins.md#10-resource-limits) gives the size limits of a `mermaid` block: characters, nodes, edges, groups, participants, messages and label length. With `--profile deck`, the validator warns (`deck.diagram-size`) when a diagram is over the slide diagram limit in [pins](pins.md#14-deck-budgets), because it does not fit one slide. [Mermaid subset](../spec/mermaid-subset.md#2-rejected-constructs) gives the fixes of `tavola check --fix`.

**Output.** Mermaid runs in the Worker of the Diagram frame (U45), with its [locked configuration](../spec/engine-config.md#11-configuration). Open item [O39](open-items.md) asks how it lays out a diagram there with no DOM. In v1 the frame converts Mermaid's SVG to a scene, which the renderer checks and draws like a chart. Live SVG never reaches the page.

**PNG fallback.** [EXP-08](experiments.md#1-product-experiments) tests the conversion to a scene. If it is lossy, or over the cost limit of open item [O17](open-items.md), the frame returns PNG bytes for all diagrams. Lossy means that the scene loses a node, edge or label of the Mermaid SVG in the EXP-08 test set. The renderer then checks the magic bytes of the PNG and shows it as an `<img>`.

**Outline.** `@tavola/core` builds a text outline of the diagram ([mermaid subset](../spec/mermaid-subset.md#4-outline)). The outline is the long text alternative, and the index text includes it.

## 6. Render paths in the browser

Each block type has one render path. The page holds no code of the chart engine (Vega) or the diagram engine (Mermaid).

| Block type | Where the code runs | What the renderer gets |
|---|---|---|
| `dataset`, `kpi`, placeholder | Trusted viewer code in the page | A typed table, tiles, DOM text and a `<pre>`. The viewer code makes them with `createElement` and `textContent`. |
| `chart` | Vega in a Worker in the Scene frame | A scene |
| `mermaid` | Mermaid in the Diagram frame | A scene, or PNG bytes |
| Extension | A Wasm core module in a Worker in the Scene frame | A scene and an `accessible` output |

Rules:

- The renderer writes SVG elements only from a checked scene, with the attribute allow-list in [scene format §4](../spec/scene-format.md#4-svg-output). [Browser §3](browser.md#3-rules-that-the-renderer-applies) bans each HTML sink.
- Before its chart or diagram engine loads, each block shows its title, description and "Show data" or "Show text" control at a set size. The page then does not shift.
- The renderer loads the chart or diagram engine only for the first block that needs it, by the load rules in [browser §6](browser.md#6-bundle-chunks). A document with no charts and no diagrams loads neither.
- The renderer draws a set number of blocks at the same time ([pins](pins.md#10-resource-limits)). Print, PDF and deck preparation draw all blocks first.

## 7. Placeholder

A block that cannot display shows a placeholder. A block over a resource limit shows the fallback that the [limit table](security.md#7-resource-limits) gives, and some rows of that table give this placeholder. The renderer builds the placeholder from the source only. It never runs a drawing engine or an extension module for it, and never fetches anything.

1. A status line, such as "The viewer cannot show this chart", and one reason, such as "Your organisation's policy blocks this extension".
2. The title and the description: the top-level `title` and `description` of a YAML or JSON body, or `accTitle` and `accDescr` of a diagram. Else the block name.
3. Data: a sortable table of the first rows of the `data` key, up to the placeholder limit in [pins](pins.md#10-resource-limits), then "Show all".
4. For a diagram, the outline, if `@tavola/core` can parse the diagram.
5. A closed disclosure, "Show source (acme.waterfall 2.1.0)", with the body as preformatted text.

The [rule registry](../spec/rules.md#registry) gives the severity of each rule that makes a block show its placeholder. In a file of a newer minor version, some of these rules report `note` ([rules](../spec/rules.md#files-of-a-newer-minor-version)). [Packaging §5](packaging.md#5-unknown-content-and-fallback) gives the fallback of each kind of unknown content.

## 8. Accessibility

| Need | Rule |
|---|---|
| Short alternative (required) | Chart `title` and `description`; dataset `title` as the caption; Mermaid `accTitle` and `accDescr`; extension: `title` and `description` of the `accessible` output |
| Long alternative | Chart: the resolved table ("Show data"). Diagram: the outline. Extension: `tables` or `outline` of the `accessible` output. |
| Colour groups | The limit and the order in [section 4](#4-the-chart-block) |
| Boundaries | A 1 px stroke in the background colour between stack segments and between slices |
| Not colour alone | A text legend for 2 or more groups; end labels on line series; direct labels on pie and donut slices; legend order equals stack order |
| Scatter shapes | One shape for each group: circle, square, triangle, diamond, cross and triangle-down. Open item O1 adds shapes for groups 7 and 8. |
| Structure | ARIA graphics roles and an `aria-roledescription` such as "bar chart". The renderer writes the `role` and `aria-label` of each mark from its scene `detail` (C65). |
| Motion | No animation in v1 |
| Description quality | A description with fewer words than the description minimum in [pins](pins.md#10-resource-limits), or equal to the title, gives `a11y.description-weak`. |

Two different objects have the name `accessible`. The `accessible` output belongs to the render result of an extension ([scene format](../spec/scene-format.md#63-result-and-error)). The catalogue `accessible` map holds JSON Pointers to the body fields of the short alternative ([scene format](../spec/scene-format.md#5-catalogue-entry)).

## 9. Index text

`@tavola/core` makes the index text of each block by deterministic rules (CMP-18). For an extension block, the indexer runs the pinned module and takes the text of its scene (C48). [Search and citations](search-and-citations.md#22-index-text) is the one home of these rules, and its [extension section](search-and-citations.md#23-index-text-of-an-extension-block) gives the module rule. The index text of a block includes its long text alternative. The "Show text" control of an extension block shows its long text alternative and its `indexText`.

## 10. Extensions

An extension adds a block type with a dotted name, such as `acme.waterfall`. It is a [WebAssembly](pins.md#3-standards) core module with zero imports and one `render` function. The function takes a request string and returns a result string. [Scene format §6](../spec/scene-format.md#6-extension-contract) gives the WIT world, the request and the result, and its [§2](../spec/scene-format.md#2-scene-types) gives the scene.

- The request holds the block body as canonical JSON, the datasets that the body names, the theme and the view.
- The result is a scene, an `accessible` output and an optional `indexText`. The `accessible` output has a title, a description and at least one table or outline.
- An extension body schema MUST have top-level `title` and `description` strings, so that any viewer can build the placeholder. It SHOULD use `data` for a dataset reference.
- The validator checks the body against the extension schema. It never runs the module. The indexer runs it to get the index text (section 9).
- On one Wasm runtime, the same module and the same request MUST give the same result bytes. Two different Wasm runtimes MAY give different bytes. A WebAssembly core module runs deterministically in every Wasm runtime, except for NaN bit patterns and resource limits. So the `content` string of each scene text node MUST NOT depend on them, and it is the same in every Wasm runtime (C48).

[Security §6](security.md#6-extension-runtime) gives the runtime limits. [Packaging §6](packaging.md#6-extensions) gives the names, the pins and the installation.

## 11. Validator checks

The validator reports these block diagnostics, beside the general limit rules. The [rule registry](../spec/rules.md#registry) gives the trigger, the severity and the fix of each rule.

| Category | Rule ids |
|---|---|
| [Schema](../spec/rules.md#schema-rules) | `schema.body-parse`, `schema.required`, `schema.value`, `schema.enum`, `schema.unknown-property`, `schema.diagram-subset` |
| [Ref](../spec/rules.md#ref-rules) | `ref.dataset-unknown`, `ref.column-unknown`, `ref.dataset-unused` |
| [Content](../spec/rules.md#content-rules) | `content.csv-header`, `content.csv-width`, `content.value-type`, `content.field-type`, `content.chart-option`, `content.duplicate-point`, `content.group-count`, `content.pie-data`, `content.axis-swap`, `content.pie-small-slice`, `content.percent-scale`, `content.diagram-near-duplicate`, `content.pipe-table` |
| [A11y](../spec/rules.md#a11y-rules) | `a11y.description-weak` |
| [Deck](../spec/rules.md#deck-rules) | `deck.diagram-size`, with `--profile deck` only |

## Decisions

The [decision register](decision-register.md#02-components-cmp) holds each record.

| Id | Title |
|---|---|
| [CMP-01](decision-register.md#02-components-cmp) | One catalogue entry for each block type |
| [CMP-02](decision-register.md#02-components-cmp) | A small `chart` block |
| [CMP-03](decision-register.md#02-components-cmp) | Six chart types |
| [CMP-04](decision-register.md#02-components-cmp) | Charts compiled to locked Vega-Lite |
| [CMP-05](decision-register.md#02-components-cmp) | Chart interaction in the renderer |
| [CMP-06](decision-register.md#02-components-cmp) | The `dataset` block |
| [CMP-07](decision-register.md#02-components-cmp) | One CSV dialect and nine field types |
| [CMP-08](decision-register.md#02-components-cmp) | Each dataset shows as a sortable table |
| [CMP-09](decision-register.md#02-components-cmp) | GFM pipe tables for display only |
| [CMP-10](decision-register.md#02-components-cmp) | Charts share a dataset by id |
| [CMP-11](decision-register.md#02-components-cmp) | A Mermaid subset |
| [CMP-12](decision-register.md#02-components-cmp) | Mermaid with a locked configuration |
| [CMP-13](decision-register.md#02-components-cmp) | Source and outline as diagram fallback |
| [CMP-14](decision-register.md#02-components-cmp) | Extensions as zero-import Wasm modules |
| [CMP-15](decision-register.md#02-components-cmp) | One inert scene format |
| [CMP-16](decision-register.md#02-components-cmp) | A placeholder with the block content |
| [CMP-17](decision-register.md#02-components-cmp) | Short and long text alternatives |
| [CMP-18](decision-register.md#02-components-cmp) | Index text from fixed rules and pinned modules |
| [CMP-19](decision-register.md#02-components-cmp) | One render path for each block type |
| [SEC-12](decision-register.md#04-security-and-trust-sec) | Mermaid in an opaque-origin frame |
| [SEC-13](decision-register.md#04-security-and-trust-sec) | Vega in a sandboxed Worker |

## Why this design

- **A checked vocabulary of four blocks.** The main agent risk is wrong data, not broken syntax. A typed block lets the validator check each column name and type.
- **Errors, not silent guesses.** A viewer that ignores an unknown data field can draw wrong data with no sign. A placeholder shows the title, the description and the data instead.
- **Data, never markup.** Charts, diagrams and extensions all return a scene. One check then protects the page, the pre-render and the PDF.
- **A Mermaid subset.** GitHub still draws each valid diagram, and the subset removes the Mermaid features that published security advisories name.

## Read next

- [Mermaid subset](../spec/mermaid-subset.md), [scene format](../spec/scene-format.md), [locked configuration](../spec/engine-config.md) and [dataset CSV](../spec/dataset-csv.md): the exact contracts.
- [Browser](browser.md): frames and load rules. [Security](security.md): runtime and file limits.
- [Pins](pins.md#5-drawing-engines): the versions of Vega, Vega-Lite and Mermaid. [Pins](pins.md#8-bundle-chunk-budgets): the size budgets.
