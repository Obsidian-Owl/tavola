# B7 Live operations dashboard, rung R3

Entry: `index.html`. One file: HTML, CSS and plain script, no framework and no chart library (charts, map and gauges are hand-built SVG and CSS). Fonts (Archivo, JetBrains Mono, OFL) are inlined as base64 `woff2`. No network requests at run time. The region shapes are invented.

## The simulated feed

Implemented as the brief states, from the 18:00 snapshot:

- PRNG: mulberry32, **seed 1332** (`WG.seed` in the console).
- Every 2 s (tick k at 18:00:00 + 2k s), for North, Central, South, Coast, Highlands in that order: `load *= 1 + (rng() * 2 − 1) × 1%`, a seeded step of −1% to +1%.
- Every 20 s (every 10th tick) three draws: `u`, region `floor(rng() × 5)`, `kind`. If `u < 0.6` an outage event happens: if the region has an open outage and `kind < 0.5` the oldest one ends, else a new one starts. Otherwise nothing happens.
- Alert: a region shows an alert when its load share, as shown in whole percent, is above 90%. With this seed Central is at 90.0% at 18:00:12 and reaches **91% (2,996 MW, 90.8%) at 18:00:14**, which raises the alert (header banner, red map region, red gauge, red KPI tile, alert line in the event log). It clears at 18:00:18 and returns later.
- The feed is driven by tick count against elapsed time, so it stays deterministic if the tab stalls. `Pause` freezes it. `?t=SECONDS` fast-forwards the same seeded feed (used for review screenshots).

## Clip path

Checked with Playwright at 1440 px: load, wait 4 s, click the "Central" filter, wait 4 s, click "7 days", click Highlands on the map, wait 4 s. All actions work: KPIs switch to Central, the live chart shows Central with its 90% line, the map, gauges, table and log focus on Central, the trend moves to the 7-day axis, then the outages panel shows Highlands' 3 outages and Highlands is outlined everywhere. No errors, no network requests.

## Needs met

N01 one-screen dense grid at 1440 × 900; N02 KPI tiles that tween to each new value with a tick-on-tick delta; N03 live line chart that adds a segment each tick (plus the hourly trend whose end point follows the live network load); N04 load-against-capacity bars with the 90% line; N05 alert state; N06 region filter that updates KPIs, map, gauges, table, live chart, outages and log (the hourly trend says it is network-wide); N07 6 h / 24 h / 7 days; N08 click a region (map, gauge, table row or outage list) to drill into its outages, with start and end times from the feed; N09 sortable table (click again to reverse; rows slide to new places); N10 map coloured by load share, with live outage counts; N11 event log where new events slide in at the top; N12 dark control-room theme (light theme for light systems); N13 motion on value change (number tweens, colour flash, bar width, map fill, row moves, line draw, pulsing live dot); N14 phone layout at 390 px.

## Needs not fully met

- 7 days: the brief has load by hour for today only. The 7-day view hatches the six earlier days as "No data in feed" rather than invent history.
- Hourly load is network-wide only, so the hourly trend cannot filter by region. The live chart does.
- Outage detail: the brief gives counts only, so outages carry an ID and start or end time from the feed, but no cause or place.

## Polish rounds

1. Trend line re-ran its draw animation on every tick and looked broken; crowded y labels in the short trend chart; live axis read like hours; number colour flashes too long; initial log in the wrong order; outages footnote wrapped. Fixed all.
2. The 90.4% case logged "passed 90%: 90%". Alert now follows the shown whole percent, so the log, map, KPI and banner agree, and Central still reaches 91% at 18:00:14. Header banner squeezed the title, so the subtitle hides during an alert.
3. Live chart started bunched on the left (window now grows from 60 s); outage rows lacked a label; checked sort, filter, pause, drill, light and dark at 1440 and 390, and the clip path.
