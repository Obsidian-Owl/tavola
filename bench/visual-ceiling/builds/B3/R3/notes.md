# B3 R3 notes: HTML, CSS and plain script

Entry: `index.html`. One file. Same design and SVG charts as R2, plus about 120 lines of plain script. No chart library: the charts are hand-built SVG, so no library was needed. Fonts are inlined.

## Needs met

All of N01 to N17, as in R2, with these changes from the script:

- N12 Scrollytelling is driven by the active step, so it works in every modern browser. Each state eases in: columns grow with a stagger, the decades sink away, the line draws itself, then the area and trend line follow. Inactive step cards dim.
- N13 One tooltip follows the pointer on every chart mark and on each hero stripe. It also opens on keyboard focus.
- Linked highlight: a suburb hovered on the map, bars, scatter plot or small multiples lights up in every chart.
- Motion: "29" counts up from 3; bars, map, dots, columns and the step line build when they enter the view. All motion stops under `prefers-reduced-motion`.

## Needs not met, or met in part

- None of the brief's needs is missing. The map and bars keep the read-out panel, not the floating tooltip, so the two do not overlap.

## Clip path

All actions work at 1440 px. Hover Harbour Flats (bar): map and bar outlined, others fade, read-out shows 41 hot nights and 8% tree cover. Hover Cape Ross (scatter dot): tooltip "Cape Ross, 38% tree cover, 12 hot nights", and a halo marks the dot.

## Polish rounds

1. Round 1: the ten R2 round 1 faults apply here as well and were fixed in the shared markup (see R2 notes); the CSS scroll-driven rules were removed for R3 so script and CSS do not fight.
2. Round 2: the floating tooltip covered the read-out on the suburb figure → tooltip off there; the count-up was read out to screen readers → the big figure keeps one label and the moving number is hidden from them; the R2 round 2 fixes (phone chart above the cards, masthead, drop cap, tooltip side) are in the shared markup.
3. Round 3: the "Harbour" label clash fixed in the shared map; checked keyboard focus, reduced motion, dark mode at both widths, every clip action and no network requests.
