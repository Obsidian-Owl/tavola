# Contract: the names command

> **Summary**
> - **What:** the arguments, output and exit codes of `node tools/factory/src/cli.ts names`.
> - **Who:** CI, the hook, `/speckit-analyze`, agents and the test author.
> - **Decision:** one fault for each line of output; exit 1 on a fault, exit 2 in hook mode.

**Status:** draft. **Read next:** [data model](../data-model.md#1-entities), [plan](../plan.md#3-test-strategy).

## 1. Usage

| Call | Does | Exit |
|---|---|---|
| `names` | Checks every file that the config does not exclude | 0, or 1 with faults |
| `names TERM` | Lists each symbol whose words hold TERM: `kind name file:line` | 0 |
| `names --ratchet` | Counts faults by rule against the baseline | 0, or 1 when a count is above |
| `names --write` | Writes each current fault to the baseline | 0 |
| `names --commits --base REF` | Checks each commit subject from REF to `HEAD` | 0, or 1 with faults |
| `names --plan FILE` | Checks each name of the Names table of a plan | 0, or 1 with faults |
| `names --hook` | Reads the hook JSON on standard input, and checks `tool_input.file_path` only. It skips an excluded file and each fault of the baseline. | 0, or 2 with faults on standard error |

The `mise` task `factory:names` passes its arguments to the command.

## 2. Output

One fault for each line: `FILE:LINE RULE NAME: FIX`. An example: `src/trace.ts:12 names §3 handleBlock: use a verb of names §3, such as parseBlock or renderBlock`. In hook mode, a file that does not parse gives no output and exit 0.
