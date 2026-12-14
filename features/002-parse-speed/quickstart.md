# Quickstart: parse speed

> **Summary**
> - **What:** how to run the SL-04 harness on a CI runner and on a laptop, and what each run gives.
> - **Who:** the session that runs EXP-06, and the project lead, who runs it once on a laptop (FR-008).
> - **Decision:** none. This file is a run guide.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [data model](data-model.md#1-entities).

## 1. Run on a CI runner

1. Push to the branch `test/exp-06-parse-speed`. The workflow `parse-speed.yml` runs on `ubuntu-24.04`.
2. Wait about 30 minutes. The job uploads the artefact `results-ci.json`.
3. The next day, re-run the job from the Actions page for the second run, as research row "Runner" requires.

Expected: each run holds samples for every measure of [the data model](data-model.md#1-entities). The job fails if a measure has fewer than 30 samples.

## 2. Run on the laptop

1. Use a 2024 laptop on mains power, with other apps closed.
2. Check out the branch, then run `pnpm install` and `node bench/parse-speed/run.ts --only parse --out results-laptop.json` from the repository root.
3. Send `results-laptop.json` and the laptop model to the session.

Expected: one file with the parse samples of the 50 KiB files. It takes about two minutes.

## 3. Write the report

1. Run `node bench/parse-speed/run.ts --report results-ci.json results-ci-2.json results-laptop.json`.
2. Copy the output to `features/002-parse-speed/report.md` on the feature branch.

Expected: a verdict for each budget of [pins §9](../../docs/architecture/pins.md#9-time-budgets), the proposed body byte limit and the calibration factor.
