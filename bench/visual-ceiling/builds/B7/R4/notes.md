# B7 Live operations dashboard, rung R4

Entry: `dist/index.html` (built). Source: `src/` (React 18, Vite 5). Rebuild with `npm install && npm run build`; `node_modules/` is git-ignored.

- Libraries: `react`, `react-dom`, `motion` (the one motion library). No chart library: charts, the map and the gauges are hand-built SVG components. No state library: `useState` and a feed hook.
- `vite-plugin-singlefile` inlines the script, CSS and fonts into one `dist/index.html`, so it opens from `file://` or any static server with no network fetches (checked with Playwright: zero requests that are not `file:` or `data:`).
- Fonts: Archivo (variable width) and JetBrains Mono, latin subsets from `@fontsource-variable` (OFL), bundled as data URLs.
- The npm installs through the proxy worked.
- The region shapes are invented.

## The simulated feed

The same feed as R3, in `src/feed.js`: mulberry32 with **seed 1332**. Every 2 s each region's load (North, Central, South, Coast, Highlands in that order) is multiplied by `1 + (rng() × 2 − 1) × 1%`. Every 20 s three draws decide whether an outage event happens (`u < 0.6`), in which region, and whether the oldest open outage ends or a new one starts. A region shows an alert when its share, shown in whole percent, is above 90%. Central reads 90% at 18:00:12 and **91% (2,996 MW) at 18:00:14** (checked in the browser: `WG.feed`, clock 18:00:14, alert on). Ticks follow elapsed time, so the feed stays deterministic. `?t=SECONDS` fast-forwards it for review.

## Clip path

Checked with Playwright at 1440 px, light and dark: load, wait 4 s, click "Central" in the region filter, wait 4 s, click "7 days", click Highlands on the map, wait 4 s. Every action works, with no errors. Central's KPIs, live chart (with its 90% line), map focus, gauges, table, log and outages show; the trend moves to the 7-day axis; the outages panel then shows Highlands' 3 outages, and Highlands is outlined on the map and table.

## Needs met

N01 one-screen dense grid at 1440 × 900. N02 KPI tiles tween to each value, with a tick-on-tick delta chip. N03 live line chart: each new segment draws in, and the hourly trend's "now" point springs to the live network load. N04 bars of load against capacity with the 90% line. N05 alert: spring-in header banner, pulsing red region, red gauge, glowing KPI tile, red log row, ring on the filter chip. N06 region filter updates every panel. N07 6 h / 24 h / 7 days, with a shared-layout pill that slides between options. N08 click a region (map, gauge, table row, outage list) to drill into its outages, with feed start and end times. N09 sortable table: click a heading to sort or reverse; rows glide with layout animation; a 2-minute sparkline per region. N10 map coloured by load share, with outage badges that pop in and out. N11 event log: new events slide in from the top and fade from a highlight. N12 dark control-room theme (light for light systems). N13 motion on every value change, and the clock digits roll. N14 phone layout at 390 px. Extras: keyboard (0–5 region, H/D/W range, Esc close drill, Space pause), Pause/Resume, and `prefers-reduced-motion` respected (`MotionConfig reducedMotion="user"`).

## Needs not fully met

- 7 days: the brief gives today's hourly load only, so the six earlier days are hatched "No data in feed" rather than invented.
- Hourly load is network-wide only, so the hourly trend cannot filter by region (the live chart does).
- Outages have IDs and feed times only; the brief gives counts, so no causes or places are invented.

## Polish rounds

1. Fonts bundled every subset (843 kB), so now latin only (575 kB). Outage rows wrapped their IDs; the alert ring on the filter chip was missing; alert log rows lost their red tint under the fade; tiny round chip dots. Fixed. Added a per-region 2-minute sparkline column and keyboard shortcuts.
2. Sparkline header ran into "Renewables" and sparklines filled half their width early on. Fixed: short headers, x scale from the points held.
3. The phone live chart lost its time axis (fixed chart height overflowed its row); outage rows overflowed with the region name. Fixed, then re-checked the clip path, sort, keys and both themes at 1440 and 390.
