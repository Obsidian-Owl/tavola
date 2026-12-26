# Quickstart: parse speed

> **Summary**
> - **What:** how to run the SL-04 harness on a CI runner and on a laptop, and what each run gives.
> - **Who:** the session that runs EXP-06, and the project lead, who runs it once on a laptop (FR-008).
> - **Decision:** none. This file is a run guide.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [data model](data-model.md#1-entities).

## 1. Run on a CI runner

1. Push to the branch `test/exp-06-parse-speed`. The workflow `parse-speed.yml` runs on `ubuntu-24.04`, with the sweep on to 4 s of CI time.
2. Wait about 30 minutes. The job uploads `results-ci.json` in the artefact `results-ci-attempt-N`. It also prints the run in the job log, between `EXP-06-RESULTS-BEGIN` and `EXP-06-RESULTS-END`.
3. The next day, run the job again for the second run, as research row "Runner" requires.

Expected: each run holds samples for every measure of [the data model](data-model.md#1-entities). The job fails if a measure has fewer than 30 samples.

## 2. Run on the laptop

1. Use a 2024 laptop on mains power, with other apps closed.
2. Check out the branch, and run `mise install` at the repository root.
3. In `bench/parse-speed`, run `mise exec -- pnpm install --frozen-lockfile`. The folder is its own pnpm workspace. `mise exec` uses Node.js 26 and pnpm 12, even where the shell does not activate mise.
4. Run `mise exec -- node run.ts --only parse --out results-laptop.json`.
5. Send `results-laptop.json` and the laptop model to the session.

Expected: one file with the parse samples of the 50 KiB files. It takes about two minutes.

## 3. Write the report

1. Download the artefact of each CI run. In `bench/parse-speed`, save the first run as `results-ci.json` and the second as `results-ci-2.json`.
2. In `bench/parse-speed`, run `node run.ts --report results-ci.json results-ci-2.json --laptop results-laptop.json`.
3. Write `features/002-parse-speed/report.md` on the feature branch from the output.

Expected: a verdict for each budget of [pins §9](../../docs/architecture/pins.md#9-time-budgets), the proposed body byte limit and a calibration factor for each CI run.
