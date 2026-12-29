# Spec: dataset and chart blocks in the viewer

> **Summary**
> - **What:** `@tavola/core` reads dataset CSV into typed columns. The doc view shows each `dataset` block as a table and draws each `chart` block from a checked scene.
> - **Who:** readers of Tavola files with data, the agents that write them, the sessions of later slices, and the project lead, who reviews this spec.
> - **Decision:** the CSV reader lives in core, for the view and the validator. Vega runs only in the Scene frame Worker. Chart interaction waits for SL-79 (U82).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [components §3 and §4](../../docs/architecture/components.md#3-the-dataset-block), [engine config §2](../../docs/spec/engine-config.md#2-vega-lite-and-vega), [scene format](../../docs/spec/scene-format.md#2-scene-types).

## 1. Journey

```mermaid
journey
  accTitle: A reader opens a Tavola file with data
  accDescr: A reader opens a file with datasets and charts. They read a captioned table, sort it and copy it. They see each chart drawn in the theme colours, open its data and read it with a screen reader. A chart that fails shows its title, description and data.
  title A reader opens a Tavola file with data
  section Tables
    Read a captioned dataset table: 5: Reader
    Sort and copy the table: 4: Reader
  section Charts
    See each chart drawn in the theme: 5: Reader
    Open the data under a chart: 4: Reader
    Hear the chart with a screen reader: 4: Reader
  section Failure
    See title, description and data of a failed chart: 3: Reader
```

## 2. Scenarios

Layer 3 tests run in `tools/factory/test/scenarios`. Layer 5 tests open the built `tavola-viewer.html` from a `file:` URL in Chromium.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Dataset CSV with each of the nine field types, quoted fields with commas, quotes and line breaks, and empty fields | The reader of FR-001 reads it | Each column holds typed values, and each empty field is absent. A value in any other form gives an error that names its row and column. | 3 |
| S-002 | A `dataset` block with a `description`, a `source`, `number-format` fields and a `categories` field | The viewer shows it, and the reader presses one header three times | The caption is the title, the description, then "Source: …". Number columns align right in the document language. Rows sort up, down, then in file order, which differs from both, with absent values last. | 5 |
| S-003 | A dataset with more rows than the doc view limit, a header name that starts with `@`, and `string` cells that start with `=`, `+`, `-`, `@` and `＝` | The reader picks "Show all", then "Copy as CSV" | The table first shows the doc view limit of rows. The copied text follows FR-004, and each formula starter has a `'` before it. | 5 |
| S-004 | A file with a sorted horizontal bar, a stacked bar, a two-series line, a stacked area, a scatter, a pie and a donut | The viewer shows it | Each chart draws as SVG within the chart time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). The Scene frame CSP has no `'unsafe-eval'`, and the page logs no CSP violation. | 5 |
| S-005 | Charts with each `aggregate`, a `y` list, each `sort`, `stack: percent` and a pie | The compiler of FR-005 resolves them | The rows sent to Vega-Lite hold the values that the FR-005 compiler rules give, in `x` order then series order, with `_row` from 0. | 3 |
| S-006 | The chart test set of [conformance §3](../../docs/spec/conformance.md#3-browser-cases), with marked strings in every text key | Each chart compiles to a Vega spec | No marked string appears in a `signal`, `expr`, `update`, `init` or `test` property (C66). | 3 |
| S-007 | Specs that hold each forbidden key of the locked profile, such as `url`, `transform` or `params` | The profile check of FR-006 runs | It rejects each spec, and the view would send none of them to the Scene frame. | 3 |
| S-008 | Scenes with an unknown key, a bad `parent`, a number out of range, a `detail` index past the end and too many nodes | The scene check of FR-008 runs | It rejects each scene with a reason, and accepts the minimal scene of [scene format §2](../../docs/spec/scene-format.md#2-scene-types). | 3 |
| S-009 | A file with a two-series line, a stacked bar and a pie | The viewer shows it, and the reader tabs to a chart and picks "Show data" | Each SVG follows FR-009, and holds only the elements and attributes of [scene format §4](../../docs/spec/scene-format.md#4-svg-output). Each chart has one tab stop. "Show data" opens the resolved table. | 5 |
| S-010 | A file with a bar chart and no theme object | The colour scheme changes from light to dark | The chart draws again, and its marks take the dark category colours of the default theme object of FR-010. | 5 |
| S-011 | A text-only file, and a file with one chart two screens down | The viewer shows each, and the reader scrolls to the chart | The text-only file starts no Scene frame. The chart draws only when it comes within one viewport height: before the scroll, no Scene frame exists. The chart slot keeps its size, so nothing shifts. | 5 |
| S-012 | A chart with more marks than the chart limit, and a chart that names an absent dataset | The viewer shows them | Each shows a status line with its own reason, its title and its description. The first also shows its data table. | 5 |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `@tavola/core` MUST export `parseDatasetCsv(csv, fields)`. It follows the dialect and the lexical forms of [dataset CSV](../../docs/spec/dataset-csv.md#1-dialect), never guesses, and returns typed columns or errors with row and column. SL-76 builds its `content` rules on it. |
| FR-002 | The view MUST resolve a chart's `data`: a dataset id in the file, or an inline mapping with `fields` and `csv`. |
| FR-003 | The view MUST show a `dataset` block with `display: table` as [components §3](../../docs/architecture/components.md#3-the-dataset-block) gives: caption, sort, number format, alignment, row limit and "Show all". A block with `display: none` shows no table. |
| FR-004 | "Copy as CSV" MUST write RFC 4180 text with each field in double quotes and each typed value in its lexical form. It puts `'` before each column name and `string` cell that starts with a formula starter of components §3. |
| FR-005 | `@tavola/chart` MUST compile each of the six chart types by the [compiler rules](../../docs/spec/engine-config.md#22-compiler-rules). The renderer does the aggregate, the fold, the sort, the stack share and the pie shares. |
| FR-006 | The compiler MUST check each spec against the [locked Vega-Lite profile](../../docs/spec/engine-config.md#21-the-locked-vega-lite-profile) before the view sends it. A rejected spec gives the failure display of FR-012. |
| FR-007 | `chart.js` MUST hold Vega-Lite, Vega, vega-interpreter and the Vega-to-scene code as a frame bundle. Vega runs in the Scene frame Worker as [engine config §2.3](../../docs/spec/engine-config.md#23-vega-run-in-the-worker) gives. |
| FR-008 | The view MUST check each scene by [scene format §3](../../docs/spec/scene-format.md#3-scene-check), within the counts of [pins §10](../../docs/architecture/pins.md#10-resource-limits). It builds SVG only by scene format §4. |
| FR-009 | Each chart MUST meet [components §8](../../docs/architecture/components.md#8-accessibility), except the detail panel of SL-79. The title and the description are the visible caption and the accessible name and description. |
| FR-010 | `@tavola/chart` MUST export `ChartThemeConfig`, the theme object of the [brief](brief.md#2-lane-and-appetite). With no theme object, charts use a default object that matches the doc view tokens. The view draws charts again after a change of colour scheme. |
| FR-011 | The default chart style MUST have a grid on the value axis only and no axis domain lines. Axis text is muted, and lines end in direct labels. Bar end radius is at most half the bar width. |
| FR-012 | A chart that fails a check, a limit or the chart time limit MUST show a failure display. It holds a status line with one reason, the title, the description and, when the chart's data resolves, the data table. |
| FR-013 | The view MUST load `chart.js` by the load rule of [browser §6](../../docs/architecture/browser.md#6-bundle-chunks). The build MUST fail when `chart.js` or the viewer file passes its budget in [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets). |

## 4. Non-goals

- No detail panel, line guide, arrow keys, touch focus, live region or table cell detail: SL-79.
- No new `chart` keys: SL-80. No value colour, legend filter or motion: O64.
- No theme compiler or theme files: SL-22. No `content` or `ref` rules: SL-76.
- No external data, pre-render, PDF, deck, Firefox or WebKit. The brief names their slices.

## 5. Edge cases

- A chart that names a dataset id that the file does not hold shows the failure display, with the reason.
- A CSV value in a wrong form fails only its block. Other blocks still draw.
- A pie whose values sum to 0 shows the failure display.
- A sum beyond the largest double shows the failure display. A sum whose running total only passes it keeps its finite result.
- A `dataset` with `display: none` and no chart that uses it shows nothing. SL-76 reports `ref.dataset-unused`.
- A file of a newer minor version with an unknown chart `type` shows the failure display.

## 6. Open questions

None. The project lead approved the brief and chose SL-80 for annotations on 29 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the bundle and the test strategy.
- [Browser §1](../../docs/architecture/browser.md#1-frames-and-data-flow): the frames and the data flow.
