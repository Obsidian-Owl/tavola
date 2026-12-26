# Quickstart: agent output

> **Summary**
> - **What:** how to check the SL-05 harness, run it on the project lead's Mac, and write the report.
> - **Who:** the session that runs EXP-01, through Remote Control on the project lead's Mac.
> - **Decision:** none. This file is a run guide.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [data model](data-model.md#1-entities).

## 1. Check the harness

1. Check out the branch `test/exp-01-agent-output`. In `bench/agent-output`, run `pnpm install --frozen-lockfile`. The folder is its own pnpm workspace.
2. Run `node self-check.ts`.

Expected: each syntax trap fixture gives its rule, each Skill example gives no error, and each Skill main file is within its budget.

## 2. Run on the Mac

1. Check that `claude` and `codex` are signed in, and that the Mac does not sleep on mains power.
2. Run the pilot: `node run.ts --agent claude --agent codex --tasks 5 --attempts 1`. It gives the run time for each file.
3. Run the whole set: `node run.ts --agent claude --agent codex`. A restart with the same command skips the finished runs.

Expected: `results.jsonl` holds 400 lines, 200 for each agent.

## 3. Write the report

1. Run `node fixes.ts results.jsonl` to check the fixes and add seeded faults up to 200.
2. Run `node report.ts results.jsonl`.
3. Write `features/010-agent-output/report.md` on the feature branch from the output.

Expected: a verdict for each criterion of EXP-01, with its count, its rate and its interval.
