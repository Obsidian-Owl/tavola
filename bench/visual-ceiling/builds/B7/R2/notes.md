# B7 Live operations dashboard, rung R2

Entry: `index.html`. One file, HTML and CSS, no script of any kind. Fonts (Archivo, JetBrains Mono, both OFL) are inlined as base64 `woff2`. The map, charts and gauges are inline SVG and CSS drawn for this build; the region shapes are invented.

**R2 cannot run script, so the page shows the fixed 18:00 snapshot of the simulated feed.** The clock reads 18:00:00 with a "Snapshot" badge; the footer states the feed rules and that Central reaches 91% at 18:00:14.

## How the controls work without script

- Region filter and time range: visually hidden radio buttons with visible labels (a segmented control). `body:has(#f-central:checked)` rules swap the KPI tile set, dim the other regions on the map, gauges and table, filter the event log and open that region's outages.
- Click a region (map shape, gauge name, table row, outage list): a link to `#out-<region>`. An empty fixed-position target element takes `:target`, so the page does not jump, and the outages panel shows that region; this wins over the filter. "All regions" clears it.
- Sortable table: a radio per column heading; rows carry their rank for each sort as custom properties and `order` re-sorts them (the table body is a flex column).
- Motion: KPI tiles rise in, gauge bars grow, the load line draws itself, map regions and log entries fade and slide in on load.

Clip path check (Playwright, 1440 px): load, wait 4 s, click the "Central" filter label, wait 4 s, click "7 days", click Highlands on the map, wait 4 s. Each step works: Central's KPIs and outages show, the chart moves to the 7-day axis, then the outages panel shows Highlands' 3 outages and Highlands is outlined. No network requests, no errors.

## Needs met

N01 dense one-screen grid (fits 1440 × 900), N04 load-against-capacity bars with the 90% line, N06 region filter updating KPIs, map, gauges, table, log and outages, N07 time range (6 h, 24 h, 7 days), N08 click a region for its outages, N09 sortable table, N10 map coloured by load share, N12 dark control-room theme (light theme when the system is light), N14 phone layout at 390 px.

## Needs partly met

- N05 Alert: the alert style and the 90% line are drawn, and the rule is stated, but no region is above 90% in the 18:00 snapshot, so no alert fires.
- N11 Event log: entries for the 18:00 snapshot slide in on load; no new events arrive.
- N13 Motion: on load only; values never change.

## Needs not met, and why

- N02 live KPI tiles and N03 live line chart: no script, so no feed.

## Content notes

- Outage counts are from the brief; the outage lists name each outage by number ("CEN-1, Central outage 1 of 5") and add no cause or place.
- Load by hour is network-wide only, so the chart says "whole network, not split by region" when a region is filtered. The brief has today's hours only: the 7-day view hatches the six earlier days as "No data in feed".
- Derived figures are arithmetic on brief numbers: total outages 11, network capacity 9,200 MW, load share of capacity, headroom to the 90% line.

## Polish rounds

1. Did not fit one screen; stretched chart text; value labels clashing with axis labels; KPI lines cut off with ellipses; empty space under the table; Coast label crossing a border; phone header clock overlapping the title; region chips scrolling off screen. Fixed: fixed-height grid, chart drawn at panel size (plus a phone version), labels placed above or below by shape, KPI lines wrap, network total row, label nudges, phone header grid, chips in a 3 × 2 grid.
2. Map and labels too small; legend clipped; outages overview overflowing; footer on two lines; 4,210 label hitting the axis. Fixed: tighter map viewBox and larger labels, shorter legend, compact two-line outage rows, shorter footer, lower y floor.
3. Hatch pattern and gradients broken by repeated SVG ids (hidden copies); drilled region stayed dimmed under a region filter; phone clock on its own row; phone table cramped. Fixed: unique ids per chart, stronger drill rules that also mark the gauge and table row, header grid, scrollable phone table.
