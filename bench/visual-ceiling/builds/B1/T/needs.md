# B1 needs: Tavola blocks

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Title band with company name, period and date | H1 + front matter `description` + a bold line (period, date). No banner block. |
| N02 | Four KPI tiles with value, delta and direction colour | `kpi` block `key-numbers`, 4 tiles with `change` and `tone` |
| N03 | Line or area chart of monthly revenue | `chart` type `area` (`revenue-by-month`) |
| N04 | Horizontal bar chart of revenue by region, sorted | `chart` type `bar`, `horizontal: true`, `sort: descending`, `labels: true` |
| N05 | Donut chart of the cost mix | `chart` type `donut` (`cost-mix`) |
| N06 | Two-series line chart of fuel against surcharge, with a gap annotation | `chart` type `line` with a `y` list; gap annotation: none (no chart annotations); a titled `[!NOTE]` callout under the chart states the gap |
| N07 | Annotation on a chart pointing at a named point | none (chart has no annotation key; only `labels` and the description) |
| N08 | Data table with right-aligned numbers and a delta column | GFM table with `---:` alignment |
| N09 | Two-column grid of "went well" and "risks" cards | `:::grid{columns=2}` with two `###` cards |
| N10 | Callout box for the asks of the board | Titled `[!IMPORTANT]` callout |
| N11 | Brand colour palette and brand fonts | Theme `x-harbourline` (theme.resolver.json, also embedded as asset); fonts named only, the viewer loads no font files |
| N12 | Sparkline inside a KPI tile | none |
| N13 | Hover detail on chart marks | Renderer chart interaction (built in, no markup) |
| N14 | Dark mode | Theme `dark` context; viewer follows `prefers-color-scheme` |
| N15 | Phone layout that stacks the grid | Renderer (viewer picks the column count by width) |
| N16 | Entrance motion as charts come into view | none (v1 has no animation) |
| N17 | Sticky section navigation | `:::toc` plus the viewer's sticky contents panel |
