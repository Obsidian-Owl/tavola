# Research: name fixes

> **Summary**
> - **What:** the design choices of the SL-51 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** test the real repository, keep an empty baseline, and pick `risk.ts` as the exemplar.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Scenario proof | One layer 3 test file runs the real checks on the real `tools/factory` folder. [U38](../../docs/architecture/decision-register.md#owner-decisions-u) allows it and amends U34, which asks for a fixture folder. | The outcome is a fact about this repository. A fixture cannot show it. | Fixture folders: they prove the checks, which SL-50 already proved |
| Baseline | Keep `names-baseline.json` with an empty list | `--ratchet` reads the file. An empty list fails each new fault. | Delete the file and the ratchet: a change to the SL-50 checks, a non-goal |
| Placeholder `_` | Rewrite each one as a `for` loop or a named parameter | `id-length` has no `_` exception, and spec §4 keeps the oxlint config except the override | Add `_` to the exceptions: a change to the rules |
| Exemplar | `risk.ts`: 44 lines, with a type, an interface, exports, a doc comment and the verbs `check*`, `get*`, `render*` and `to*` | It shows most rules of names §3 to §5 in one short file | `json.ts`: too small to show the verbs. `pull-request-body.ts`: one function. |
| `pr` | `pullRequest` | Names §4 asks for full words, and `findPullRequest` already uses them | A glossary §5 row for `PR`: a new short form for one module |
| `helpers.ts` | `fixture.ts`, with a new glossary row "Fixture" | It builds a temporary Git repository for the tests. Names §4 bans `helpers`. | `fixture-repository.ts`: longer, and the Fixture term already covers a temporary Git repository. `test-utils.ts`: a banned word. |
| Task rename | `factory:test` in `mise.toml`, the `ci` task `depends` list and `ci.yml`, in one commit | A split commit leaves a broken caller | An alias task: a second name for one task |
