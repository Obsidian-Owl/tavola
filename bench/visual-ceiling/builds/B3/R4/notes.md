# B3 R4 notes: React app built with Vite

Entry: `dist/index.html` (one self-contained file). Source in `src/`, config in `vite.config.js`. Build with `npm install` then `npx vite build`.

- React 18, Vite 5, `motion` (the one motion library). No chart library: the charts are React SVG components.
- `vite-plugin-singlefile` inlines the script, CSS and the WOFF2 fonts (Fraunces and Inter from `@fontsource-variable`, OFL). The page opens from `file://` with no network fetches. A plain module script fetched from `file://` would be blocked by Chrome, which is why everything is inlined.
- State: one React context (`src/store.jsx`) holds the theme, the highlighted suburb and the tooltip. No extra state library was needed.
- `node_modules` is ignored by `.gitignore`. The npm installs through the proxy worked.

## Needs met

All of N01 to N17.

- N01, N02 Hero with load motion and scroll parallax (moon sinks, title lifts, stripe glow grows). "29" counts up from 3.
- N03, N04, N12 Sticky scrollytelling chart driven by the active step: columns spring up, the 2026 column and its note arrive, the decades sink away, the yearly line draws itself, then the trend line. A progress bar of five dashes and a caption that changes with the chart.
- N05, N10, N13 Map and ranked bars share one highlight; a read-out panel names the suburb. A "Hot nights / Tree cover" switch re-ranks the bars with a spring animation (tree cover is the brief's data, in green so it is not read as heat).
- N06, N13 Scatter dots pop in; hover or focus shows a tooltip and dashed crosshairs to both axes with their values.
- N07, N09 Visits columns build and the step line draws; pull quote fades in.
- N08 Small multiples on one 0 to 15 scale, linked to the same highlight.
- N11 Narrow text column with wide figures (CSS grid).
- N14 Heat ramp with its own light and dark steps, legend.
- N15 Dark mode follows `prefers-color-scheme`, with an Auto / Light / Dark switch in the masthead that is remembered.
- N16 Charts measure their box and redraw at its real width, so type stays 11 to 15 px on a phone.
- N17 Source and method section, and a data table under each chart.
- Keyboard: every mark can take focus and shows the same tooltip and highlight. Motion stops under `prefers-reduced-motion`.

## Needs not met, or met in part

- None of the brief's needs is missing.
- The page needs JavaScript; with it off, only a short `noscript` line shows.

## Clip path

All actions work at 1440 px. Hover Harbour Flats (bar): map and bar outlined, others fade, read-out shows 41 hot nights and 8% tree cover. Hover Cape Ross (scatter dot): tooltip "Cape Ross, 38% tree cover, 12 hot nights" with crosshairs to 38% and 12.

## Polish rounds

R4 started from the R2 and R3 design after their polish, so the rounds found fewer than ten new faults.

1. Round 1: the stripe intro took two seconds → faster stagger; the moon covered the theme switch on phones → moved; the "Harbour" water label hit the Harbour Flats label on phones → moved into the inlet; bars and map shapes had no `data-s` hooks, so the clip and tests could not find them → added.
2. Round 2: the "Tree cover" switch kept the same order, so nothing moved → it now ranks by tree cover, most first, and the bars spring into place; checked the theme switch and the tree-cover switch in a click test, and dark mode at 1440 px.
3. Round 3: the moon sat on the stripes on phones → placed under the masthead; checked light and dark at 1440 and 390, every clip action, and that no network request is made.
