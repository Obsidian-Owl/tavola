# B1 R2 notes: HTML and CSS, no script

Entry: `index.html` (one file, about 370 kB with fonts inlined as base64 WOFF2). No script of any kind; no network fetches.
Source: `src/template.html`, `src/charts.py` (writes static SVG charts at a desktop and a phone size) and `src/build.py` (`python3 -I src/build.py` rebuilds `index.html`). Fonts: Fraunces, Inter Tight and JetBrains Mono (OFL, from Fontsource), in `src/fonts/`.

Clip path: `#revenue-chart` (SVG), `#revenue-sep` (September point; hover shows a CSS tooltip), `#regions-chart`, `#region-nsw` (hover turns the bar orange and shows a tooltip), `#end`. All actions work at 1440 px.

## Needs

| Need | Met | How |
|---|---|---|
| N01 title band | Yes | Navy band, logo mark, title, period, audience, date, drawn harbour scene |
| N02 KPI tiles | Yes | Value, change chip with arrow, green or red tone |
| N03 revenue line | Yes | SVG line and area with quarter bands |
| N04 region bars | Yes | Sorted CSS bars |
| N05 donut | Yes | SVG donut with legend; hover a slice or legend row (CSS `:has`) |
| N06 fuel vs surcharge with gap | Yes | Two lines, hatched gap, bracket and "The gap" label, 250 c risk line |
| N07 named-point annotation | Yes | "September, AUD 145.3 m" on the revenue chart |
| N08 data table | Yes | Right-aligned numbers, coloured delta chips |
| N09 two-column cards | Yes | Went well and Risks cards |
| N10 asks callout | Yes | Dark callout with two ask cards |
| N11 brand palette and fonts | Yes | Harbour palette and bundled fonts |
| N12 sparkline | Yes | Revenue by month; the other tiles show a Q2-to-Q3 slope (the brief gives only two points) |
| N13 hover detail | Yes | CSS tooltips on points, bars and donut; points are focusable |
| N14 dark mode | Yes | `prefers-color-scheme` |
| N15 phone layout | Yes | Grids stack; charts switch to a phone-size SVG |
| N16 entrance motion | Partly | CSS scroll-driven animations (`animation-timeline: view()`): works in Chromium, no motion elsewhere; off under reduced motion |
| N17 sticky nav | Partly | Sticky, but no active-section state without script |

Limits of the rung: tooltips cannot follow the pointer; no shared hover between charts; charts are fixed SVGs that scale with the viewBox, with only two sizes.

## Polish rounds

Round 1: (1) fuel axis label spilled outside the card; (2) stat cells in the fuel card drew stray borders (selector hit inner divs); (3) September note collided with the Q3 band label; (4) Q2 band read as muddy; (5) "Largest" flag wrapped the NSW label; (6) ask cards repeated the ask text; (7) harbour art's sea patch showed hard edges; (8) headline left the right half empty; (9) sparklines did not fill their tiles; (10) headline too small for the page.
Round 2: (1) September note sat on the line; (2) fleet-lease swatch vanished in dark mode; (3) phone September note overlapped the line; (4) phone fuel chart lost its gap label; (5) table measure column too narrow; (6) hero title broke badly at 390 px; (7) harbour art too large on phone; (8) table chips wrapped on phone; (9) teal accent too dim in the dark ask band; (10) ask figure too big on phone.
Round 3: (1) revenue tooltip clipped its text; (2) tooltip on the last point overflowed right, so it now opens to the left; (3) clip hover landed on August because the tooltip widened the hover group, so the id moved to the September dot; (4) annotation hid under the tooltip; (5) sea patch still visible, removed; (6) phone nav cut words with no hint, added a fade; (7) headline and margin line now sit side by side with an orange rule; (8 to 10) checked 1440 and 390 px in light and dark and the clip path; no further faults worth the risk.
