# Research: name checks

> **Summary**
> - **What:** the design choices of the SL-50 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** read rules from their doc homes, parse files one at a time, and keep a committed baseline.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Parser | `oxc-parser` `parseSync` on each file, with no type checker (U37) | No program load, so the hook meets FR-009. Node types give the case rule of each name. | The TypeScript compiler API: TypeScript 7 has none in JavaScript. Oxlint: it has no case rule for each kind of name (names §7). |
| Rule source | Parse the tables of names §3 and §4, glossary §5 and the synonym table | One fact, one place. A docs edit changes the check with no code change. | A copy of the lists in the config: a second home. |
| Synonym home | A glossary table, "Synonyms not used in code" (U33) | The glossary is the lexicon. | The config file; the "Do not write" column of glossary §3, which is prose. |
| Module constant | A `const` at module level with a literal or `as const` value | Names §5.1 asks `UPPER_SNAKE` for a module constant. A `const` that holds a function is a function. | Every top-level `const`: false faults. |
| Format keys | Keys under `properties`, and string `enum` values, of each schema that the config names | Names §5.2. JSON Schema keywords, such as `$defs`, are not format keys. | All keys in the file: false faults. |
| Commit scopes | The CALM node ids, `factory`, `review`, `features` (U35) and the base names of the docs topic files | The scope list of names §5.3 | A fixed list: drifts from the model |
| Commits that Git writes | Skip merge commits and `Revert "…"` subjects | Spec §5 | Check all: false faults |
| Baseline | Each old fault as `rule file name`, with no line, in `tools/factory/names-baseline.json` | S-009 names only the new fault. With no line, an edit above a fault does not change the file. | Counts only: cannot name the new fault. Lines too: churn on each edit. |
| Hook | `PostToolUse` on `Edit`, `Write` and `MultiEdit`. Exit 2 with the faults on standard error, so the agent reads them. | Claude Code feeds exit 2 stderr back to the agent. A post hook cannot undo the edit. | `PreToolUse`: the new text is not on disk yet. |
| Layer 3 command | `node --test --test-name-pattern {grep} 'tools/factory/test/scenarios/*.test.ts'` | Red-first runs one command for each layer. No conformance runner exists before SL-02. | A new layer: a change to engineering §5.1 outside the appetite |
| Analyze check | A prepend preset command for `speckit.analyze` that runs `factory:names --plan` | FR-011: a script, not a model, gives the result | An edit to the installed skill: `speckit:drift` fails |
