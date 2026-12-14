# Brief: name checks

> **Summary**
> - **What:** the name rules of [names](../../docs/factory/names.md#1-why-names-need-rules) have no script check, so only a reviewer finds a bad name.
> - **Who:** each agent and person who adds code, files or records, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,200 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [names §7](../../docs/factory/names.md#7-checks).

## 1. Problem

[Names §7](../../docs/factory/names.md#7-checks) lists eight checks with the status "Planned: SL-50". No script runs them today. Only the `review-docs` agent finds a bad name, late and at review cost. SL-01 and SL-51 cannot start until these checks run in `ci-ok`.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-50 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): more than 3 scenarios. No change to the CALM model. |
| Appetite | 1,200 changed lines, tests included |
| Risk class | high: `tools/factory/`, `.oxlintrc.json`, `mise.toml` and `.claude/settings.json` |

The slice delivers each SL-50 row of names §7:

- `mise run factory:names`: the case rules and the verb lexicon, with a TypeScript parser (`oxc-parser`, U37).
- The word check: synonyms, generic names and short forms against the glossary (U32).
- The path check, with a glob table in `tools/factory/factory.config.json` (U30).
- The format key check of the schemas, and `factory:names --commits`.
- `factory:names TERM`, which lists each symbol that uses a term.
- The oxlint rules `unicorn/filename-case`, `id-length` and `id-denylist`.
- The Names check of `/speckit-analyze`, and a `PostToolUse` hook on the edited file.
- A ratchet against `main`, with a baseline of the current faults, in `ci-ok`.

## 3. Non-goals

- No fix of the current faults in `tools/factory`. SL-51 clears the ratchet baseline to zero.
- No Go or Python name checks. SL-14 and SL-15 add them.
- No exemplar module. SL-51, SL-14 and SL-15 add them.
- No new dependency, such as cspell or a path linter (U30, U32). U37 later allows `oxc-parser`.
- No change to the name rules of names §2 to §5.
- No check of the meaning of a name. The `review-docs` agent keeps that job.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The word check gives false faults | Agents stop on good names, or the baseline hides real faults | Each fault names the rule and the glossary row. The spec gives test cases for each rule. |
| The `PostToolUse` hook is slow | Each agent edit waits | The hook checks the edited file only. The spec sets a time budget. |
| The diff exceeds the appetite | The review takes too long | Over the appetite, record the reason and the simplest cut, such as moving the `/speckit-analyze` check and the hook to a new slice. Over twice it, go back to the project lead (U36). |

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
