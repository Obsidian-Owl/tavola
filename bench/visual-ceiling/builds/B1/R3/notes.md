# B1 R3 notes: HTML, CSS and plain script

Entry: `index.html` (one file, fonts inlined). No framework and no chart library: the charts are SVG drawn by hand-written script (`src/app.js`), so no library was needed. No network fetches.
Source: `src/template.html`, `src/app.js`, `src/charts.py` (static parts and `noscript` fallbacks) and `src/build.py` (`python3 -I src/build.py` rebuilds `index.html`).

Clip path: `#revenue-chart` (chart host), `#revenue-sep` (September dot; the pointer anywhere in the chart snaps to the nearest month), `#regions-chart`, `#region-nsw` (tooltip above the bar end), `#end`. All actions work at 1440 px.

## Needs

All of N01 to N17 are met.

- N13: crosshair tooltip that snaps to the nearest month, keyboard arrows step through months, linked donut and legend hover.
- N16: IntersectionObserver entrance: lines draw, dots stagger in, bars grow, donut turns in, KPI values count up; off under reduced motion.
- N17: sticky nav with scroll-spy, a sliding active pill, a scroll progress bar and a phone fade edge.
- N14: `prefers-color-scheme` plus a theme button (Auto, Light, Dark) saved in `localStorage`.
- N15: charts redraw at their real width (ResizeObserver), with a phone layout below 520 px.

Not done: no shared hover between the revenue and fuel charts (done in R4).

## Polish rounds

Round 1: (1) last dot lost its filled style; (2) region tooltip covered its own bar, now it sits above the bar end with a pointer; (3) sea patch in the hero art; (4) phone nav cut words with no hint; (5) entrance and hover shared a transition delay, so donut hover lagged; (6) dimmed donut slices looked muddy during that lag; (7) the September note stayed under the tooltip during the entrance; (8 to 10) checks that passed: nav scroll-spy, theme button, count-up.
Round 2: (1) region tooltip overlapped the panel subtitle, so the gap grew; (2) headline left the right half empty; (3) the annotation still faded late after the entrance, so its delay now clears once settled; (4) tooltip near the right edge now opens left; (5) checked fuel tooltip in forced dark theme; (6) checked donut and legend hover; (7) checked keyboard focus ring on charts; (8) `noscript` fallback kept for the two line charts; (9) checked phone charts in dark; (10) checked that no request leaves the page.
Round 3: re-shot 1440 and 390 px in light and dark, clip path and interactions; no new faults above the bar.
