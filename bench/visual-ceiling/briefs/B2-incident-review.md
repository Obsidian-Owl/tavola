# B2 Incident review with system diagram

- **Kind:** document
- **Exemplar:** AI Milestones by Hook, Webby Awards 2025 nominee, Best Data Visualization. Listing: https://winners.webbyawards.com/2025/websites-and-mobile-sites/features-design/best-data-visualization/322329/ai-milestones. Seen 2026-12-29.
- **Builder:** Codex

## Content

**Title:** Incident review: checkout outage, 3 November 2026. **Audience:** engineering and support leads. **Severity:** SEV-1. **Author:** platform team at Kestrel Pay.

**Summary.** Card checkout failed for 47 minutes, from 14:02 to 14:49 AEDT. 38% of payment attempts failed at the peak. A config push cut the token service's connection pool from 200 to 20.

**Impact.**

| Measure | Value |
|---|---|
| Duration | 47 minutes |
| Failed payments | 61,240 |
| Peak failure rate | 38% |
| Merchants affected | 4,912 |
| Refunds owed | AUD 0 (no double charges) |

**System.** The web app calls the API gateway. The gateway calls the checkout service. Checkout calls the token service and the risk service. The token service reads the vault database. Risk reads the feature store. Config comes from the config service, which pushes to every service.

**Timeline (AEDT).**

- 13:58 Config change 4471 merged: pool size for all services set by one shared key.
- 14:02 Token service restarts with a pool of 20. Errors start.
- 14:06 Alert: checkout error rate above 5%.
- 14:11 On-call engineer joins. Suspects the risk service.
- 14:23 Risk service ruled out. Token service latency at 9 s.
- 14:31 Config change 4471 found in the deploy log.
- 14:38 Revert pushed.
- 14:49 Error rate back under 0.1%. Incident closed.

**Error rate by minute.** 14:00 0.1%, 14:05 12%, 14:10 31%, 14:15 38%, 14:20 36%, 14:25 35%, 14:30 33%, 14:35 30%, 14:40 9%, 14:45 1.2%, 14:50 0.1%.

**Root cause.** One shared key set the pool size for all services. The token service needs 200 connections. No check compared the new value with each service's floor.

**What we change.**

1. Each service owns its pool key. Owner: platform. Due 20 November.
2. Config push checks per-service floors. Owner: platform. Due 1 December.
3. Alert on token service latency above 1 s. Owner: payments. Due 10 November.

**Example of the fix.**

```yaml
token-service:
  pool:
    size: 200
    floor: 150
```

## Facts

1. The outage lasted 47 minutes.
2. The peak failure rate was 38%.
3. 61,240 payments failed.
4. 4,912 merchants were affected.
5. Config change 4471 caused the outage.
6. The token service pool fell from 200 to 20.
7. The first alert fired at 14:06.
8. The risk service was first suspected, then ruled out at 14:23.
9. The revert was pushed at 14:38.
10. The alert on token latency is due 10 November.

## Visual needs

| Id | Need |
|---|---|
| N01 | Header with severity badge, date and duration |
| N02 | KPI tiles of impact |
| N03 | System diagram with services and arrows |
| N04 | Highlight of the failing service in the diagram |
| N05 | Vertical timeline with times and events |
| N06 | Line chart of error rate by minute, with the incident window shaded |
| N07 | Markers on the chart at alert, cause found and revert |
| N08 | Callout for the root cause |
| N09 | Action table with owner and due date |
| N10 | Code block with syntax colour |
| N11 | Status colour for severity |
| N12 | Hover detail on chart marks |
| N13 | Click a timeline event to highlight its point on the chart |
| N14 | Dark mode |
| N15 | Phone layout |
| N16 | Animated drawing of the timeline on scroll |

## Clip path

Load at 1440 px. Wait 2 s. Scroll to the diagram. Hover the token service. Scroll to the timeline. Click the 14:38 event. Scroll to the chart. Hover the 14:15 point.
