---
name: speckit-factory-verify
description: Run every factory gate and report each result with its evidence
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Obsidian-Owl
  source: factory:commands/speckit.factory.verify.md
  version: 0.1.0
user-invocable: true
disable-model-invocation: false
---

# Verify: run every gate

Run each gate. Report each result with its evidence. Change no product code in this step. Read `docs/architecture/engineering.md` (engineering §6) for the gates.

## User input

```text
$ARGUMENTS
```

## Steps

1. **Run the gates.** Run `mise run ci`. It runs the format, lint, type, dead-code, factory, CALM, docs and workflow checks.
2. **Run the scenario tests.** Run the commands that `tools/factory/factory.config.json` gives for layers 3, 5 and 6. Each scenario test MUST pass.
3. **Trace.** Run `mise run factory:trace`. Each scenario MUST have a test.
4. **Risk.** Run `node tools/factory/src/cli.ts risk --base origin/main`. Record the risk class.
5. **Scope.** Compare the changed files with the `Files:` lists in `tasks.md`. List each file outside the lists.
6. **Size.** Count the changed lines that `docs/factory/README.md` §2 counts: `git diff --shortstat origin/main...HEAD -- . ':!features' ':!docs' ':!.specify' ':!.claude/skills' ':(exclude,glob)**/*-lock.*' ':(exclude,glob)**/*.lock'`. Take off the other generated files that §2 names. Split the count into the classes of `docs/factory/sizing.md` §1. Compare code and config with the appetite in `brief.md`. Over it, give the reason and the simplest cut. Over twice it, the next step is the project lead. Report the slice's row for `docs/architecture/size-log.md`, with the forecast of `sizing.md` §2 steps 2 to 4.

## Limits

- If a gate fails, report it. Do not correct product code here. The implementer corrects it.
- If one gate fails twice for the same reason, stop and report to the project lead.
- Never mark a gate as passed without its output.

## Output

A table: gate, result, evidence (a command and the last lines of its output). Then the risk class, the files outside the task lists, the size of each class against the forecast, and the next step: `/speckit-factory-pr`, or the gate to correct.