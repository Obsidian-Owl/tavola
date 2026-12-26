---
tavola: "1.0"
title: Quarterly revenue review
description: Revenue rose in each quarter of 2026, led by the Asia region.
topics:
  - revenue
audience:
  - board
date: 2026-12-11
---

# Quarterly revenue review

Revenue grew in every quarter of 2026.

## Approval flow <!-- id: approval -->

```mermaid
---
id: approval-flow
---
flowchart LR
  accTitle: Approval flow
  accDescr: A draft goes to review, then to the board.
  draft[Draft] --> review[Review] --> board[Board]
```

## Revenue by quarter

```dataset
id: revenue-2026
title: "Revenue by quarter, 2026"
source: Management accounts
fields:
  quarter: string
  revenue:
    type: number
    title: Revenue (AUD m)
csv: |
  quarter,revenue
  Q1,402.5
  Q2,418.0
  Q3,436.2
  Q4,451.8
```

```chart
id: revenue-by-quarter
type: bar
title: "Revenue by quarter, 2026"
description: Revenue rose in each quarter of 2026.
data: revenue-2026
x: quarter
y: revenue
```
