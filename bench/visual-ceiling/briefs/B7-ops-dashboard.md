# B7 Live operations dashboard

- **Kind:** app control
- **Exemplar:** Climate TRACE Air pollution, by Earth Genome. Webby Awards 2026 nominee, Best Data Visualization. Work: https://climatetrace.org/air-pollution/. Seen 2026-12-29. It replaced NBC Big Board, whose work link is a Vimeo video that refused the screen browser; builders never saw either.
- **Builder:** Claude Code

## Content

All numbers are made up for this test. The builds use a fixed simulated feed, with a seed, so every build shows the same values at the same time.

**Title:** Wattle Grid, network operations. **Audience:** the control room.

**Regions.** North, Central, South, Coast, Highlands.

**Snapshot at 18:00.**

| Region | Load (MW) | Capacity (MW) | Outages | Renewables share |
|---|---|---|---|---|
| North | 1,240 | 1,600 | 2 | 41% |
| Central | 2,910 | 3,300 | 5 | 28% |
| South | 1,580 | 2,000 | 1 | 52% |
| Coast | 980 | 1,400 | 0 | 63% |
| Highlands | 610 | 900 | 3 | 74% |

**Load by hour, today, whole network (MW).** 00 4,820, 03 4,210, 06 5,390, 09 6,640, 12 6,980, 15 7,120, 18 7,320.

**Feed.** Every 2 s, each region's load moves by a seeded step of −1% to +1%. Every 20 s, an outage event may start or end.

**Rules.** A region above 90% of capacity shows an alert. Central reaches 91% at 18:00:14 in the feed.

**Controls.** Filter by region. Switch the time range: 6 hours, 24 hours, 7 days. Click a region to see its outages.

## Facts

1. Central has the highest load, 2,910 MW at 18:00.
2. Highlands has the highest renewables share, 74%.
3. Coast has no outages.
4. Central has 5 outages.
5. Network load at 18:00 is 7,320 MW.
6. North's capacity is 1,600 MW.
7. The alert line is 90% of capacity.
8. Central reaches 91% at 18:00:14.
9. South's renewables share is 52%.
10. There are five regions.

## Visual needs

| Id | Need |
|---|---|
| N01 | Dense dashboard grid on one screen |
| N02 | KPI tiles that update live |
| N03 | Live line chart of load that extends each tick |
| N04 | Gauge or bar of load against capacity per region |
| N05 | Alert state when a region passes 90% |
| N06 | Region filter that updates every panel |
| N07 | Time range switch |
| N08 | Click a region to drill into its outages |
| N09 | Sortable table |
| N10 | Map of regions coloured by load |
| N11 | Event log that scrolls new events in |
| N12 | Dark control room theme |
| N13 | Motion on value change |
| N14 | Phone layout |

## Clip path

Load at 1440 px. Wait 4 s. Click the Central region filter. Wait 4 s. Switch to 7 days. Click Highlands. Wait 4 s.
