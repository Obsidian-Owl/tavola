# Goal tracker

> **Summary**
> - **What:** each feature of the requirements and each quality target, with its latest result and trend, and the parser case count of each area.
> - **Who:** the project lead and each session that reports a result or adds a case.
> - **Decision:** `mise run factory:goals` writes this page, and `factory:check` fails when it is stale (U67). Do not edit it by hand.

**Status:** current. **Read next:** [goal results](goal-results.md#1-results), [traceability](traceability.md#1-features), [pins §11](pins.md#11-quality-targets-for-v1).

## 1. Features

Each row is a feature of the [requirements](../requirements.md#key-features). [Traceability §1](traceability.md#1-features) gives its proof. The success criterion of each proof experiment is its target.

| Group | Feature | Target | Proof | Verdict | Latest results | Trend |
|---|---|---|---|---|---|---|
| "Writing" | "Markdown at heart" | [experiments §1](experiments.md#1-product-experiments) | EXP-02, EXP-18 | misses | EXP-02 Tools that hide Tavola markup: 2 of 5 tools in full. Obsidian Live Preview fails. (partly, 2026-12-26, [EXP-02 report §2](../../features/011-plain-tools-yaml/report.md#2-display-s-001)). EXP-02 Saves that keep the id comments: 4 of 4 tools; VS Code and Obsidian saved 1 of 5 files (partly, 2026-12-26, [EXP-02 report §3](../../features/011-plain-tools-yaml/report.md#3-save-s-002)). EXP-02 GitHub slug equals the Tavola slug: No: GitHub gives `revenue-` for `revenue` (O35) (misses, 2026-12-26, [EXP-02 report §4](../../features/011-plain-tools-yaml/report.md#4-slugs-s-003)). EXP-18 YAML readers with Tavola values: 1 of 3. PyYAML and go-yaml give 86 of 200. (misses, 2026-12-26, [EXP-18 report §6](../../features/011-plain-tools-yaml/report.md#6-yaml-values-s-005)). EXP-18 Stable second format run: 220 of 220 cases (meets, 2026-12-26, [EXP-18 report §7](../../features/011-plain-tools-yaml/report.md#7-format-stability-s-006)). | first, first, first, first, first |
| "Writing" | "Rich blocks by name" | [experiments §1](experiments.md#1-product-experiments) | EXP-01 | Not tested | EXP-01 in M0 | none |
| "Writing" | "Check before sharing" | [experiments §1](experiments.md#1-product-experiments) | EXP-01 | Not tested | EXP-01 in M0 | none |
| "Writing" | "Predictable for agents" | [experiments §1](experiments.md#1-product-experiments) | EXP-01 | Not tested | EXP-01 in M0 | none |
| "Visuals" | "Charts and data tables" | [experiments §1](experiments.md#1-product-experiments) | EXP-07, EXP-11 | Not tested | EXP-07 in M2, EXP-11 in M2 | none |
| "Visuals" | "Diagrams" | [experiments §1](experiments.md#1-product-experiments) | EXP-08 | misses | EXP-08 Diagrams that fit the subset: 70.4% of 490 (meets, 2026-12-27, [EXP-08 report §2](../../features/012-mermaid-subset-fit/report.md#2-fit)). EXP-08 Scene keeps each node, edge and label: 0 lost on the 50 grouped diagrams (meets, 2026-12-27, [EXP-08 report §5](../../features/012-mermaid-subset-fit/report.md#5-loss)). EXP-08 Converter cost in the page, O17 limit: 3.8 KiB and 106.8 ms with ELK (meets, 2026-12-27, [EXP-08 report §6](../../features/012-mermaid-subset-fit/report.md#6-cost)). EXP-08 Converter cost in a Worker, O17 limit: 111.5 KiB against 45 KiB, and 322.5 ms against 300 ms (O41) (misses, 2026-12-27, [EXP-08 report §7](../../features/012-mermaid-subset-fit/report.md#7-worker)). | first, first, first, first |
| "Visuals" | "Doc and deck from one file" | [experiments §1](experiments.md#1-product-experiments) | EXP-09 | Not tested | EXP-09 in M3 | none |
| "Visuals" | "Consistent look" | [experiments §1](experiments.md#1-product-experiments) | EXP-20 | Not tested | EXP-20 in M3 | none |
| "Finding and reusing knowledge" | "Searchable by meaning" | [experiments §1](experiments.md#1-product-experiments) | EXP-05 | Not tested | EXP-05 in M4 | none |
| "Finding and reusing knowledge" | "Precise citations" | [experiments §1](experiments.md#1-product-experiments) | EXP-15, EXP-17 | Not tested | EXP-15 in M3, EXP-17 in M4 | none |
| "Finding and reusing knowledge" | "Self-describing" | [experiments §1](experiments.md#1-product-experiments) | EXP-05 | Not tested | EXP-05 in M4 | none |
| "Safety" | "Safe to open from anyone" | [experiments §1](experiments.md#1-product-experiments) | EXP-03 | partly | EXP-03 Leak channels with no canary request: 16 of 18 channels in Chromium only (partly, 2026-12-27, [SL-16 spec §2](../../features/009-frame-sandbox/spec.md#2-scenarios)). | first |
| "Safety" | "Self-contained by default" | [experiments §1](experiments.md#1-product-experiments) | EXP-03, EXP-04 | partly | EXP-03 Leak channels with no canary request: 16 of 18 channels in Chromium only (partly, 2026-12-27, [SL-16 spec §2](../../features/009-frame-sandbox/spec.md#2-scenarios)). Not tested: EXP-04 in M2. | first |
| "Safety" | "Organisation control" | [experiments §1](experiments.md#1-product-experiments) | EXP-21 | Not tested | EXP-21 in v1.1 | none |
| "Safety" | "Your host, your access" | [experiments §1](experiments.md#1-product-experiments) | EXP-13, EXP-15 | Not tested | EXP-13 in M4, EXP-15 in M3 | none |
| "Safety" | "Share like a document, not a website" | [experiments §1](experiments.md#1-product-experiments) | EXP-16 | Not tested | EXP-16 in M3 | none |
| "Extending" | "New components, same safety" | [experiments §1](experiments.md#1-product-experiments) | EXP-12 | Not tested | EXP-12 in M1 | none |
| "Extending" | "Graceful fallback" | [experiments §1](experiments.md#1-product-experiments) | EXP-11 | Not tested | EXP-11 in M2 | none |

## 2. Quality targets

Each row is a criterion of [pins §11](pins.md#11-quality-targets-for-v1), which holds its target.

| Criterion | Target | Proof | Verdict | Latest results | Trend |
|---|---|---|---|---|---|
| Safety | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-03 | partly | EXP-03 Leak channels with no canary request: 16 of 18 channels in Chromium only (partly, 2026-12-27, [SL-16 spec §2](../../features/009-frame-sandbox/spec.md#2-scenarios)). | first |
| Markdown compatibility | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-02 | misses | EXP-02 Tools that hide Tavola markup: 2 of 5 tools in full. Obsidian Live Preview fails. (partly, 2026-12-26, [EXP-02 report §2](../../features/011-plain-tools-yaml/report.md#2-display-s-001)). EXP-02 Saves that keep the id comments: 4 of 4 tools; VS Code and Obsidian saved 1 of 5 files (partly, 2026-12-26, [EXP-02 report §3](../../features/011-plain-tools-yaml/report.md#3-save-s-002)). EXP-02 GitHub slug equals the Tavola slug: No: GitHub gives `revenue-` for `revenue` (O35) (misses, 2026-12-26, [EXP-02 report §4](../../features/011-plain-tools-yaml/report.md#4-slugs-s-003)). | first, first, first |
| Agent reliability | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-01 | Not tested | EXP-01 in M0 | none |
| Experience | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-09 | Not tested | EXP-09 in M3 | none |
| Implementation cost | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-06 | meets | EXP-06 Core parse of 50 KiB, laptop median: 44.2 ms against 150 ms (meets, 2026-12-26, [EXP-06 report §2](../../features/002-parse-speed/report.md#2-budgets)). | first |
| Bundle size | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-07 | Not tested | EXP-07 in M2 | none |
| Accessibility | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-11 | Not tested | EXP-11 in M2 | none |
| Behaviour with JavaScript off | [pins §11](pins.md#11-quality-targets-for-v1) | BRW-08 | Not tested | BRW-08 | none |
| Agent and crawler access | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-15 | Not tested | EXP-15 in M3 | none |
| Presentation against HTML | [pins §11](pins.md#11-quality-targets-for-v1) | EXP-22 | Not tested | EXP-22 in M2, M3 | none |

## 3. Parser cases

The count holds each case file whose classes hold `parser`, under the area with the longest matching prefix. [Goal results §2](goal-results.md#2-case-targets) gives the targets.

| Area | Prefixes | Cases | Target | Owner |
|---|---|---|---|---|
| Base syntax | `syn-base`, `syn-alert`, `syn-footnote` | 9 | 80 | SL-68 |
| Encoding and mode | `syn-encoding`, `syn-mode` | 4 | 30 | SL-69 |
| Front matter and version | `syn-front-matter`, `syn-fields`, `syn-version` | 10 | 40 | SL-69 |
| Tavola YAML | `syn-yaml` | 0 | 50 | SL-69 |
| Rich blocks | `syn-rich` | 13 | 40 | SL-70 |
| Raw HTML and comments | `syn-html` | 8 | 20 | SL-68 |
| Reserved containers | `syn-container` | 5 | 20 | SL-68 |
| Ids and slugs | `syn-id` | 10 | 40 | SL-59 |
| Assets | `pkg` | 27 | 40 | SL-70 |
| Limits | `syn-limit` | 0 | 40 | SL-70 |
| Layout blocks | `lay` | 30 | 30 | SL-62 |
| Other | none | 0 | none | none |
| Total | all | 116 | 430 | none |

## 4. Other results

| Proof | Verdict | Latest results | Trend |
|---|---|---|---|
| ENG-10 | partly | ENG-10 Core parser mutation score, `all` set: 78.8% against 80% at M2 (partly, 2026-12-27, [SL-57 report §1](../../features/016-mutation-score-trial/report.md#1-scores)). ENG-10 Mutation score of the conformance cases alone, `cases` set, core and assets: 56.6% of 4,574 mutants: core 53.2%, assets 82.1% (baseline, 2026-12-28, [SL-66 plan §6](../../features/025-parser-case-backfill/plan.md#6-gates)). | first, baseline |
| U70 | baseline | U70 SL-64: agent HTML documents that v1 can express: 2 of 26 now; 12 of 26 (46.2%) with layout blocks (baseline, 2026-12-28, [SL-64 report §2](../../features/023-html-coverage-audit/report.md#2-coverage)). | baseline |
| EXP-23 | misses | EXP-23 v1 document ranks at or above HTML with CSS, two model judges: 0 of 24 judgements; mean 3.22 against 5.77 for HTML with script (misses, 2026-12-29, [EXP-23 report §1](../../features/030-visual-ceiling/report.md#1-verdict)). EXP-23 Visual needs that v1, a planned slice or an extension can draw: 70% of 96 document needs against 80% (misses, 2026-12-29, [EXP-23 report §6](../../features/030-visual-ceiling/report.md#6-limits-map)). | first, first |
