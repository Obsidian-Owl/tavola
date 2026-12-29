# Plan: dataset and chart blocks in the viewer

> **Summary**
> - **What:** a CSV parser in `@tavola/core`, the chart compiler and frame bundle in `@tavola/chart`, and tables, the scene check and SVG in `@tavola/view`.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** the compiler runs in the page and the frame bundle runs in the Scene frame Worker. The page never runs Vega, and the Worker never sees file text other than column values and titles.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-findings), [tasks](tasks.md).

## 1. Approach

**Typed data.** `packages/core/src/blocks/parse-dataset-csv.ts` exports `parseDatasetCsv(csv, fields)`. One pass over the text follows the dialect and the lexical forms of [dataset CSV](../../docs/spec/dataset-csv.md#1-dialect). It returns `{ table: { columns, rows }, diagnostics }` with typed cells, or `{ diagnostics }` with row and column alone. Over a `dataset` limit of pins §10, it gives one diagnostic and no table. It never throws for bad input. Dates stay as their lexical text, with an epoch millisecond value beside them for charts.

**Dataset tables.** `packages/view/src/chart/build-dataset.ts` builds the table of FR-003 from the parsed rows. It sorts each column by its typed value, with absent values last. Number cells use `Intl.NumberFormat` in the document language. "Copy as CSV" writes the text of FR-004 with `navigator.clipboard.writeText`.

**Chart compiler.** `@tavola/chart` holds two entry points. The page entry exports `buildChartSpec(block, table, theme)`, `assertLockedSpec(spec)`, `ChartThemeConfig` and `DEFAULT_CHART_THEME`. It does the data work of compiler rules 1 to 3 in plain code, then writes one unit or layered spec for each type. The base style of FR-011 sits under the theme object. `assertLockedSpec` walks the spec against the allow-lists of engine config §2.1, and throws on any other key.

**Frame bundle.** The Worker entry `packages/chart/src/frame/run-vega.ts` takes `{ spec, columns }`. `buildVegaSpec` compiles it with Vega-Lite. The Worker runs Vega as engine config §2.3 gives, and walks the scenegraph with `toScene`. A path context replays each Vega path generator into scene path commands, so no code reads an SVG path string. `toScene` writes a `details` entry for each data mark from `_row`, the column titles and their number formats. Hex colours that match the theme object become colour roles.

**Drawing.** `packages/view/src/chart/draw-charts.ts` finds each `chart` block. It reserves a slot at the default chart size, and an `IntersectionObserver` starts the draw within one viewport height. One Scene frame serves all charts, one request at a time.

A timer ends a request at the 2 s chart limit, removes the frame and mounts a new one. `parse-scene.ts` is the scene check of FR-008, and `render-chart-svg.ts` builds SVG by scene format §4. A colour role resolves to the theme hex of the current colour scheme. A `matchMedia` listener draws again from the cached scenes after a scheme change.

**Failure display.** Each failure gives one reason, such as "The chart has more marks than the viewer can draw". The block then shows its caption and the data table, from the same table builder.

**Build.** `build-viewer.ts` bundles the frame entry to a string. The viewer page holds it in a `text/plain` data block after the viewer script, so the page never runs it. The view reads the block text and posts it to the frame. The viewer CSP adds the frame boot script hash, because a `srcdoc` frame inherits the page policy ([browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode)). The build measures `chart.js` as the frame bundle, and fails above 300 KiB gzip. The compiler sits in the viewer script ([browser §6](../../docs/architecture/browser.md#6-bundle-chunks)).

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: The view reads dataset CSV through core and asks the chart node to compile each chart. The view sends the checked spec to the Scene frame, which runs the chart frame bundle and returns a scene. The view checks the scene and draws SVG.
  V["view: dataset tables, scene check, SVG"] -->|"parseDatasetCsv"| K["core"]
  V -->|"buildChartSpec, assertLockedSpec"| C["chart: compiler"]
  V -->|"checked spec, column titles"| S["scene-frame: Vega Worker"]
  S -->|"scene JSON"| V
  C -.->|"frame bundle string"| S
```

| Item | Value |
|---|---|
| CALM change | `chart` gains decision CMP-04 and the control `locked-profile`, home engine config §2.1. `view` gains decision SEC-13 and the controls `scene-check` (home scene format §3) and `chart-time-limit` under SEC-17 (home pins §10). |
| Decision records | U82 records the three slices and the roadmap budget. C72 records the home of the chart compiler until SL-26, and C73 the CSV cell count. No other decision changes. |
| Scene types | They sit in `@tavola/chart` for now, as the only producer. When the diagram converter of SL-24 needs them, they move to a package that both producers share. |
| Docs | Pins §5: Vega and vega-interpreter move to the newest patch that clears the 7-day release age ([research](research.md#1-findings)). Pins §8: the measured size of `chart.js`. `ChartThemeConfig` is the output of the Theme compiler, a glossary term, so it needs no new row. Roadmap: SL-23 Done at the end. |
| Impact | `packages/chart/` (new), with the Vega modules `vega-dataflow`, `vega-encode`, `vega-parser`, `vega-scenegraph`, `vega-transforms`, `vega-util`, `vega-view` and `vega-view-transforms`, `packages/core/src/blocks/`, `packages/view/`, `conformance/browser/`, `calm/`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json`, `knip.json`, `mise.toml` |

## 3. Test strategy

Layer 3 tests import the built packages through `pathToFileURL`. Layer 5 tests open the built `tavola-viewer.html` from a `file:` URL and set a fixture on the picker input. Fixtures sit in `packages/view/test/browser/fixtures/charts/`.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/dataset-csv.test.ts` |
| S-002, S-003 | 5 | `packages/view/test/browser/dataset-table.spec.ts` |
| S-004 | 5 | `conformance/browser/scene-frame.spec.ts` |
| S-005, S-006, S-007 | 3 | `tools/factory/test/scenarios/chart-compiler.test.ts` |
| S-008 | 3 | `tools/factory/test/scenarios/scene-check.test.ts` |
| S-009, S-010 | 5 | `packages/view/test/browser/chart-draw.spec.ts` |
| S-011, S-012 | 5 | `packages/view/test/browser/chart-load.spec.ts` |

Layer 1 unit tests in `packages/chart/test/unit/` cover the path context and the colour role map. A unit test with a fake frame proves the 2 s chart time limit, because no real chart runs that long.

The viewer now holds frame code, so four older tests change. A second red commit holds the first three test file changes:

- 028/S-009 expects the frame boot script hash in the viewer CSP, and reads the policies in the head only.
- The 028/S-005 fixture uses a `kpi` block as its rich block, because a `chart` block now draws.
- The 009 host page imports the frames module, because the view index now imports other packages.
- 031/S-009 reads the gzip size of the viewer file, because the frame bundle makes the raw file larger than the gzip budget of [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets). This change came with the merge of SL-22, after the red commits, so its spec row changed with it.

The verify report shows the seven chart fixtures of the six chart types in light and dark at 1,440 px (FR-011).

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Package `@tavola/chart`, with a page entry and a Worker entry | S-004 to S-007, BRW-04 | Chart code in `@tavola/view` breaks the CALM node and the `chart.js` bundle chunk |
| Dependencies `vega`, `vega-lite`, `vega-interpreter` | S-004, SEC-13 | No chart engine; the pins already name these three |
| A path context for Vega paths | S-008, scene format §2 | A parser of SVG path strings reads text from Vega |
| One Scene frame, one request at a time, remounted at the time limit | S-012, SEC-17 | One frame for each chart costs a Worker and the whole frame bundle of [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets) for each |
| A scene cache for redraw | S-010 | A new Vega run for each chart on each scheme change |
| The `chartThemes` option of `renderDocument` | FR-010 | None: the viewer passes the compiled theme of the file through it. SL-22 merged first, so this slice made the link. |
| `sideEffects: false` in `@tavola/core` and `@tavola/schemas` | S-004, pins §8 | Without it, esbuild keeps unused core and schema code in `chart.js` and the viewer script |
| A Vega build from its needed modules, with `vega` aliased to `vega-util` for Vega-Lite | S-004, pins §8, ENG-05 | The full `vega` import is 284 KiB of the 300 KiB budget, and ships the Unlicense `robust-predicates` ([research](research.md#1-findings)) |

## 5. Names

| New public name | Glossary term | Names searched |
|---|---|---|
| `parseDatasetCsv` | Dataset | `parse`, `parseAssetSection` |
| `buildChartSpec` | Chart compiler | `buildRichBlock` |
| `assertLockedSpec` | Locked Vega-Lite profile | none |
| `ChartThemeConfig`, `DEFAULT_CHART_THEME` | Theme compiler (its Vega-Lite output) | `Theme` in SL-22 |
| `buildVegaSpec` | Chart compiler | `buildChartSpec` |
| `toScene` | Scene | `toScene` in engine config §2.3 |
| `parseScene` | Scene check | none |
| `renderChartSvg` | Scene | `renderDocument` |
| `locked-profile`, `scene-check`, `chart-time-limit` | Safety ceiling | `viewer-time-limit` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No interaction code, no annotation keys and no extension host. The frame protocol carries one request shape. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Vega and DOM calls, with no chart wrapper or UI framework. One table builder serves datasets and failed charts. |
| Appetite: forecast of code and config | Warning. The forecast was about 1,500 of 1,500, and the build came to 3,892, 2.6 times the appetite ([size log](../../docs/architecture/size-log.md#1-rows)). The frame bundle, the path context and the scene check took three times their share, because Vega's scenegraph needs a full canvas stand-in. The cut weighed was to split the dataset table into its own slice, which saves about 300 lines. The project lead accepted about 3,900 lines (U82). |

## 7. Read next

- [Research](research.md#1-findings): versions, bundle size and the Worker run.
- [Tasks](tasks.md): the red tests, then the code.
