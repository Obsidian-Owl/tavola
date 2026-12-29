# Spec: the validator and `tavola check`

> **Summary**
> - **What:** `validate` in `@tavola/core` runs the validator stages and gives the Parse, Structure and Schema diagnostics, and the `asset` References diagnostics. `tavola check` prints them in five formats.
> - **Who:** each author, agent and CI job that checks a Tavola file, and the sessions of SL-28, SL-29 and SL-74 to SL-76. The project lead reviews this spec.
> - **Decision:** one validator for every tool, with full locations and the 34 rules of FR-006. No fixes, and no stage 6 to 8 rules.

**Status:** current. **Read next:** [brief](brief.md#2-lane-and-appetite), [plan](plan.md), [validator](../../docs/architecture/validator.md#1-stages), [rule registry](../../docs/spec/rules.md#registry).

## 1. Journey

```mermaid
journey
  accTitle: An author checks a file
  accDescr: An author or agent runs tavola check on a file. They read each problem with its rule, place and help, act on it, and check again. A CI job runs the same check with SARIF output and fails on an error.
  title An author checks a file
  section Check
    Run tavola check: 5: Author, Agent
    Read each problem and its help: 4: Author, Agent
    Correct the file and check again: 4: Author, Agent
  section CI
    Run tavola check with SARIF: 5: CI
    Fail the job on an error: 4: CI
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. A Validator class case runs through the Node adapter with `--classes validator`.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The [example file](../../docs/architecture/examples/quarterly-review.tavola.md) and a file with one problem of each kind | A caller runs `validate` | The example file gives no error and no warning. Every diagnostic of the other file matches the [diagnostic schema](../../docs/spec/schemas/diagnostic.schema.json), with the location members of FR-004. | 3, from the plan |
| S-002 | The Validator class cases of the Structure rules: `syntax`, `meta` and `id` | The harness runs them | Every case passes | 3, from the plan |
| S-003 | The Validator class cases of the Schema and asset rules, and of each row of the [one problem, one id](../../docs/spec/rules.md#rule-ids) table that this slice owns | The harness runs them | Every case passes. A body that does not parse gives no stage 2 rule of its keys or its id. | 3, from the plan |
| S-004 | Every Validator class case | `validate` runs on each one | Each `message` and `help` keeps the [message template](../../docs/architecture/validator.md#5-messages): one sentence, the pins limits and no banned word. Each rule outside `parse` in the conformance set uses a problem phrase. | 3, from the plan |
| S-005 | Files with no problem, a warning and an error, and a path that the CLI cannot read | A caller runs `tavola check` with each `--format` and `--fail-on` value | The output of each format has the form of FR-009, and the exit codes follow the [synopsis](../../docs/architecture/validator.md#2-where-the-validator-runs) | 3, from the plan |
| S-006 | A `tavola-check.json` that raises a warning, turns off a note, and tries to lower a conformance error | `tavola check` runs with that file | The first two apply. The third gives exit code 2 and names the rule. | 3, from the plan |
| S-007 | A Git repository where a commit removes a heading id | `tavola check --base HEAD~1` runs, then `tavola rules --format json` and `tavola explain id.missing` | `id.removed` names the gone id. `rules` prints every registry row, and `explain` prints its trigger. | 3, from the plan |
| S-008 | `serve --stdio` | The caller sends `validate` with `text` | The result holds the tree and the diagnostics that `validate` gives. `fix` still gives `op.unsupported`. | 3, from the plan |
| S-009 | Large files built to be slow for each new rule, such as many findings in quoted blocks, and an O46 file | `validate` runs on the first, and `tavola check` on the last | The fastest of three `validate` runs takes at most three times the fastest of three `parse` runs, plus 0.5 s. The O46 file gives `limit.exceeded` within 3 s, plus 1.5 s to start Node and the Worker, at the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `validate(bytes, options)` MUST call `parse` once, then run stages 1 to 5 in order on its result, with the skip rules of [validator §1](../../docs/architecture/validator.md#1-stages). It returns the tree and one list that holds the `parse` diagnostics and its own. |
| FR-002 | Each diagnostic MUST keep the severity of its registry row, except the newer minor version rows of [rules](../../docs/spec/rules.md#files-of-a-newer-minor-version). |
| FR-003 | The validator MUST sort the list by `byteStart`, then by rule id, and keep the order of equal pairs. A rule reports one problem once. |
| FR-004 | Each location MUST hold the byte range, 1-based lines and columns in code points, and `snippet`. A diagnostic in a rich block holds `block`, and one in a body holds `pointer`. Each diagnostic holds `url` and `fingerprint`, as [diagnostic](../../docs/spec/diagnostic.md#field-rules) defines them. |
| FR-005 | A diagnostic of this slice MUST NOT hold `fixes`. SL-74 adds them. |
| FR-006 | The validator MUST report 34 rules by their registry rows. They are every `meta`, `id` and `asset` rule, and `limit.exceeded`. They also hold every `syntax` and `schema` rule except `syntax.block-unknown-newer` and `schema.diagram-subset`. |
| FR-007 | Each rule of FR-006 MUST have a Validator class case that reports it. It also needs a case of a near miss with no diagnostic. A case of a rule outside `parse` lists only the `validator` class. Each case cites a requirement id of FR-015. `id.removed` needs a Git base, so S-007 proves it in place of a case. |
| FR-008 | `tavola-check.json` holds one member, `rules`, an object of rule id to `error`, `warning`, `note` or `off`. [Validator §2](../../docs/architecture/validator.md#2-where-the-validator-runs) says what a setting may change. A setting that lowers or turns off a rule of the conformance set MUST stop the run with exit code 2. So MUST an unknown member or rule id. |
| FR-009 | `text` gives one line per diagnostic, in the form `file:line:column: severity rule message`, then a summary. `agent` follows [validator §5](../../docs/architecture/validator.md#5-messages). `json` and `jsonl` follow [diagnostic](../../docs/spec/diagnostic.md#field-rules). `sarif` is a SARIF 2.1.0 log with the [mappings](../../docs/spec/diagnostic.md#mappings). |
| FR-010 | `tavola check` MUST read files, folders and `-` for standard input. A folder gives each `*.tavola.md` file under it, in path order. A path that the CLI cannot read gives exit code 2. |
| FR-011 | `--base <ref>` MUST read each file at that Git revision, and report `id.removed` for each explicit id that is gone. A file that is new at the head gives no `id.removed`. |
| FR-012 | `tavola rules` MUST print the registry as text, JSON or SARIF rule entries. `tavola explain <rule>` MUST print the trigger, severity, stage, fix and home of one rule, or exit 2 for an unknown id. |
| FR-013 | `serve` MUST answer `validate` with `{"tree", "diagnostics"}` of `validate`, in the Worker and with the time limit of `parse` ([SL-13 FR-007](../021-binary-serve-protocol/spec.md#3-rules)). |
| FR-014 | Every rule MUST run in time linear in the input. An internal error MUST give exit code 3 and name its stage. |
| FR-015 | A requirement table in [rules](../../docs/spec/rules.md#validator-requirements) MUST give the `R-VAL` ids that the cases cite. Its rows cover the stage order, one problem one id, each rule by its row, newer minor versions and locations. |

## 4. Non-goals

- No fixes, no `--fix`, `--diff` or `--degrade`: SL-74. No fence repair or `fence` rules beyond `fence.info-params` of `parse`.
- No `safety` or `a11y` rules: SL-75. No `ref` or `content` rules: SL-76. No `deck`, `theme`, `policy` or diagram rules ([U78](../../docs/architecture/decision-register.md#owner-decisions-u)).
- No `--profile deck` and no `--max-diagnostics` beyond the `agent` default. No change to `parse` or the tree.
- No language server and no MCP tool.

## 5. Edge cases

- A file that is not valid UTF-8 gives `syntax.encoding`, and stages 3 to 5 skip it. Stage 2 still runs on the U+FFFD text (U50).
- A plain-mode file gives `meta.front-matter-missing` when it has no front matter, and no `meta.field-required`.
- A heading id and a block id share one namespace, so `id.duplicate` covers both ([format §7](../../docs/architecture/format.md#7-ids)).
- A file whose major version is newer than the validator supports gets only its `parse` diagnostics.
- An asset section that fails as a whole gives no `asset.missing` and no `asset.unused`. `asset.invalid` or `asset.mismatch` already reports it.
- An id comment at the end of a heading whose id breaks the grammar gives `id.invalid`.
- `--base` on a path outside a Git repository gives exit code 2.
- Standard input has the file name `-` in every format.

## 6. Open questions

None. On 29 December 2026 the project lead chose to leave `syntax.block-unknown-newer` out until O49 closes. The slice that closes O49 adds the rule and its case.

## 7. Read next

- [Plan](plan.md): the design and the test strategy.
- [Validator](../../docs/architecture/validator.md#2-where-the-validator-runs): the CLI synopsis.
