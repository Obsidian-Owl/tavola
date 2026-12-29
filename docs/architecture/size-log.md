# Size log

> **Summary**
> - **What:** the appetite, forecast and size before review of each slice, in the classes of [slice size §1](../factory/sizing.md#1-what-each-class-counts).
> - **Who:** the agents that forecast a slice, and the project lead, who checks the forecast rule against this log.
> - **Decision:** each slice's pull request adds its row here (U52). [Slice size §3](../factory/sizing.md#3-size-log) says why the log lives here.

**Status:** current. **Read next:** [slice size §2](../factory/sizing.md#2-forecast-steps), [delivery roadmap](delivery-roadmap.md#1-how-to-use-this-roadmap).

## 1. Rows

The verify report counts each class, and the pull request step adds the slice's row before the first review. So each row holds sizes before review. The forecast column holds steps 2 to 4 of the forecast, without review fixes, on the same base. Git history gives the first nine rows and the SL-09 row, at the last commit before each first review in December 2026. They have no forecast.

| Slice | Feature folder | Appetite | Forecast without review fixes | Code and config | Tests | Test data | Total |
|---|---|---|---|---|---|---|---|
| SL-50 | [001-name-checks](../../features/001-name-checks/brief.md#1-problem) | 1,200 | none | 1,059 | 516 | 0 | 1,575 |
| SL-51 | [002-name-fixes](../../features/002-name-fixes/brief.md#1-problem) | 400 | none | 363 | 267 | 0 | 630 |
| Harness guards | [003-harness-guards](../../features/003-harness-guards/brief.md#1-problem) | 350 | none | 187 | 271 | 0 | 458 |
| SL-01 | [004-end-to-end-skeleton](../../features/004-end-to-end-skeleton/brief.md#1-problem) | 300 | none | 134 | 148 | 0 | 282 |
| SL-52 | [005-spec-risk-class](../../features/005-spec-risk-class/brief.md#1-problem) | 150 | none | 4 | 45 | 0 | 49 |
| SL-53 | [006-antigravity-harness](../../features/006-antigravity-harness/brief.md#1-problem) | 300 | none | 27 | 235 | 0 | 262 |
| SL-02 | [007-conformance-harness](../../features/007-conformance-harness/brief.md#1-problem) | 450 | none | 549 | 248 | 0 | 797 |
| SL-03 | [008-schemas-and-tree-types](../../features/008-schemas-and-tree-types/brief.md#1-problem) | 450 | none | 209 | 258 | 129 | 596 |
| SL-16 | [009-frame-sandbox](../../features/009-frame-sandbox/brief.md#1-problem) | 900 | none | 472 | 233 | 0 | 705 |
| SL-09 | [013-core-parse](../../features/013-core-parse/brief.md#1-problem) | 1,200 | none | 1,442 | 513 | 1,473 | 3,428 |
| SL-56 | [015-estimation-rubric](../../features/015-estimation-rubric/brief.md#1-problem) | 60 | 45 | 17 | 0 | 0 | 17 |
| SL-54 | [014-tavola-yaml](../../features/014-tavola-yaml/brief.md#1-problem) | 1,300 | none | 1,257 | 440 | 0 | 1,697 |
| SL-57 | [016-mutation-score-trial](../../features/016-mutation-score-trial/brief.md#1-problem) | 200 | 420 | 200 | 206 | 0 | 406 |
| SL-55 | [017-html-mapper-containers](../../features/017-html-mapper-containers/brief.md#1-problem) | 650 | 1,850 | 385 | 332 | 1,168 | 1,885 |
| SL-10 | [018-rich-blocks-fields](../../features/018-rich-blocks-fields/brief.md#1-problem) | 550 | 2,005 | 428 | 214 | 1,218 | 1,860 |
| SL-20 | [019-m1-decisions](../../features/019-m1-decisions/brief.md#1-problem) | 40 | 40 | 26 | 0 | 0 | 26 |
| SL-13 | [021-binary-serve-protocol](../../features/021-binary-serve-protocol/brief.md#1-problem) | 550 | 860 | 486 | 424 | 0 | 910 |
| SL-11 | [020-asset-section](../../features/020-asset-section/brief.md#1-problem) | 450 | 1,840 | 632 | 424 | 1,666 | 2,722 |
| SL-61 | [022-goal-tracker](../../features/022-goal-tracker/brief.md#1-problem) | 300 | 670 | 420 | 402 | 0 | 822 |
| SL-71 | [027-generated-user-docs](../../features/027-generated-user-docs/brief.md#1-problem) | 500 | 990 | 623 | 592 | 0 | 1,215 |
| SL-59 | [024-heading-ids](../../features/024-heading-ids/brief.md#1-problem) | 250 | 1,325 | 217 | 178 | 999 | 1,394 |
| SL-66 | [025-parser-case-backfill](../../features/025-parser-case-backfill/brief.md#1-problem) | 350 | 860 | 570 | 472 | 303 | 1,345 |
| SL-62 | [026-layout-blocks](../../features/026-layout-blocks/brief.md#1-problem) | 300 | 2,250 | 186 | 239 | 833 | 1,258 |
| SL-21 | [028-standalone-doc-view](../../features/028-standalone-doc-view/brief.md#1-problem) | 1,250 | 2,260 | 1,781 | 901 | 180 | 2,862 |
| SL-27 | [029-validator-core](../../features/029-validator-core/brief.md#1-problem) | 1,000 | 2,900 | 2,261 | 756 | 1,533 | 4,550 |
| SL-22 | [031-theme-file](../../features/031-theme-file/brief.md#1-problem) | 1,410 | 3,280 | 2,044 | 504 | 1,230 | 3,778 |
| SL-63 | [034-layout-blocks-view](../../features/034-layout-blocks-view/brief.md#1-problem) | 950 | 1,970 | 544 | 481 | 440 | 1,465 |

The appetites of the first nine rows, SL-09 and SL-54 counted tests too, under U36. SL-09 and SL-54 were briefed before U52, so they have no forecast. From SL-56 on, the appetite counts code and config only.

