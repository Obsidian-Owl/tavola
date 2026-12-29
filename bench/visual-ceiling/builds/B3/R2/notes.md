# B3 R2 notes: HTML and CSS, no script

Entry: `index.html`. One file. Fonts (Fraunces and Inter, OFL) are inlined as base64 WOFF2. All charts are inline SVG made from the brief's data. No script of any kind.

## Needs met

- N01 Night-sky hero with a 152 px Fraunces headline, kicker, date and standfirst.
- N02 "3 to 29" in display type, the 29 at up to 420 px.
- N03 Decade columns with an annotation for 1976–85 and for 2026.
- N04 2016 to 2026 line with a least-squares trend line.
- N05 Ranked bar chart of suburbs.
- N06 Scatter plot with a label on each point.
- N07 Step chart over columns for visits by nights in a row, with the fourth night picked out.
- N08 Three small multiples on one 0 to 15 scale.
- N09 Pull quote.
- N10 Invented SVG map of the seven suburbs, shaded by hot nights, with the harbour and a north arrow.
- N11 A named-line CSS grid gives a 38 rem text column and 76 rem wide figures.
- N12 Scrollytelling with CSS scroll-driven animations (`view-timeline`, `timeline-scope`): the sticky chart grows each decade column, then turns into the yearly line, then draws the trend line, as the five text steps pass.
- N13 Hover and keyboard focus with CSS only: tooltips on line points and scatter dots; on the suburb figure, `:has()` links the map and bars and shows a read-out panel.
- N14 One heat ramp, separate steps for light and dark, used in the stripes, columns, map, bars, dots and multiples, with a legend.
- N15 Dark mode through `prefers-color-scheme`.
- N16 Phone layout: each chart has a phone version with larger type; the sticky chart sits at the top and the steps pass under it.
- N17 Source and method section, and a "Show the data" table under each chart.

Extra: a hero band of 51 year stripes (each year before 2016 takes its decade's mean, as the caption says).

## Needs not met, or met in part

- N12 needs a browser with scroll-driven animations (Chromium 115 or later). Elsewhere the decade chart shows in its final state and the yearly line is hidden; the data tables still hold the numbers.
- N13 tooltips are drawn in the SVG and follow the mark, not the pointer.
- No motion on load: there is no script to start it.

## Clip path

All actions work at 1440 px. Hover Harbour Flats (bar): the map shape and bar are outlined, other suburbs fade, and the read-out shows "Harbour Flats, 41 hot nights, 8% tree cover". Hover Cape Ross (scatter dot): tooltip "Cape Ross, 38% tree cover, 12 hot nights".

## Polish rounds

1. Round 1: the subtitle hit the headline's descenders → more space; the visits chart was stretched by a class clash with the scrolly `.steps` → renamed; the scatter scaled to 1216 px with huge type → capped at 980 px; dark map labels sat dark on dark → per-mode label ink; coast edges were crude → more coast points and a harbour label; stripe year labels sat off their stripes → placed by position; the moon touched the masthead rule → moved; the 1976–85 annotation hit the axis → moved right with a leader; values in the small multiples showed only on hover → always shown; "°C" crowded the stat → set as a small superior.
2. Round 2: on phones the step cards covered the chart → the sticky chart now sits above the cards, with phone-only animation ranges; the masthead crowded at 390 px → stacked; the drop cap hung over a one-line paragraph → opening set as one paragraph; the scatter tooltip hid Sandy Point → tooltips for right-hand points open to the left; the 2026 column rose a step early on phones → later range.
3. Round 3: the "Harbour" water label hit the Harbour Flats label on phones → moved into the inlet; checked every clip action, dark mode at both widths, and that no network request is made.
