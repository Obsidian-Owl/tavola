# Goal results

> **Summary**
> - **What:** the one home of each measured result against a feature or a quality target, and of the parser case target of each area.
> - **Who:** each session that reports a result or adds parser cases, and the project lead, who reads the [goal tracker](goal-tracker.md#1-features).
> - **Decision:** a pull request that reports a result adds its row to §1 (U67). `mise run factory:goals` then writes the goal tracker from this file.

**Status:** current. **Read next:** [goal tracker](goal-tracker.md#1-features), [experiments](experiments.md#1-product-experiments), [pins §11](pins.md#11-quality-targets-for-v1).

## 1. Results

Each row is one result. The proof id is an experiment or a decision, such as `EXP-06` or `ENG-10`. The verdict is `meets`, `partly`, `misses` or `baseline`. A `baseline` result has no target to meet. The evidence links the report that holds the detail. The tracker compares the two newest verdicts of one proof id and measure to give the trend.

| Date | Proof | Measure | Value | Verdict | Evidence |
|---|---|---|---|---|---|
| 2026-12-26 | EXP-06 | Core parse of 50 KiB, laptop median | 44.2 ms against 150 ms | meets | [EXP-06 report §2](../../features/002-parse-speed/report.md#2-budgets) |
| 2026-12-26 | EXP-02 | Tools that hide Tavola markup | 2 of 5 tools in full. Obsidian Live Preview fails. | partly | [EXP-02 report §2](../../features/011-plain-tools-yaml/report.md#2-display-s-001) |
| 2026-12-26 | EXP-02 | Saves that keep the id comments | 4 of 4 tools; VS Code and Obsidian saved 1 of 5 files | partly | [EXP-02 report §3](../../features/011-plain-tools-yaml/report.md#3-save-s-002) |
| 2026-12-26 | EXP-02 | GitHub slug equals the Tavola slug | No: GitHub gives `revenue-` for `revenue` (O35) | misses | [EXP-02 report §4](../../features/011-plain-tools-yaml/report.md#4-slugs-s-003) |
| 2026-12-26 | EXP-18 | YAML readers with Tavola values | 1 of 3. PyYAML and go-yaml give 86 of 200. | misses | [EXP-18 report §6](../../features/011-plain-tools-yaml/report.md#6-yaml-values-s-005) |
| 2026-12-26 | EXP-18 | Stable second format run | 220 of 220 cases | meets | [EXP-18 report §7](../../features/011-plain-tools-yaml/report.md#7-format-stability-s-006) |
| 2026-12-27 | EXP-03 | Leak channels with no canary request | 16 of 18 channels in Chromium only | partly | [SL-16 spec §2](../../features/009-frame-sandbox/spec.md#2-scenarios) |
| 2026-12-27 | EXP-08 | Diagrams that fit the subset | 70.4% of 490 | meets | [EXP-08 report §2](../../features/012-mermaid-subset-fit/report.md#2-fit) |
| 2026-12-27 | EXP-08 | Scene keeps each node, edge and label | 0 lost on the 50 grouped diagrams | meets | [EXP-08 report §5](../../features/012-mermaid-subset-fit/report.md#5-loss) |
| 2026-12-27 | EXP-08 | Converter cost in the page, O17 limit | 3.8 KiB and 106.8 ms with ELK | meets | [EXP-08 report §6](../../features/012-mermaid-subset-fit/report.md#6-cost) |
| 2026-12-27 | EXP-08 | Converter cost in a Worker, O17 limit | 111.5 KiB against 45 KiB, and 322.5 ms against 300 ms (O41) | misses | [EXP-08 report §7](../../features/012-mermaid-subset-fit/report.md#7-worker) |
| 2026-12-27 | ENG-10 | Core parser mutation score, `all` set | 78.8% against 80% at M2 | partly | [SL-57 report §1](../../features/016-mutation-score-trial/report.md#1-scores) |
| 2026-12-28 | ENG-10 | Mutation score of the conformance cases alone, `cases` set, core and assets | 56.6% of 4,574 mutants: core 53.2%, assets 82.1% | baseline | [SL-66 plan §6](../../features/025-parser-case-backfill/plan.md#6-gates) |
| 2026-12-28 | U70 | SL-64: agent HTML documents that v1 can express | 2 of 26 now; 12 of 26 (46.2%) with layout blocks | baseline | [SL-64 report §2](../../features/023-html-coverage-audit/report.md#2-coverage) |
| 2026-12-29 | EXP-23 | v1 document ranks at or above HTML with CSS, two model judges | 0 of 24 judgements; mean 3.22 against 5.77 for HTML with script | misses | [EXP-23 report §1](../../features/030-visual-ceiling/report.md#1-verdict) |
| 2026-12-29 | EXP-23 | Visual needs that v1, a planned slice or an extension can draw | 70% of 96 document needs against 80% | misses | [EXP-23 report §6](../../features/030-visual-ceiling/report.md#6-limits-map) |

## 2. Case targets

The [M1 exit](roadmap.md#21-milestone-exit-criteria) needs 400 parser cases. Each area holds the cases whose `id` starts with one of its prefixes. The longest prefix wins. The owner writes the cases up to the target (U67). The M1 exit also runs the cases in Chromium, and no slice owns that run yet ([O53](open-items.md)).

| Area | Prefixes | Target | Owner |
|---|---|---|---|
| Base syntax | `syn-base`, `syn-alert`, `syn-footnote` | 80 | SL-68 |
| Encoding and mode | `syn-encoding`, `syn-mode` | 30 | SL-69 |
| Front matter and version | `syn-front-matter`, `syn-fields`, `syn-version` | 40 | SL-69 |
| Tavola YAML | `syn-yaml` | 50 | SL-69 |
| Rich blocks | `syn-rich` | 40 | SL-70 |
| Raw HTML and comments | `syn-html` | 20 | SL-68 |
| Reserved containers | `syn-container` | 20 | SL-68 |
| Ids and slugs | `syn-id` | 40 | SL-59 |
| Assets | `pkg` | 40 | SL-70 |
| Limits | `syn-limit` | 40 | SL-70 |
| Layout blocks | `lay` | 30 | SL-62 |
