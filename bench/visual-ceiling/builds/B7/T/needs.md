# B7 needs: Tavola blocks

The file is a static snapshot at 18:00. Tavola v1 has no live feed, controls or state. The brief gives no date, so `date` (required) is the build date, 2026-12-28.

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Dense dashboard grid on one screen | `kpi` + two `:::grid{columns=2}` of charts (not one screen: the doc view is one column with wide figures) |
| N02 | KPI tiles that update live | `kpi` block, static only |
| N03 | Live line chart of load that extends each tick | `chart` type `area` of the hourly load, static only |
| N04 | Gauge or bar of load against capacity per region | `chart` type `bar`, `y` list load and capacity, horizontal; gauge: none |
| N05 | Alert state when a region passes 90% | Titled `[!CAUTION]` callout states the rule and the 18:00:14 event; no live alert state |
| N06 | Region filter that updates every panel | none |
| N07 | Time range switch | none (listed as text in a `details`) |
| N08 | Click a region to drill into its outages | none (outage counts only, in a bar chart) |
| N09 | Sortable table | `dataset` block `snapshot` (sortable by every column) |
| N10 | Map of regions coloured by load | none (`map` is reserved) |
| N11 | Event log that scrolls new events in | none |
| N12 | Dark control room theme | Theme `x-wattle`, dark colours in both the light and dark contexts |
| N13 | Motion on value change | none |
| N14 | Phone layout | Renderer |
