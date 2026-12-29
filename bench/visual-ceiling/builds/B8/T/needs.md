# B8 needs: Tavola blocks

The file is a static planner page. Tavola v1 has no inputs or state, so it shows the two worked answers the brief gives. The brief gives no date, so `date` (required) is the build date, 2026-12-28.

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Plan cards with the recommended plan marked | `:::grid{columns=3}`; the Team card heading says "recommended for 12 seats, 500 GB, monthly" (text, no card emphasis) |
| N02 | Seat slider with a live value | none (inputs table gives the range and default) |
| N03 | Storage input with units | none (inputs table) |
| N04 | Billing toggle | none (inputs table) |
| N05 | Live total that updates as inputs change | `kpi` block for the default answer, static only |
| N06 | Breakdown of the total | GFM table (base + extra seats = total) |
| N07 | Reason text when a plan fails a need | Titled `[!WARNING]` callout listing the fail rules |
| N08 | Save up to three scenarios | none |
| N09 | Side-by-side scenario compare | `:::grid{columns=2}` of the two worked scenarios, static |
| N10 | Comparison table of plan features | GFM table |
| N11 | Motion on total change | none |
| N12 | Dark mode | Theme `dark` context |
| N13 | Phone layout | Renderer |
