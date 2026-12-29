# Plan: the doc view draws the layout blocks

> **Summary**
> - **What:** a `highlight` check in the core layout pass and a `trend` list in the kpi schema. `@tavola/view` gains layout builders and a layout style sheet.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** layout comes from CSS alone, and every block text goes through the existing inline builders. The trend line is SVG built through DOM properties, with no attribute writes (U83).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md), [research](research.md).

## 1. Approach

**Format.** `buildLayoutBlocks` in `packages/core/src/blocks/` gains one check: a `grid` with `highlight` needs a value from 1 to its card count, with no leading zero. The tile of [kpi.schema.json](../../docs/spec/schemas/kpi.schema.json) gains `trend`: an array of 2 to 52 numbers. Layout blocks §2 and §5 gain the rows R-LAY-207 and R-LAY-505 and their examples, which `mise run spec:extract` turns into `lay-highlight-*` and `lay-trend-*` cases.

**Viewer.** A new `packages/view/src/doc/build-layout.ts` holds four builders, which `BlockBuilder` calls for a `container` or `richBlock` with `status` `ok`. Each takes the block builder, so children and inline text use the code that SL-21 checked.

| Block | DOM | Notes |
|---|---|---|
| `grid` | `div.tav-grid.tav-columns-N`, then `div.tav-grid-lead`, then `section.tav-card` or `div.tav-cell` | The builder splits the children at each heading of the card level. N is the asked count, or the count of cards up to 3, and sets `--tav-columns`. `.tav-grid-wide` marks 3 or more columns. `.tav-card-highlight` marks the `highlight` card. |
| `details` | `details.tav-details` with `summary` | `open` is a DOM property. A print rule shows `::details-content`. |
| `toc` | `nav.tav-toc` with a heading paragraph and an `ol` of links | It reuses `findContentsEntries`, with a depth from 2 to 6, and drops level 1. |
| `kpi` | `figure.tav-kpi`, `figcaption`, then `ul.tav-kpi-tiles` of `li.tav-kpi-tile` | A tile holds label, value, change and trend. A `tone` adds a mark with the class `tav-tone-good`, `-bad` or `-neutral`, which the style sheet maps to a status role. |

`draw-trend.ts` scales the values into a 100 by 24 box and builds an `svg` and a `polyline` with `createElementNS`. It sets `viewBox` and `points` through the SVG DOM, so the sink lint needs no exception. A visually hidden span holds the text alternative.

`layout.css` holds every new rule, and `build-viewer.ts` adds it to its style list. Grids use CSS grid with `repeat(var(--tav-columns), minmax(0, 1fr))`. A media query below 600 px sets one column. A top-level grid of 3 or more columns takes the wide content width. No builder reads a size, so S-010 adds no layout pass while the page loads.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The core layout pass checks highlight, and the kpi schema checks trend. The view block builder calls the new layout builders, which reuse the inline builders and draw the trend line.
  C["core: buildLayoutBlocks"] --> T["tree with status"]
  S["kpi schema: trend"] --> T
  T --> B["view: BlockBuilder"]
  B --> L["build-layout.ts"]
  L --> I["inline builders"]
  L --> D["draw-trend.ts"]
  L --> Y["layout.css"]
```

| Item | Value |
|---|---|
| CALM change | None. The `view` node keeps its `typed-dom` control: block text reaches the page through `textContent` only. |
| Decision records | U83: `highlight` on a `grid`, and `trend` on a kpi tile. |
| Docs | Layout blocks §2, §5 and §7, the kpi schema, the glossary U range, the register and the roadmap row |
| Impact | `packages/core/` and `packages/view/` (high risk), `docs/spec/`, `conformance/cases/lay/`, the root `package.json` and the lockfile |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001, S-002 | 3 | `tools/factory/test/scenarios/layout-view-format.test.ts` |
| S-003 to S-009 | 5 | `packages/view/test/browser/layout-blocks.spec.ts` |
| S-010 | 5 | `packages/view/test/browser/layout-speed.spec.ts`, in the `view-speed` project |
| S-011 | 6 | `packages/view/test/browser/layout-axe.spec.ts` |

Fixtures are `layout-*.tavola.md.txt` files in `packages/view/test/browser/fixtures/`. A unit test covers the trend scaling, flat lines included.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `@axe-core/playwright` 4.14.1 as a root dev dependency | S-011 | No other tool gives the axe-core gate that the roadmap row names |
| A second style sheet file | S-003 to S-008 | One file would grow the chart merge conflict with PR 61 |
| An SVG trend line in viewer code | S-007, U83 | The chart engine runs in a frame, and a frame for each tile costs far more |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `buildGrid`, `buildDetails`, `buildToc`, `buildKpi` | Layout block, Card | `buildContents`, `buildTable` |
| `drawTrend` | Tile; the glossary is at its word budget, so layout blocks §5 defines `trend` | `renderChartSvg` on PR 61 |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No deck cells and no layout engine in script. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Native `details`, CSS grid and the SVG DOM, with no wrapper. |
| Appetite: forecast of code and config | Forecast 950 of 950, as in the brief. Measured before review: 544 code and config, 481 tests and 440 test data. CSS was 253 of the 544. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
