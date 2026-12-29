# B3 R1 notes: semantic HTML only

Entry: `index.html`. No `style` element, no `style` attribute, no script. Charts are tables.

## Needs met

- N01 Headline and standfirst, in an `hgroup`.
- N02 "3 to 29" as an `h2`, the largest type the browser gives without CSS. Partly met: it is not display type.
- N03 to N08 As tables with captions. Each value also has a native `<meter>` gauge, so the tables read as bar charts. The decade table has a note as its annotation. The 2016 to 2026 table has a trend column (least-squares fit).
- N09 Pull quote as `blockquote` with `mark`.
- N13 Partly met: the suburb and tree-cover rows have `title` text, so hovering a row shows a native tooltip.
- N14 Partly met: each `<meter>` has `low`, `high` and `optimum`, so the browser colours low, middle and high values differently.
- N15 Met through `<meta name="color-scheme" content="light dark">`: the browser's own dark colours apply.
- N16 Met through the viewport meta. The page reflows at 390 px.
- N17 Source and method section.

## Needs not met, and why

- N10 Map: no SVG or CSS drawing is allowed, so the map is the suburb table.
- N11 Narrow column with wide figures: there is no way to set widths without CSS.
- N12 Scrollytelling: needs CSS or script.
- N02 and N14 only in part, as above.

## Clip path

All actions work. Hover Harbour Flats: the row in the "Hot nights in 2026, by suburb" table shows its `title` tooltip. Hover Cape Ross: the row in the tree-cover table does the same.

## Polish rounds

R1 has few levers, so the rounds found fewer than ten faults that the rung rules let me fix.

1. Round 1: text block bars (█) were noisy for screen readers and uneven → native `<meter>` gauges; the headline and standfirst were loose paragraphs → `hgroup`; the pull quote did not stand out → `mark`; the "Bar" column header was vague → "Scale". Other faults (no map, no narrow column, no scrollytelling, no display type) are rung limits.
2. Round 2 (1440 and 390, light and dark): checked reflow, meter colours in the browser's dark mode, caption wrapping and the contents links. No new fixable faults.
3. Round 3: checked the clip path and the `title` text on each hovered row. No further fixes within the rung rules.
