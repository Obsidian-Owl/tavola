---
tavola: "1.0"
title: Rich blocks
description: A chart, a dataset and a diagram, each under a heading with an id comment.
date: 2026-12-26
---

# Rich blocks

## Sales chart <!-- id: probe-chart-head -->

```chart
id: sales-chart
type: bar
title: Sales by quarter
description: Sales rose in each quarter.
data: sales
x: quarter
y: sales
```

## Sales data <!-- id: probe-data-head -->

```dataset
id: sales
title: Sales by quarter
fields:
  quarter: string
  sales: number
csv: |
  quarter,sales
  Q1,10
  Q2,12
```

## Approval flow <!-- id: probe-flow-head -->

```mermaid
%% id: approval
flowchart LR
  A[Draft] --> B[Review] --> C[Approve]
```
