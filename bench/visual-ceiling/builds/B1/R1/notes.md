# B1 R1 notes: semantic HTML only

Entry: `index.html`. No `style` element, no `style` attribute, no script. Uses `align` on table cells for right-aligned numbers and `<meter>` for bar lengths.

Clip path: `#revenue-chart` (table), `#revenue-sep` (September row, `title` tooltip), `#regions-chart` (table), `#region-nsw` (row, `title` tooltip), `#end` (footer). All actions work. Hover shows only the browser's native `title` tooltip after a delay.

`review/shoot.cjs` takes the screens (also used by R2 to R4); `review/crop.py` splits long screens.

## Needs

| Need | Met | How, or why not |
|---|---|---|
| N01 title band | Partly | `header` with company, period and date; no band styling |
| N02 KPI tiles | Partly | `dl` with value, delta and ▲/▼ plus "good/bad" words; no colour |
| N03 revenue line | No | Table of nine months, with `meter` bars as a stand-in |
| N04 region bars | Partly | Sorted table with `meter` bars |
| N05 donut | No | Table with `meter` bars |
| N06 fuel vs surcharge with gap | Partly | Two-column table and a "The gap" sentence |
| N07 named-point annotation | Partly | `mark` on the September value |
| N08 data table | Yes | Right-aligned numbers, delta column |
| N09 two-column cards | Partly | Two `article` elements, stacked, not a grid |
| N10 asks callout | Partly | `blockquote` indent only |
| N11 brand palette and fonts | No | Needs CSS |
| N12 sparkline | No | Needs CSS or SVG |
| N13 hover detail | Partly | `title` attributes on rows |
| N14 dark mode | Partly | `meta name="color-scheme"` gives the browser's own dark colours |
| N15 phone layout | Yes | Single column flows at 390 px |
| N16 entrance motion | No | Needs CSS or script |
| N17 sticky nav | No | In-page link list only, not sticky |

## Polish rounds

Round 1: (1) no visual magnitude in any "chart" table, so added `meter` bars to revenue, regions and costs; (2) row headers centred; (3) numbers not aligned; (4) September highlight read as a stray arrow; (5) largest region not marked; (6) largest cost not marked; (7) EBIT unexplained, so added `abbr`; (8) column headers centred; (9) KPI list and table repeat each other (kept: the list is the tile stand-in); (10) no dark mode (met partly by `color-scheme`).
Round 2: (1) arrow labels wrapped at 390 px; (2) long column headers wrapped; (3) "Quarter" header too wide; (4) fuel headers too long; (5) meter bars too short to compare (scale set to 150); (6) region bar column unlabelled; (7) captions wrap at 390 px (left as they are); (8) footer link small (left as it is); (9) asks lack a box (cannot fix without CSS); (10) no fuel bars (two units do not share a scale, so left as a table).
Round 3: checked 1440 and 390 px, light and dark, and the clip path. The faults left need CSS, so they are out of scope for this rung (no colour, no chart shapes, no sticky nav, no motion).
