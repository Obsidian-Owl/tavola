# Components: the chart, dataset and mermaid blocks, and extensions

> **Summary**
> - **What:** the three core rich blocks and the contract for extension blocks. It also gives the fallback, accessibility and index text rules.
> - **Who:** authors and agents who write blocks. People who build the renderer, the validator or an extension.
> - **Decision:** v1 has three typed core blocks: `dataset`, `chart` and `mermaid`. Each engine and each extension returns an inert scene, which the renderer checks and draws. A block that cannot display shows a placeholder with its content.

**Status:** current. **Read next:** [format](format.md) for the fence and the YAML rules, [browser](browser.md) for the frames, [spec](../spec/README.md) for the schemas and grammars.

## 1. How a block becomes a view

Only the renderer draws to the page, and only from a checked scene or a typed table.

```mermaid
flowchart LR
  B["Rich block source"] --> P["Parse; check against the catalogue entry"]
  P -->|"error"| F["Placeholder"]
  P --> R["Resolve datasets to typed tables"]
  R --> T["Table built with DOM calls"]
  R --> C["Chart compiler: locked Vega-Lite spec"]
  C --> V["Scene frame: Vega Worker"]
  R --> X["Scene frame: extension Worker"]
  P --> M["Mermaid subset check and outline"]
  M --> D["Diagram frame: Mermaid and scene converter"]
  V --> S["Scene (data only)"]
  X --> S
  D --> S
  S --> H["Renderer checks the scene, builds SVG, adds interaction"]
  P --> I["Index text"]
```

## 2. Catalogue entries and versions

Each block type has one catalogue entry, with its schema, its render output, its fallback and its limits. The catalogue is data, and viewers never fetch it. Core entries ship with the renderer. An extension carries its entry in the module. [Scene format](../spec/scene-format.md) gives the fields.

A core block takes the Tavola minor version that last changed it, such as `chart` 1.0. An extension uses its own SemVer version.

Rules for change:

- A minor version MAY add optional fields, enum values and block types. It MUST NOT remove a field, or change a default or a sense.
- A field that changes which data a block shows MUST be at the top level of the body. A field that changes only presentation MUST be under `hints`.
- An unknown top-level field is the error `schema.unknown-property`. An unknown enum value, such as a new chart `type`, is the error `schema.enum`. In both cases the block shows its placeholder.
- A viewer ignores unknown keys under `hints`. Tools keep unknown fields when they save a file.

## 3. The `dataset` block

A `dataset` block holds typed data. The renderer shows it as a sortable table. Schema: [dataset.schema.json](../spec/schemas/dataset.schema.json).

| Key | Rule |
|---|---|
| `id`, `title` | Required. The title is the table caption. |
| `description` | Optional, 1–500 characters |
| `source` | Optional provenance text. It is never a URL that a viewer fetches. |
| `display` | `table` (default) or `none`. With `none`, at least one chart MUST use the dataset, and the charts together MUST use each column. |
| `fields` | Required map. Each key equals a CSV header name. Each value is a type name, or a mapping with `type`, `title`, `description`, `numberFormat` and `categories`. |
| `csv` | Required YAML literal block |

**CSV and types.** The `csv` text follows the strict RFC 4180 dialect in [dataset CSV](../spec/dataset-csv.md). The nine field types are `string`, `number`, `integer`, `boolean`, `date`, `datetime`, `time`, `year` and `yearmonth`. Each type has one lexical form. Thus the validator rejects `1,200`, `12%`, `NaN`, `007` as an integer, and dates in a form other than ISO 8601.

**Limits.** A dataset has at most 524,288 bytes of CSV text, 10,000 records and 64 columns. A field has at most 2,000 characters, and `categories` at most 100 values. [Pins](pins.md) holds the safety ceilings for a whole file.

**Display.**

- The caption is the `title`, the `description`, then "Source: …".
- Each header is a sort button with `aria-sort`. Presses cycle from low to high, high to low, and file order. The sort is stable, and absent values go last.
- The sort uses number value, date order, `false` before `true`, the `categories` list order, or `Intl.Collator` in the document language.
- `number` and `integer` columns align right, with tabular figures. `numberFormat` adds group separators in the document language, and `percent` multiplies by 100. Other values show as written.
- Hover or focus on a cell shows the first value of its row and the column title, such as "Q1 · APAC — Revenue (AUD m): 120.0". A header shows its title, type and description.
- The doc view shows 25 rows, then "Show all 1,234 rows". "Copy as CSV" writes the canonical CSV.

**Pipe tables and shared data.** A GFM pipe table is for display only, and a chart cannot use it as data. The validator offers a fix that converts it to a `dataset` block, with types that a person or agent confirms. Several charts MAY name one dataset in the same file by id. v1 has no references across files.

## 4. The `chart` block

