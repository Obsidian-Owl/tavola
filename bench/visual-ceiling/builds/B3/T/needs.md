# B3 needs: Tavola blocks

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Large editorial headline with a standfirst | H1 + front matter `description` (shown under the H1); serif theme |
| N02 | Big-number lead ("3 to 29") set as display type | `kpi` block `three-to-twenty-nine` (two tiles, change "3 to 29") |
| N03 | Column chart by decade with an annotation | `chart` type `bar` with `labels`; annotation: none (the description carries it) |
| N04 | Line chart of 2016 to 2026 with a trend line | `chart` type `line`, x type `year`; trend line: none |
| N05 | Ranked bar chart of suburbs | `chart` type `bar`, `horizontal`, `sort: descending` |
| N06 | Scatter plot of tree cover against hot nights, with labels on points | `chart` type `scatter` with `series: suburb` (legend and shapes name each point); point labels: none (scatter allows no `labels`); 7 groups exceed the 6 scatter shapes (open item O1) |
| N07 | Step or bar chart of visits by nights in a row | `chart` type `bar` with `labels` |
| N08 | Small multiples: one small chart per suburb, same scale | `:::grid{columns=3}` with three `bar` charts; same scale: none (no shared y domain) |
| N09 | Pull quote | Block quote with no marker |
| N10 | Map of suburbs shaded by hot nights | none (`map` is reserved, not in v1) |
| N11 | Narrow reading column with wide figures that break out | Renderer doc view (measure + wide content width); theme `layout.doc-measure` 64 |
| N12 | Scrollytelling: a sticky chart that changes as text scrolls | none |
| N13 | Hover detail on chart marks | Renderer chart interaction |
| N14 | Colour scale for heat | Partial: theme `chart.sequential-low/high` set, but no v1 chart type uses a sequential scale |
| N15 | Dark mode | Theme `dark` context |
| N16 | Phone layout | Renderer |
| N17 | Source and method note | Titled `[!NOTE]` callout "Source and method" |
