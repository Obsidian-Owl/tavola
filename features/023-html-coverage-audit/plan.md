# Plan: HTML coverage audit

> **Summary**
> - **What:** a throw-away sampler on a branch draws 30 pages. Two sessions code them against a fixed catalogue, and `report.md` gives the shares.
> - **Who:** the session that runs the audit, and the project lead who reviews this plan.
> - **Decision:** code by hand against a catalogue that comes first, and test the rule with a blind second coder.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md#phase-1-sample-harness-branch).

## 1. Approach

The harness lives in `bench/html-coverage/` on the branch `claude/sl-64-harness-v3`, which never merges. `gallery.ts` holds the gallery pool and its seeded draw (FR-001). `search.ts` runs the code search queries and writes `pool.json` (FR-002). `screen.ts` takes the pool in seed order, fetches each page at its commit, and records the FR-003 checks in `candidates.json`. The judgement of each page goes in `judgements.json`.

A person's judgement decides the parts of FR-003 that a script cannot, such as "written for a person to read once". The log keeps a reason for each rejected page.

The session commits `catalogue.md` before it codes the first page (FR-006). The first coder writes `codes.json`. A second session gets only the pages, the catalogue and the bin rule, and writes `codes-2.json` (FR-010).

`parse-check.ts` parses a Tavola file for each page in the bin "v1 now", up to 5 (FR-011). It uses `@tavola/core` from the branch's own copy of `main`. `summary.ts` computes the shares, the Wilson intervals and Cohen's kappa. The session writes `report.md` on the feature branch from its output.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts of the HTML coverage harness
  accDescr: The gallery draw and the code search feed the screen. Two coders code the 30 pages against the catalogue. The parse check and the summary feed the report.
  G["Gallery draw"] --> S["Screen and fetch at commit"]
  Q["Code search"] --> S
  S --> C1["First coder"]
  S --> C2["Second coder, blind"]
  K["Catalogue"] --> C1
  K --> C2
  C1 --> P["Parse check"]
  C1 --> M["Summary"]
  C2 --> M
  P --> R["report.md"]
  M --> R
```

| Item | Value |
|---|---|
| CALM change | None. The harness is not a product node, and it never merges. |
| Decision records | None. The result is a baseline, so it needs no owner decision. |
| Impact | No CALM node. Merged paths: `features/023-html-coverage-audit/`, `docs/architecture/goal-results.md`, `docs/architecture/goal-tracker.md`, `docs/architecture/delivery-roadmap.md`. |

## 3. Test strategy

The Experiment lane proves each scenario with a section of the report ([factory §2](../../docs/factory/README.md#2-lanes)). The harness has no unit tests, because it never merges. Two checks guard the method instead. A second run of the draw gives the same 30 pages (S-001). The second coder tests the bin rule (S-003).

| Scenario | Proof | Source on the branch |
|---|---|---|
| S-001 | `report.md`: sample | `gallery.ts`, `search.ts`, `screen.ts`, `pool.json`, `candidates.json`, `judgements.json` |
| S-002 | `report.md`: coverage | `catalogue.md`, `codes.json`, `summary.ts` |
| S-003 | `report.md`: agreement | `codes-2.json`, `summary.ts` |
| S-004 | `report.md`: parse check | `parse-check.ts`, `tavola/*.tavola.md` |
| S-005 | `report.md`: records | `goal-results.md` row on the feature branch |

## 4. Complexity ledger

All rows sit on the harness branch. None reaches `main`.

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `gh api search/code` through the GitHub CLI | S-001: the only public index of committed agent pages | A web search: its order changes, so no one can repeat it |
| A seeded SHA-256 order | S-001: a draw that anyone can repeat | A random generator: its order depends on the runtime |
| No new packages | S-002 to S-004 run on Node.js and `@tavola/core` | None |

## 5. Names

The harness code never merges, so these names are not public. They still follow [names §3](../../docs/factory/names.md#3-the-verb-lexicon).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `drawGallery`, `listGalleryPool`, `shuffleBySeed`, `rankKey` | None: a pool and a draw are not glossary terms | None |
| `screenPage`, `findMarker` | None | None |
| `countBins`, `measureAgreement` | None | `renderReport` on the SL-04 branch |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One folder, no package and no workflow. |
| Anti-abstraction: one model for each concept | Pass. One record for each page, one for each code. |
| Appetite: code and config merged to `main` | 0. This slice merges only `features/` and `docs/`, which the appetite leaves out. |

## 7. Read next

- [tasks.md](tasks.md#phase-1-sample-harness-branch) gives the order of work.