A `chart` block draws one chart from typed data. Schema: [chart.schema.json](../spec/schemas/chart.schema.json).

| Key | Rule |
|---|---|
| `id` | Required |
| `type` | Required: `bar`, `line`, `area`, `scatter`, `pie` or `donut` |
| `title` | Required, 1–120 characters: the visible title and the accessible name |
| `description` | Required, 1–500 characters: the visible caption and the accessible description. It SHOULD state the main message. |
| `data` | Required. A dataset id, or an inline mapping with `fields`, `csv` and an optional `source` |
| `x` | Required. The domain column: category, time or number |
| `y` | Required, except with `aggregate: count`. One value column, or a list of 1–8 value columns |
| `series` | Optional. The column that splits marks into colour groups. Not with a `y` list |
| `aggregate` | Optional: `sum`, `mean`, `median`, `min`, `max` or `count` |
| `stack` | Optional: `true`, `false` or `percent`. Default `false` for `bar` and `true` for `area` |
| `horizontal` | Optional, `bar` only: categories on the vertical axis |
| `sort` | Optional: `data` (default), `ascending` or `descending`, by value. `bar`, `pie` and `donut` only |
| `xTitle`, `yTitle` | Optional. Default: the column `title` |
| `numberFormat` | Optional: `style` (`number`, `percent` or `currency`), `decimals` (0–6) and `currency` (ISO 4217) |
| `labels` | Optional value labels. Default `true` for `pie` and `donut`, else `false` |
| `zero` | Optional, default `true`. Only `line` and `scatter` can set `false`. |
| `hints` | Reserved for presentation hints |

`x` always names the domain column, and `y` always names the values, in all six types. When the validator finds swapped fields, it proposes the fix: swap `x` and `y`, and set `horizontal: true`.

| Type | `x` types | `y` types | Rules |
|---|---|---|---|
| `bar` | `string`, `integer`, `year`, `yearmonth`, `date`, as categories | `number`, `integer` | MAY use `stack`, `horizontal`, `sort` and `labels` |
| `line` | `date`, `datetime`, `yearmonth`, `year`, `integer`, `number`, `string` | `number`, `integer` | A point marks each value. Direct labels mark the line ends. |
| `area` | As `line` | `number`, `integer` | `stack: true` or `percent`. `stack: false` is an error; use `line`. |
| `scatter` | `number`, `integer`, `date`, `datetime`, `year` | `number`, `integer` | No `aggregate`, `stack`, `sort` or `labels` |
| `pie`, `donut` | `string` | `number`, `integer` | 2–6 slices. Values are 0 or more, and the sum is more than 0. No `series`, `stack` or `y` list. The renderer computes the shares. |

Rules for all types:

- A chart has at most 8 colour groups, from `chart.category-1` to `chart.category-8` in order.
- Without `aggregate`, two rows with the same `x` and `series` are an error for `bar`, `line`, `area`, `pie` and `donut`.
- The validator warns when a pie or donut slice is less than 3% of the total. It also warns when a `percent` column holds a value above 1.5.

**Compile.** The renderer does all data work, then compiles the block to the locked Vega-Lite profile in [engine configuration](../spec/engine-config.md). The spec holds data only as `values`, with columns renamed `f0`, `f1` and so on. It has no expressions, parameters, transforms or URLs. A conformance test checks that no string from the file reaches a `signal` or `expr` property.

**Interactions.** The renderer draws all chart interaction from the row key on each mark. A file cannot add behaviour.

| Interaction | Behaviour |
|---|---|
| Hover or focus on a mark | A plain-text panel with the `x`, series and `y` titles and values. It adds the share for `pie`, `donut` and `percent`, and "Sum of 3 rows" for an aggregate. |
| Pointer over a line or area | A vertical guide at the nearest `x`, with all series values there, largest first |
| Keyboard | One tab stop for each chart. Arrow keys move through marks in `x` order, then series order. Home and End go to the ends. A polite live region reads the panel. |
| Touch | A tap gives focus to the nearest mark. |
| "Show data" | A button under each chart opens the resolved table. |

v1 has no zoom, pan, brush, legend filter or animation.

## 5. The `mermaid` block

A `mermaid` block holds a diagram in the Tavola subset of Mermaid. [Mermaid subset](../spec/mermaid-subset.md) gives the grammar and the rejected constructs.

- The block starts with a `---` header that holds only `id`. The `mermaid` block is the only block that keeps its id outside a YAML body.
- The diagram type is `flowchart` (with `graph` as an alias) or `sequenceDiagram`.
- The diagram MUST have `accTitle` and `accDescr`.
- The core rejects each construct outside the subset, such as `click`, `style` or a directive, before Mermaid receives the text.
- In plain mode, a `mermaid` block that passes the subset check draws as a diagram, as on GitHub.

