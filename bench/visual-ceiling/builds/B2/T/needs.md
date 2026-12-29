# B2 needs: Tavola blocks

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Header with severity badge, date and duration | Titled `[!CAUTION]` callout "SEV-1" under the H1, with date and duration; no badge block |
| N02 | KPI tiles of impact | `kpi` block `impact-tiles`, 5 tiles |
| N03 | System diagram with services and arrows | `mermaid` flowchart `system-diagram` |
| N04 | Highlight of the failing service in the diagram | Partial: a distinct shape (`{{ }}`), a "FAILING" label and a thick `==>` edge. No colour: `style` and `classDef` are outside the subset |
| N05 | Vertical timeline with times and events | Bullet list with bold times; no timeline block |
| N06 | Line chart of error rate by minute, with the incident window shaded | `chart` type `line` with `labels`; shading: none |
| N07 | Markers on the chart at alert, cause found and revert | none on the chart; a titled `[!NOTE]` under it names the three times |
| N08 | Callout for the root cause | Titled `[!WARNING]` callout |
| N09 | Action table with owner and due date | GFM table |
| N10 | Code block with syntax colour | Fenced `yaml` code block (colour depends on the viewer) |
| N11 | Status colour for severity | Alert kind `CAUTION` colour; theme `x-kestrel` accent |
| N12 | Hover detail on chart marks | Renderer chart interaction |
| N13 | Click a timeline event to highlight its point on the chart | none |
| N14 | Dark mode | Theme `dark` context |
| N15 | Phone layout | Renderer |
| N16 | Animated drawing of the timeline on scroll | none |
