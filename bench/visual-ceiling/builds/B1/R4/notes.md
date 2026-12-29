# B1 R4 notes: React app built with Vite

Entry: `dist/index.html`. It is one self-contained file (about 745 kB) made by `vite-plugin-singlefile`: JS, CSS and the four WOFF2 fonts are inlined, so it opens from `file://` or any static server with no fetches at run time.
Source: `src/` (React 18). Libraries: Motion (`motion/react`) for motion, d3-scale and d3-shape for chart maths, Zustand for shared state. Build: `npm install` then `npx vite build` in this folder; `node_modules` is ignored by `.gitignore`. All installs went through the proxy without problems.

Clip path: `#revenue-chart` (chart host), `#revenue-sep` (September dot), `#regions-chart`, `#region-nsw`, `#end`. All actions work at 1440 px. The September dot fades in rather than scales in, so its hover box exists as soon as the chart is reached.

## Needs

All of N01 to N17 are met.

- N13 and shared state: one store holds the hovered month, so the revenue chart, the fuel chart and the revenue sparkline highlight the same month (mouse or keyboard arrows). Region, cost and quarter focus are state too.
- Quarter focus: a Q1, Q2, Q3 control highlights that band in the chart and swaps a side panel with that quarter's months; Q2 and Q3 show the totals the brief gives; Q1 shows months only, as the brief gives no Q1 total.
- N16: Motion entrance (word-by-word headline, path draws, clip-path wipe on the fuel chart, spring donut, counters, staggered rows); the hero containers drop in and the crane moves. `MotionConfig reducedMotion="user"` respects reduced motion.
- N17: sticky nav with scroll-spy, a shared-layout pill (`layoutId`) and a spring progress bar.
- N14: `prefers-color-scheme` plus an Auto, Light, Dark button saved in `localStorage`.

## Polish rounds

Round 1: (1) the clip hover failed: the September dot scaled in from zero, so it had no hover box for over a second; now it fades in; (2) dimmed out-of-quarter dots looked like ghosts; (3) region tooltip overlapped the panel subtitle; (4) headline left the right half empty; (5) tooltip transform was overridden by the shared CSS; (6) shared CSS transitions fought Motion on the tooltip; (7) nav number style leaked onto the pill; (8) legend grid broke with the new bar column; (9) phone revenue side panel used the R3 three-column grid; (10) the linked chart showed a guide but no values, so both charts now show their tooltip.
Round 2: checked the theme button, linked hover from the keyboard, the Q2 focus and the donut hover in forced dark; (1) the linked view needed values (fixed above); (2) dark nav pill contrast checked; (3) donut slice grow on hover checked; (4) asks layout on phone checked; (5 to 10) no further faults found worth the change.
Round 3: re-shot 1440 and 390 px in light and dark and the clip path; no console errors; no external requests.
