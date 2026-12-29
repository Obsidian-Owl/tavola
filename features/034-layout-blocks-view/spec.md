# Spec: the doc view draws the layout blocks

> **Summary**
> - **What:** the doc view draws grids and cards, collapsible sections, contents lists and kpi tiles. A grid can mark one card as highlighted, and a kpi tile can carry a trend line.
> - **Who:** writers and agents who lay out reports, readers on wide and narrow screens, the deck session (SL-33) and the project lead.
> - **Decision:** two format items join the layout blocks: `highlight` on a `grid` and `trend` on a kpi tile (U83). Layout is CSS only, with no size reads in script.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [layout blocks](../../docs/spec/layout-blocks.md#1-layout-containers), [views and deck §8](../../docs/architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view).

## 1. Journey

```mermaid
journey
  accTitle: A reader opens a report that uses layout blocks
  accDescr: A writer adds a contents list, kpi tiles with trend lines, a grid with one highlighted card, and a closed details section. A reader opens it on a wide screen and on a phone, opens the section, finds text in it and prints it.
  title A reader opens a report that uses layout blocks
  section Write
    Add kpi tiles with trend lines: 4: Writer
    Add a grid of cards and highlight one: 4: Writer
  section Read
    Scan the tiles and the cards side by side: 5: Reader
    Read the same page stacked on a phone: 4: Reader
    Jump through the contents list: 5: Reader
    Open a section, or find text in it: 4: Reader
  section Print
    Print with every section open: 4: Reader
```

## 2. Scenarios

S-001 and S-002 have layer 3 tests: the `lay` cases run through the Node adapter. S-003 to S-010 have layer 5 tests in Chromium, on the built `tavola-viewer.html` from a `file:` URL. S-011 is layer 6.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The new `lay-grid-*` cases for `highlight`: a card number, a cell number, zero, a number past the last card, a word and a leading zero | The harness runs them | Every case passes. A number from 1 to the count of cards, or of cells with no card heading, gives `status` `ok`. Every other value gives `invalid`. | 3, from the plan |
| S-002 | The new `lay-kpi-*` cases for `trend`: 2 and 52 numbers, 1 and 53 numbers, a quoted string item, and a mapping | The harness runs them | Every case passes. Only a list of 2 to 52 numbers gives `status` `ok`. | 3, from the plan |
| S-003 | A grid with a lead, three `###` cards and a `####` inside one card, and a grid of plain paragraphs | The reader opens it at 1440 and at 390 px wide | At 1440 px the lead spans the grid, and the cards stand in one row, each holding its heading and its blocks. The `####` stays inside its card. Each paragraph of the second grid is one cell. At 390 px every card and cell stacks in one column. | 5 |
| S-004 | Grids with `columns` 1 to 4, a grid of five cards with no `columns`, and a grid with `highlight=2` | The reader opens it at 1440 px | Each grid has its asked column count. The grid of five has 3 columns. A grid of 3 or more columns is wider than the measure, and at most the wide content width. Only card 2 of the last grid has the highlight edge and surface. | 5 |
| S-005 | A closed `details`, one with `open=true` and one inside a card | The reader opens it, clicks a summary, then prints | Each summary shows its label. The closed sections start closed, and the open one starts open. A click opens a section. Each closed section is a native disclosure with no `hidden` attribute and no `display: none`, so the browser's find in page opens it. Print media shows the content of every section. | 5 |
| S-006 | A `toc` with no attributes, one with `depth=3` and a label, and headings of levels 1 to 4 | The reader opens it | The first list holds the level 2 headings. The second holds levels 2 and 3, under its label. Neither holds the H1. Each link goes to its heading. | 5 |
| S-007 | A kpi block with a title, a description and four tiles: tones `good`, `bad` and `neutral`, one with no tone and two with `trend` | The reader opens it in light and dark | Each tile shows its label, its value in the display type and its change text. A `good` change has the `positive` colour mark, and a `bad` one the `negative` mark. A tile with `trend` draws a line, with a text alternative that names its first and last values. | 5 |
| S-008 | An invalid `grid`, `details`, `toc` and `kpi` block | The reader opens it | Each invalid container shows its label as a paragraph, then its children in place (format §9). The invalid kpi block shows its source fallback. | 5 |
| S-009 | Layout blocks whose labels, headings, titles and tile texts hold tag characters, a bidi override, HTML tags and words that copy a viewer notice | The reader opens it | Each text reaches the page as written, as text in the article, so SL-73 can mark its hidden carriers in place. No HTML tag becomes an element. No element in a layout block has a viewer chrome class or role. | 5 |
| S-010 | A file of about 200 KiB made of layout blocks: grids, kpi rows, sections and contents lists | The reader opens it at 390 px with a 4 times CPU throttle | The first screen shows within 2 s, the same limit as 028/S-012 | 5 |
| S-011 | The layout fixtures of S-003 to S-008 | axe-core checks each page, in light and in dark | It finds zero serious or critical issues | 6 |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | A `grid` MUST take a `highlight` attribute. Its value is a number from 1 to the count of cards, or of cells when the grid has no card heading. It has no leading zero. Any other value gives `status` `invalid`. |
| FR-002 | A kpi tile MUST take an optional `trend`: a list of 2 to 52 numbers, oldest first. Any other `trend` gives `status` `invalid`. |
| FR-003 | The doc view MUST draw a `grid` with `status` `ok` as a grid. The lead spans the grid. Each card holds its heading and the blocks up to the next card heading. With no card heading, each child is one cell. |
| FR-004 | A grid MUST use its `columns` value. With no `columns`, it uses the count of cards or cells, up to 3. Below 600 px every grid has one column. A grid of 3 or more columns uses up to the wide content width of pins §15. |
| FR-005 | The card or cell that `highlight` names MUST get an accent edge and a raised surface, from the theme's `accent` and `surface` roles. The card's own text states why it stands out. |
| FR-006 | The doc view MUST draw a `details` with `status` `ok` as a native disclosure, with its label as the summary. It starts closed unless `open` is `true`. Find in page and print MUST show its content (security §8). |
| FR-007 | The doc view MUST draw a `toc` with `status` `ok` as a `nav` of links. Its label, or "Contents in the document", names it. It lists headings of level 2 to `depth`, in document order. |
| FR-008 | The doc view MUST draw a kpi block with `status` `ok` as a titled row of tiles. A value uses the display font of the theme. A `tone` adds a mark in the `positive`, `negative` or `muted` role beside the change text. |
| FR-009 | A tile with `trend` MUST draw a line of its values in an inline SVG, built by viewer code. The SVG is hidden from assistive tools, and a text alternative names the point count and the first and last values. |
| FR-010 | A layout container with `status` `invalid` MUST show by R-LAY-103, and an invalid kpi block by packaging §5 |
| FR-011 | Each title, label, summary, heading and tile text MUST reach the page as text, through the builders of the doc view. So the markers of SL-73 will stand in place, and no layout block draws viewer chrome. |
| FR-012 | Layout MUST come from the style sheet alone. No layout code reads a size or a computed style while the page loads. |

## 4. Non-goals

- No deck cells or slide layouts: SL-33 owns them.
- No timeline block and no sticky step figure.
- No change to titled callouts, which SL-21 already draws.
- No new theme token, and no chart engine for trend lines.

## 5. Edge cases

- A grid in a list item, a quote, an alert or a `details` keeps the measure of its parent. Only a grid at the top of the article goes wide.
- A card heading keeps its id, so the side contents panel and a `toc` still link to it.
- A `highlight` on an invalid grid draws nothing, because the fallback draws no grid.
- A `trend` whose values are all equal draws a flat line in the middle of its box.
- A `toc` with no headings in range draws its label and an empty list note: "No sections to list".
- A print opens every `details` and keeps the reader's open state after it.

## 6. Open questions

None. The project lead approved the brief and both format items on 30 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the case set and the test strategy.
- [Layout blocks §7](../../docs/spec/layout-blocks.md#7-viewer-rules): the viewer rules this slice meets.
