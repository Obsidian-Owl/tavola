---
tavola: "1.0"
id: urn:uuid:3b8f6c2e-9d41-4a7e-b5c3-0e2f7a91d6c4
title: Q4 2026 quarterly review
description: Revenue grew 12% in Q4 2026, and APAC grew fastest. The review shows the results by region, the deal trend and the approval flow for the 2027 forecast.
topics:
  - revenue
  - regions
  - sales pipeline
  - forecast
audience:
  - executive team
  - board
authors:
  - name: Mia Chen
    kind: person
  - name: Review agent
    kind: agent
date: 2026-12-11
updated: 2026-12-11
lang: en-AU
theme: tavola
deck:
  slide-level: 2
---

# Q4 2026 quarterly review

![Example Pty Ltd logo: a white letter E on a dark blue square](assets/logo.png)

This review covers the fourth quarter of 2026 for Example Pty Ltd. It compares revenue and closed deals in three regions, and it asks the board to approve the 2027 forecast.

> [!NOTE]
>
> The Q4 figures are unaudited. The final audit will close on 30 January 2027.

## Revenue grew 12% in Q4 <!-- id: revenue -->

> [!slide]
>
> Q4 revenue was AUD 387.5 million, 12% above Q3.

Revenue rose in each quarter of 2026. The Q4 increase was the largest of the year, and APAC gave more than half of it.

```chart
id: revenue-by-region
type: bar
title: Revenue by quarter and region, 2026
description: Revenue grew in every region, and APAC grew fastest, from 120.0 to 176.0 AUD million.
data: sales-2026
x: quarter
y: revenue
series: region
stack: true
y-title: Revenue (AUD m)
```

> [!notes-only]
>
> Say that the APAC figure includes the two new reseller contracts from October.

## APAC gave almost half of Q4 revenue <!-- id: region-share -->

> [!layout full]

```chart
id: region-share-q4
type: pie
title: Revenue share by region, Q4 2026
description: APAC gave 176.0 of the 387.5 AUD million in Q4, EMEA gave 112.6 and the Americas gave 98.9.
data:
  fields:
    region: string
    revenue:
      type: number
      title: Revenue (AUD m)
  csv: |
    region,revenue
    APAC,176.0
    EMEA,112.6
    Americas,98.9
x: region
y: revenue
```

APAC gave 45% of Q4 revenue, EMEA gave 29% and the Americas gave 26%. The APAC share rose from 41% in Q1.

## Closed deals rose in every quarter <!-- id: deals -->

```chart
id: deals-by-quarter
type: line
title: Closed deals by quarter, 2026
description: Closed deals rose from 34 in Q1 to 46 in Q4.
data: sales-2026
x: quarter
y: deals
aggregate: sum
y-title: Closed deals (all regions)
```

The average deal size stayed near AUD 8.5 million. Thus the growth came from more deals, not from larger deals.

***

> [!slide]
>
> - Pipeline for Q1 2027: 52 qualified deals
> - Win rate in Q4: 31%, up from 27% in Q3
> - Two new resellers in APAC

The sales team expects the win rate to stay near 30% in the first half of 2027.

## The board approves the 2027 forecast in February <!-- id: approval -->

```mermaid
---
id: approval-flow
---
flowchart LR
  accTitle: Approval flow for the 2027 forecast
  accDescr: The finance team drafts the forecast and checks it against the Q4 actuals. The CFO reviews it, and the board approves it or sends it back.
  subgraph finance["Finance team"]
    draft["Draft forecast"]
    check["Check against Q4 actuals"]
  end
  cfo["CFO review"]
  board{"Board decision"}
  plan["2027 plan"]
  draft --> check
  check --> cfo
  cfo --> board
  board -->|"approve"| plan
  board -->|"revise"| draft
```

> [!slide-only]
>
> Board decision: 12 February 2027

The finance team will send the draft forecast to the CFO on 20 January 2027. The board will decide at its meeting on 12 February 2027.

> [!IMPORTANT]
>
> The board must approve the forecast before the APAC hiring plan can start.

## Data by quarter and region <!-- id: data -->

> [!doc-only]

```dataset
id: sales-2026
title: Revenue and closed deals by quarter and region, 2026
description: Unaudited figures from the monthly management accounts.
source: Example Pty Ltd management accounts, December 2026
fields:
  quarter: string
  region:
    type: string
    title: Region
    categories:
      - APAC
      - EMEA
      - Americas
  revenue:
    type: number
    title: Revenue (AUD m)
    number-format:
      decimals: 1
  deals:
    type: integer
    title: Closed deals
csv: |
  quarter,region,revenue,deals
  Q1,APAC,120.0,14
  Q1,EMEA,95.5,11
  Q1,Americas,80.0,9
  Q2,APAC,135.2,16
  Q2,EMEA,99.0,12
  Q2,Americas,88.4,10
  Q3,APAC,150.7,18
  Q3,EMEA,104.3,12
  Q3,Americas,91.0,11
  Q4,APAC,176.0,21
  Q4,EMEA,112.6,13
  Q4,Americas,98.9,12
```

The management accounts are on the [finance portal](https://finance.example.com/reports/2026-q4).

<!-- tavola-assets
asset assets/logo.png image/png 96 sha256:f2461ebe740b01e2584968defb66fad4dca7c28ed9a06049db6a91f5536d0d3e
iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJ0lEQVR42mOQt8og
CTHQV8N/HIDaGkh2EkV+oI0G+vqB2vEwOBIfAEd6NUB0xZbwAAAAAElFTkSuQmCC
-->