A diagram has at most 20,000 characters, 150 nodes, 300 edges and 30 groups, nested 3 deep at most. It has at most 20 participants, 300 messages and 200 characters in a label. The validator warns above 30 nodes or 40 messages, because the diagram does not fit one slide. `tavola check --fix` adds an absent `id` header (`machineApplicable`). It offers to remove `classDef` and `style` lines (`maybeIncorrect`).

**Output.** Mermaid runs in the Diagram frame with the locked configuration in [engine configuration](../spec/engine-config.md). The frame converts Mermaid's SVG to a scene, which the renderer checks and draws like a chart. If EXP-08 finds the conversion too costly, the frame returns PNG bytes instead. The renderer checks their magic bytes and shows them as an `<img>`. Live SVG never reaches the page.

**Outline.** The subset parser builds a text outline of the diagram: one line for each group and each edge, or one numbered line for each message. The outline is the long text alternative and part of the index text.

## 6. Render paths in the browser

Each component has one render path. The page holds no engine code.

| Component | Where the code runs | What the renderer gets |
|---|---|---|
| `dataset`, placeholder | Trusted viewer code in the page | A typed table, DOM text and a `<pre>`, built with `createElement` and `textContent` |
| `chart` | Vega in a Worker in the Scene frame | A scene |
| `mermaid` | Mermaid in the Diagram frame | A scene, or PNG bytes |
| Extension | A Wasm core module in a Worker in the Scene frame | A scene and an accessible output |

Rules:

- The renderer MUST NOT use `innerHTML`, `outerHTML` or `insertAdjacentHTML` for block content.
- The renderer writes SVG elements only from a checked scene, with the attribute allow-list in [scene format](../spec/scene-format.md).
- Before an engine loads, each block shows its title, description and "Show data" or "Show text" control at a fixed size. The page then does not shift.
- The renderer loads an engine only for the first block that needs it. A document with no charts and no diagrams loads no engine. [Browser](browser.md) gives the load rules.
- The renderer draws at most 4 blocks at the same time. Print, PDF and deck preparation draw all blocks first.

## 7. Placeholder

A block that cannot display shows a placeholder, built from the source only. The renderer never runs the component for it and never fetches anything.

1. A status line, such as "Chart could not be shown", and one reason, such as "Your organisation's policy blocks this component".
2. The title and the description: the top-level `title` and `description` of a YAML or JSON body, or `accTitle` and `accDescr` of a diagram. Else the block name.
3. Data: a sortable table of up to 10 rows from the `data` key, then "Show all".
4. For a diagram, the outline, if the subset parser succeeds.
5. A closed disclosure, "Show source (acme.waterfall 1.2.0)", with the body as preformatted text.

The validator reports an error for each block that would show a placeholder, except a declared optional extension.

## 8. Accessibility

| Need | Rule |
|---|---|
| Short alternative (required) | Chart `title` and `description`; dataset `title` as the caption; Mermaid `accTitle` and `accDescr`; extension `accessible.title` and `accessible.description` |
| Long alternative | Chart: the resolved table ("Show data"). Diagram: the outline. Extension: `accessible.tables` or `accessible.outline`. |
| Colour groups | At most 8, from `chart.category-1` to `chart.category-8` in order |
| Boundaries | A 1 px stroke in the background colour between stack segments and between slices |
| Not colour alone | A text legend for 2 or more groups; end labels on line series; direct labels on pie and donut slices; legend order equals stack order |
| Scatter shapes | One shape for each group: circle, square, triangle, diamond, cross and triangle-down. Open item O1 adds shapes for groups 7 and 8. |
| Structure | ARIA graphics roles; an `aria-roledescription` such as "bar chart"; each mark labelled with its detail text |
| Motion | No animation in v1 |

## 9. Index text

The core makes the index text of each block by fixed rules on the source. Search therefore sees nothing that a reader cannot see. [Search and citations](search-and-citations.md) owns the search chunks.

| Block | Index text |
|---|---|
| `chart` | Title; description; a type line, such as "Bar chart of Revenue (AUD m) by Quarter and Region"; the points; "Data: <dataset title>". Up to 50 points, each point has a line, such as `Q1, APAC: 120.0`. Above 50, each series gives its first, last, minimum and maximum. |
| `dataset` | Title; description; "Source: …"; all rows as a GFM pipe table with column titles, values as written |
| `mermaid` | `accTitle`; `accDescr`; the outline |
| Extension | The accessible title, description, outline and tables; each `text` string of the scene; then the optional `indexText` |
| Placeholder | Title, description and the raw body |

Each block gives at most 64 KiB of index text. The viewer shows the `indexText` of an extension in the "Text" panel of the block.

## 10. Extensions

An extension adds a block type with a dotted name, such as `acme.waterfall`. It is a WebAssembly 2.0 core module with zero imports and one `render` function. The function takes a request string and returns a result string. [Scene format](../spec/scene-format.md) gives the WIT world, the request, the result and the scene.

