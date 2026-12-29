# B7 Live operations dashboard, rung R1

Entry: `index.html`. One file, semantic HTML only: no `style` element, no `style` attribute, no script. The one image is an SVG map inlined as a data URI (`<img usemap>` with a `<map>` of `<area>` links), drawn from invented shapes.

**R1 cannot run script, so the page shows the fixed 18:00 snapshot of the simulated feed.** It states the feed rules and that Central reaches 91% at 18:00:14, but it cannot play the feed.

## How the controls work without script

Each control is a link to a fragment. Each "view" is a section that repeats the control bar (region filter, time range, outages by region), so every step of the clip path can be taken from the view the last step lands on.

- Region filter: `#all`, `#region-north` … `#region-highlands`. A region view shows its load, capacity, a `<meter>` of load against capacity, alert state, outages and renewables share.
- Time range: `#range-6h`, `#range-24h`, `#range-7d`, each a table of network load by hour.
- Click a region: the map areas and the table's region names go to `#outages-<region>`; the region filter view also lists the region's outages.
- Sort: links to the same table in six sort orders (`#table`, `#sort-load`, …).

Clip path check (Playwright, 1440 px): load, wait 4 s, click "Central" in the region filter (lands on `#region-central`), wait 4 s, click "7 days" (lands on `#range-7d`), click "Highlands" (lands on `#region-highlands`, which lists its 3 outages), wait 4 s. All actions work.

## Needs met

- N04 Load against capacity per region: native `<meter>` with `high` at 90% of capacity, so it turns amber near the line.
- N06 Region filter: fragment views per region (whole page does not re-filter; each view is its own section).
- N07 Time range switch: 6 h, 24 h and 7 days views.
- N08 Click a region to see its outages: map areas, table links and outage views.
- N09 Sortable table: pre-sorted copies reached by links.
- N10 Map of regions coloured by load share: SVG image with clickable image-map areas.
- N14 Phone layout: the page reflows at 390 px with no sideways scroll (map drawn at 340 px).

## Needs partly met

- N05 Alert state: the rule and Central's 91% at 18:00:14 are stated; no region is above 90% at 18:00, so no live alert shows.
- N11 Event log: a static log of the 18:00 snapshot, no new events.
- N12 Dark theme: only the browser's own dark rendering via `<meta name="color-scheme">`; no CSS is allowed.

## Needs not met, and why

- N01 Dense one-screen grid: no CSS, so the page is one long column.
- N02 Live KPI tiles, N03 live line chart, N13 motion: need script or CSS. Charts are tables, as the rung requires.

## Content notes

- The brief gives outage counts only, so the outage lists name each outage by number ("Central outage 1 of 5") and add no causes or places.
- The brief gives load by hour for today and for the whole network only. The 7-day view says the six days before today have no data; region views point to the network table.
- Derived figures (sum of outages 11, load as % of capacity) are arithmetic on the brief's numbers.

## Polish rounds

1. Map overflowed at 390 px; long table headers; map had a light box in dark mode; no status line at the top; views ran together; event log numbering read backwards; captions repeated. Fixed: map drawn at 340 px, short headers with `abbr`, transparent map, status line in the header, `<hr>` between views, plain list log.
2. Coast map label spilled out of its shape; "Click Highlands" from the 7-day view hit the region filter, which did not list outages. Fixed: three-line labels nudged inward; region views now list their outages.
3. Checked 1440 and 390, light and dark, and the clip path: no sideways scroll, no network requests, no errors.
