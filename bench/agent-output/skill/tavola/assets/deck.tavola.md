---
tavola: "1.0"
title: Growth plan for 2027
description: Three drivers explain the 12% growth, and the plan keeps two of them.
topics:
  - growth
audience:
  - leadership team
date: 2026-12-11
deck:
  slide-level: 2
---

# Growth plan for 2027

## The approval path <!-- id: approval -->

```mermaid
---
id: approval-path
---
flowchart LR
  accTitle: Approval path
  accDescr: The plan goes from the team to finance, then to the board.
  team[Team] --> finance[Finance] --> board[Board]
```

## Three drivers explain the growth

> [!layout columns]

### Price

- Up 4% in all regions

### Volume

- Up 6%, led by Asia

### Mix

- Premium share up 2 points

The three drivers give the 12% growth. This paragraph goes to the notes.

## Revenue by region

> [!slide]

Asia grew fastest, and Europe was flat.

```dataset
id: region-revenue
title: "Revenue by region, 2026"
display: none
fields:
  region: string
  revenue:
    type: number
    title: Revenue (AUD m)
csv: |
  region,revenue
  Asia,512.0
  Europe,301.5
  Americas,288.2
```

```chart
id: revenue-by-region
type: bar
title: "Revenue by region, 2026"
description: Asia leads, with more revenue than Europe and the Americas.
data: region-revenue
x: region
y: revenue
```

> [!notes-only]
>
> Mention the Asia hiring plan.

## Method

> [!doc-only]

The figures come from the management accounts. They are not audited.