- The request holds the block body as canonical JSON, the datasets that the body names, the theme and the view.
- The result is a scene, an accessible output and an optional `indexText`. The accessible output has a title, a description and at least one table or outline.
- An extension body schema MUST have top-level `title` and `description` strings, so that any viewer can build the placeholder. It SHOULD use `data` for a dataset reference.
- The validator checks the body against the extension schema. It never runs the module.

[Security](security.md) gives the runtime limits. [Packaging](packaging.md) gives the names, the pins and the installation.

## 11. Validator checks

The validator reports these block diagnostics, beside the general schema and limit rules. [Rules](../spec/rules.md) is the registry of rule ids.

| Check | Rule id |
|---|---|
| A required key is absent, such as `y`, `accTitle` or `accDescr` | `schema.required` |
| A Mermaid construct outside the subset | `schema.diagram-subset` |
| `data` names no dataset in the file | `ref.dataset-unknown` |
| A key names no column of the dataset | `ref.column-unknown` |
| No chart uses a `display: none` dataset, or one of its columns | `ref.dataset-unused` |
| The `fields` keys differ from the CSV header names | `content.csv-header` |
| A record has more or fewer fields than the header | `content.csv-width` |
| A value does not match the lexical form of its type | `content.value-type` |
| A column type that the axis of that chart type does not allow | `content.field-type` |
| A key that the chart type does not allow, such as `sort` on a `line` | `content.chart-option` |
| Two rows have the same `x` and `series` with no `aggregate` | `content.duplicate-point` |
| More than 8 colour groups | `content.group-count` |
| A pie or donut with other than 2–6 slices, a negative value or a zero sum | `content.pie-data` |
| `x` and `y` look swapped (warning) | `content.axis-swap` |
| A pie or donut slice is less than 3% of the total (warning) | `content.pie-small-slice` |
| A `percent` column holds a value above 1.5 (warning) | `content.percent-scale` |
| Two diagram node ids differ only in case or one character (warning) | `content.diagram-near-duplicate` |
| A description has fewer than five words, or equals the title (warning) | `a11y.description-weak` |
| A diagram has more than 30 nodes or 40 messages (warning) | `deck.diagram-size` |

Each other check is an error.

## 12. Decisions

The [decision register](decision-register.md) holds the full text of each decision.

| Id | Decision |
|---|---|
| CMP-01 | A catalogue entry for each block type; changes only by additions; unknown top-level fields are errors |
| CMP-02 | A small `chart` block with Vega-Lite field names |
| CMP-03 | Six chart types; pie and donut with 2–6 slices |
| CMP-04 | Charts compiled to the locked Vega-Lite profile |
| CMP-05 | Chart interaction in the renderer, from row keys |
| CMP-06 | A `dataset` block with a `fields` map and a `csv` literal |
| CMP-07 | One strict CSV dialect and nine Frictionless v2 types |
| CMP-08 | Each dataset shows as a sortable table. |
| CMP-09 | GFM pipe tables for display only |
| CMP-10 | Several charts can use one dataset by id. |
| CMP-11 | A Mermaid subset: `flowchart` and `sequenceDiagram` |
| CMP-12 | Mermaid with a locked configuration and the theme map |
| CMP-13 | The source and an outline as the diagram fallback |
| CMP-14 | An extension is a zero-import Wasm core module with the `block-renderer` world. |
| CMP-15 | One inert scene format for all drawn output |
| CMP-16 | A placeholder with the block content |
| CMP-17 | Short and long text alternatives; at most 8 colour groups |
| CMP-18 | Index text is a fixed function of the source. |
| CMP-19 | One render path for each component; no engine code in the page |
| SEC-12 | Mermaid in an opaque-origin frame that returns a scene or PNG |
| SEC-13 | Vega in a sandboxed Worker that returns a scene |

## 13. Why this design

- **A small checked vocabulary.** The main agent risk is wrong data, not broken syntax. A short typed block lets the validator check each column name and type.
- **Errors, not silent guesses.** A viewer that ignores an unknown data field can draw wrong data with no sign. A placeholder shows the title, the description and the data instead.
- **Data, never markup.** Charts, diagrams and extensions all return a scene. One check then protects the page, the pre-render and the PDF.
- **A Mermaid subset.** GitHub still draws each valid diagram, and the subset removes the Mermaid features with a record of advisories.

## 14. Read next

- [Mermaid subset](../spec/mermaid-subset.md), [scene format](../spec/scene-format.md), [engine configuration](../spec/engine-config.md) and [dataset CSV](../spec/dataset-csv.md): the exact contracts.
- [Browser](browser.md): the frames and the load rules. [Security](security.md): the extension runtime and file limits.
- [Pins](pins.md): the engine versions and the size budgets.
