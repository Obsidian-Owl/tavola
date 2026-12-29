# Brief: the doc view draws the layout blocks

> **Summary**
> - **What:** the viewer shows each layout block as a plain container, so a grid, a card, a kpi row, a collapsible section and a contents list all look like loose text.
> - **Who:** writers and agents who lay out reports, readers on wide and narrow screens, the deck session (SL-33) and the project lead.
> - **Decision:** Feature lane, with an appetite of 950 lines of code and config. It adds two small format items from EXP-23: a highlighted card and a kpi trend line.

**Status:** approved as drafted by the project lead on 30 December 2026. **Read next:** [layout blocks](../../docs/spec/layout-blocks.md#1-layout-containers), [views and deck §8](../../docs/architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view), [security §8](../../docs/architecture/security.md#8-hidden-content-and-agent-input).

## 1. Problem

SL-62 gave the six layout blocks their syntax, tree and status. The SL-21 viewer still draws a `grid`, `details` or `toc` as a label and loose children. A `kpi` block shows only its source. Titled callouts already draw, so this slice leaves them alone.

EXP-23 matched 23 needs of its briefs to SL-63. Eighteen are Planned, so this slice meets them by drawing the blocks. Five are gaps. Two of them are small: a sparkline in a kpi tile (B1 N12), and one card marked as highlighted (B4 N09, B8 N01). Both need a format change. The other three, a timeline block and a sticky step figure, are large and stay out.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-63 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about nine scenarios. The plan records owner decision U83. |
| Appetite | 950 changed lines of code and config: grid and cards about 260, collapsible sections and contents lists about 150, kpi tiles about 200, wiring and the axe-core gate about 60, and the two format items about 180 |
| Forecast | 950 code and config, 480 tests, 540 test data and 590 review fixes: 2,560 in total. The closest slice is SL-21 ([size log](../../docs/architecture/size-log.md#1-rows)), the first `packages/view/` feature, with tests at 0.51 of code. Test data is six viewer fixtures and about eight new `lay` cases. |
| Risk class | high: `packages/view/` and `packages/core/` |

The last three viewer slices grew to 1.4 to 2.6 times their appetite. So this brief counts CSS with code, and keeps the two format items apart in the count. Without them, the appetite is 770.

The slice has three parts:

- **Layout containers.** A `grid` draws its lead at full width, then one card per card heading, or one cell per child. It takes `columns`, or picks a count from the cards and the width, and stacks on a narrow screen. A grid of three or more columns uses the wide content width. A `details` section is a native disclosure, closed unless `open` is `true`. Find in page and print open it, as security §8 requires. A `toc` draws a list of links at its place, from level 2 to its `depth`, under its label. A block with `status` `invalid` keeps the format §9 fallback.
- **KPI tiles.** A `kpi` block draws a row of tiles, with its title and description. Each tile shows its label, its value in the display type of SL-22, and its change text. A `tone` adds the `positive` or `negative` colour role beside the change text, never in place of it. A `kpi` block with `status` `invalid` keeps its source fallback.
- **Format items and the axe-core gate.** See the list below. A browser test runs axe-core on each layout fixture, in light and dark, and needs zero serious or critical issues. It adds `@axe-core/playwright` 4.14.1, as [pins §7.1](../../docs/architecture/pins.md#71-pinned-tools) already names.

The project lead chose both format items on 30 December 2026:

1. **Highlighted card.** A `grid` takes `highlight=N`, the number of one card, from 1 to the pins limit of 24. That card gets an accent edge and a raised surface. The card's own text states why, such as "Recommended", by the colour rule of layout blocks §7. A bad value gives `status` `invalid`.
2. **KPI trend.** A tile takes an optional `trend` list of 2 to 52 numbers, oldest first. The viewer draws a small line beside the value, and gives it a text alternative with the first and last values. Viewer code draws it, not the chart engine.

## 3. Non-goals

- No deck cells or slide layouts: SL-33 owns them.
- No timeline block and no sticky step figure. They stay gaps for a later slice.
- No change to titled callouts, which SL-21 already draws.
- No chart in a card or a tile beyond what SL-23 draws in any block.
- No new theme token. Cards and tiles use the surface, border, radius, display and status roles of SL-22.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Charts (PR 61) also change `build-block.ts` and the doc view style sheet | Merge conflicts | Layout code goes in new files: `build-layout.ts` and `layout.css`. `build-block.ts` gains about ten lines. Main merges in after PR 61 lands. |
| Layout code forces a layout pass while the page loads | 028/S-012 goes over 2 s | Layout is CSS only, with no size reads in script. Main's first screen is about 950 ms here at 4 times throttle. A new scenario times a long file of layout blocks against the same 2 s limit. |
| The view script grows past its budget | The build fails | Main's view script is 100.5 KiB gzip, of 120. The layout code adds about 4 KiB. The budget check reads each build. |
| A label, title or tile text looks like a viewer notice | A reader trusts a false notice | All block text is built as document text, in the document's type. Hidden-carrier markers stay in place. A security case tries this. |
| A closed section hides text from print or search | Security §8 fails | A native disclosure opens for find in page. Print opens every section, and a browser test proves both. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 30 December 2026. They chose both format items, which the plan records in U83. Next: `/speckit-specify`.
