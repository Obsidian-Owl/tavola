# Brief: dataset and chart blocks in the viewer

> **Summary**
> - **What:** the viewer shows a `chart` or `dataset` block only as its title and source text. A reader sees no chart and no table.
> - **Who:** readers of Tavola files with data, the agents that write them, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,500 lines of code and config. Chart interaction moves to SL-79. The annotation keys that SL-77 asks for go to SL-80, if the project lead chooses a format change.

**Status:** approved by the project lead on 29 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [components §3 and §4](../../docs/architecture/components.md#3-the-dataset-block), [engine config §2](../../docs/spec/engine-config.md#2-vega-lite-and-vega), [scene format](../../docs/spec/scene-format.md#2-scene-types).

## 1. Problem

SL-21 shows each rich block as a figure with a title and a closed "Show source" disclosure. No code reads a dataset's CSV text, compiles a chart, or draws a scene. Tavola competes with agent HTML on how a document looks (U68). The SL-77 experiment found the stock chart style to be one of the main gaps against crafted HTML and CSS. That finding is provisional, from one judge model.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-23 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#6-m2-renderer-and-validator)), cut down by the split below |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about ten scenarios. The CALM model gains the chart time limit and the scene check as controls. |
| Appetite | 1,500 changed lines of code and config: typed data about 450, chart compiler about 550, chart drawing about 500 |
| Forecast | 1,500 code and config, 770 tests, 600 test data and 860 review fixes: 3,730 in total. The closest slice is SL-21 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.51 of code. The test data is about 15 chart and dataset files of 40 lines. |
| Risk class | high: `packages/`, `calm/`, `mise.toml` and `pnpm-lock.yaml` |

The slice has three parts:

- **Typed data.** A strict reader of the [dataset CSV](../../docs/spec/dataset-csv.md#1-dialect) dialect in `@tavola/core` turns `csv` text into typed columns. The SL-76 row names this reader, but a chart needs it first. So this slice builds it, and SL-76 keeps the `content` rules that use it. The doc view shows a `dataset` block as a captioned, sortable table with number formats. It adds "Show all rows", and "Copy as CSV" with the formula guard.
- **Chart compiler.** `@tavola/chart` resolves the data and does the aggregate, the fold of a `y` list, the sort and the pie shares. It writes the locked Vega-Lite spec of the six chart types and checks it against the profile. A crafted default style sits under the theme object of SL-22. It has a value-axis grid, no axis lines, direct line labels and muted axis text.
- **Chart drawing.** `chart.js` holds Vega-Lite, Vega, vega-interpreter and the Vega-to-scene code as a frame bundle. Vega runs in the Scene frame Worker, within the 2 s chart limit. The view checks each scene, builds SVG from it, and adds the ARIA roles, labels and the "Show data" table. A failed chart shows its title, description and data table.

**Theme boundary (agreed with SL-22).** `@tavola/chart` exports `ChartThemeConfig`. The theme compiler of SL-22 writes one such object for each mode context, with 6-digit hex colours and `bar.cornerRadiusEnd`. The view passes it in and draws again after a change of colour scheme. Until SL-22 merges, charts use a default object that matches the doc view tokens.

## 3. What SL-77 asks of charts

| Need from SL-77 | Today's format | Where |
|---|---|---|
| Sorted horizontal bar, donut, multi-series line, area, value labels | Allowed | This slice |
| Crafted chart style | Allowed: the renderer chooses the style | This slice |
| Reference lines and bands, point notes (peak mark), trend line, scatter point labels, a shared scale for a grid of charts | Format change: new optional `chart` keys | SL-80, if chosen |
| Colour that marks a value (heat) | Format and scene change: a scene has no gradients for a legend | O64 |
| Legend filter | No file change, but components §4 rules it out of v1 | O64 |
| Motion | Components §8 rules it out of v1. SL-77 classes it Out. | O64 |

The spec freezes at 0.9 (SL-43), so SL-80 can add keys to `chart` 1.0 itself.

## 4. Non-goals

- No hover or focus panel, line guide, arrow-key moves, touch focus or live region: SL-79 owns them. This slice gives one tab stop and "Show data".
- No new `chart` keys or chart types. Any format change waits for SL-80.
- No theme compiler, theme files or fonts: SL-22 owns them.
- No `content` or `ref` validator rules: SL-76 owns them, on this slice's reader.
- No external data refresh, pre-render, PDF or deck: SL-30, SL-36, SL-35 and SL-33 own them.
- No Firefox or WebKit runs: SL-26 owns them.

## 5. Risks

| Risk | Effect | Response |
|---|---|---|
| `chart.js` passes its 300 KiB gzip budget; EXP-06 measured 277 KiB before the scene code | The release breaks a budget | The budget check reads the esbuild metafile. The scene code stays small. |
| Vega falls back to its expression code generator | A chart needs `'unsafe-eval'` | The Scene frame CSP has no `'unsafe-eval'`, and the browser case of conformance §3 runs |
| A file string reaches a Vega expression | Script from the file can run | The C66 case compiles every chart type and searches each expression property |
| The style still looks stock | SL-77 shows the same gap | The verify report shows the six types in light and dark beside SL-77's chart exemplars |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 6. Approval

The project lead approved the brief as drafted, with the split, on 29 December 2026. Chart interaction moves to SL-79, and SL-76 uses this slice's reader. The project lead also chose chart annotations as the next slice, SL-80. U82 records both choices. Next: `/speckit-specify`.
