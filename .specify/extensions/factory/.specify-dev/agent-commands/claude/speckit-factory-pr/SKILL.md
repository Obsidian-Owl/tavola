---
name: speckit-factory-pr
description: Write a visual PR body from the spec, the trace and the gate results
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Obsidian-Owl
  source: factory:commands/speckit.factory.pr.md
  version: 0.1.0
user-invocable: true
disable-model-invocation: false
---

# Pull request: write a visual body

Write the pull request body that a person can read in two minutes. Read `docs/factory/README.md` (factory §7) for the layout.

## User input

```text
$ARGUMENTS
```

## Steps

1. **Load.** Read `brief.md`, `spec.md`, `plan.md`, the output of `/speckit-factory-verify` and `git log origin/main..HEAD`.
   Add the size row from the verify output to the log of `docs/factory/sizing.md` §3, and commit it.
2. **Write.** Fill `.github/pull_request_template.md`. Keep each heading. Write the body to `.git/factory-pr-body.md`.
   - **Summary:** what changed, for whom, and the decision that the reader must make.
   - **Risk class:** the result of the risk gate, on the line `**Risk class:** high`, `medium` or `low`.
   - **Diagram:** a Mermaid diagram of the changed CALM nodes, with `accTitle` and `accDescr`.
   - **Evidence:** a table of scenario, test and result, from the trace. Link the screenshots of the browser tests.
   - **Architecture:** the CALM change and the decision records, or "none".
   - **Security:** tool findings, new dependencies and changed controls, or "none".
   - **Next step:** what a person must do, or "none".
3. **Check.** Run `node tools/factory/src/cli.ts pr-body --file .git/factory-pr-body.md`. Correct each problem.
4. **Open.** Open a draft pull request with this body. Never mark it ready for review yourself unless the user asks.

## Rules

- Sentences of 25 words or fewer. Active voice. Australian English.
- State facts from the gate output only. Never claim a result without its evidence.