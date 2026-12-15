# Brief: name fixes

> **Summary**
> - **What:** `tools/factory` breaks its own name rules, so the name checks run with a baseline and an oxlint override.
> - **Who:** each agent and person who changes `tools/factory`, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 400 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [names §7](../../docs/factory/names.md#7-checks).

## 1. Problem

SL-50 made the name checks, but `tools/factory` still holds its old faults. The ratchet baseline lists 20 faults of names §4 and §5.1, such as `pr`, `item` and `register`. An override turns off `id-length` and `id-denylist` for `tools/factory`, and that hides 101 one-letter names and 7 denied names. The `mise` task `test:factory` breaks the `area:name` form of [names §5.3](../../docs/factory/names.md#53-commands-files-and-records). No TypeScript module is the exemplar that names §6 promises.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-51 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. No new behaviour for users of the factory. No change to the CALM model. |
| Appetite | 400 changed lines, tests included. Each rename changes a declaration and its uses, so the count is above the usual 300. |
| Risk class | high: `tools/factory/`, `mise.toml`, `.oxlintrc.json` and `.github/workflows/ci.yml` |

The slice has three parts, one for each scenario:

- **Baseline zero.** Rename each fault in `tools/factory/names-baseline.json` and each file name that joins two words, such as `prbody.ts` and `redfirst.ts`. The baseline becomes empty.
- **Oxlint on.** Remove the `tools/factory` override from `.oxlintrc.json`, and rename each one-letter and denied name.
- **Task name and exemplar.** Rename `test:factory` to `factory:test` in `mise.toml` and `ci.yml`. Pick one module as the TypeScript exemplar.

Shared and unowned paths: `.github/` is a shared path. The brief also changes `.oxlintrc.json`, the SL-51 text of `docs/factory/names.md` §6 and §7, and the exemplar line of `.claude/agents/implementer.md`. None of these is in the Owns cell.

## 3. Non-goals

- No change to what a factory command does, or to its output, flags or exit codes.
- No change to the name rules of names §2 to §5, or to the checks of SL-50.
- No Go or Python exemplar. SL-14 and SL-15 add them.
- No rename outside `tools/factory`, except the `mise` task and its callers.
- No new dependency.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A rename changes behaviour | A factory gate passes or fails in a new way | Each existing test runs green before and after each rename. The coverage gates of `factory:test` stay the same. |
| A one-letter name has no clear replacement | Long, noisy names in short callbacks | Use the glossary term for the concept, and follow the exemplar. Record each hard case in the plan's Names table. |
| The renamed task breaks a caller | `ci-ok` or a local run calls a task that no longer exists | Search the repository for `test:factory`. The spec lists each caller. |
| The diff exceeds the appetite | The review takes too long | Over the appetite, record the reason and the simplest cut, such as moving the exemplar to its own slice. Over twice it, go back to the project lead (U36). |

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
