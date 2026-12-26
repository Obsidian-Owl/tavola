# Quickstart: Mermaid subset fit

> **Summary**
> - **What:** how to build the SL-07 sample, run the harness on a CI runner and write the report.
> - **Who:** the session that runs EXP-08.
> - **Decision:** none. This file is a run guide.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [research](research.md#1-decisions).

## 1. Build the sample

1. Check out the branch `test/exp-08-mermaid-subset`. In `bench/mermaid-subset`, run `pnpm install --frozen-lockfile`.
2. Run `node search.ts --seed 8 --out sample.json` with a GitHub token in `GITHUB_TOKEN`. Code search allows about 10 requests a minute, so it takes a few minutes.
3. Commit `sample.json`. It holds sources and hashes, not diagram text.

Expected: 250 flowcharts, 250 sequence diagrams and a pool of grouped flowcharts for the FR-005 top-up.

## 2. Run on a CI runner

1. Push to the branch. The workflow `mermaid-subset.yml` runs on `ubuntu-24.04`.
2. The job uploads `results.json` in the artefact `results-attempt-N`. It also prints the run in the job log, between `EXP-08-RESULTS-BEGIN` and `EXP-08-RESULTS-END`.

Expected: a result for each diagram of the sample. The job fails if a known case of the subset check gives the wrong answer.

## 3. Write the report

1. Save the artefact as `results.json` in `bench/mermaid-subset`.
2. Run `node run.ts --report results.json`.
3. Write `features/012-mermaid-subset-fit/report.md` on the feature branch from the output.

Expected: a verdict for each of the six parts, S-001 to S-006, and the O17 answer.
