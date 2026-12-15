# Data model: name checks

> **Summary**
> - **What:** the values that the `names` command reads and writes.
> - **Who:** the implementer and the test author.
> - **Decision:** each fault is one `NameProblem`. The ratchet counts problems by rule, and names each fault that the baseline does not hold.

**Status:** draft. **Read next:** [plan](plan.md#5-names), [contract](contracts/names-command.md#1-usage).

## 1. Entities

| Entity | Fields | Source or rule |
|---|---|---|
| `Lexicon` | `verbs`, `vagueVerbs`, `genericNames`, `genericModules`, `shortForms`, `synonyms` (word to term), `terms` (each glossary word) | Names §3 and §4; glossary §2, §3, §5, §6 and the synonym table |
| `NameProblem` | `file`, `line`, `rule` (such as `names §5.1`), `name`, `fix` | FR-002. `line` is 1 for a path, a schema with no case or a commit. For a commit, `file` is the short commit sha. |
| `RatchetBaseline` | A JSON array, sorted, of `{ "rule", "file", "name" }`: one for each old fault | `tools/factory/names-baseline.json` (FR-008) |
| Config `names` | `paths`: list of `{ glob, case }`; `exclude`: globs; `schemaCases`: schema path to `kebab-case` or `camelCase`; `externalKeys`: keys of external standards | `tools/factory/factory.config.json` (U30) |
| `SymbolRow` | `name`, `kind`, `file`, `line` | `findSymbols` (FR-006) |

## 2. Formats

| Item | Format |
|---|---|
| Synonym table | A glossary table under a heading with the text "Synonyms not used in code". Its columns are `Synonym` and `Term`. The check finds it by the heading text, at any heading level. |
| Path glob | A glob that ends with `/` matches folders. Any other glob matches files. Paths are relative to the repository root. |
| Fault line | `FILE:LINE RULE NAME: FIX`, as [contract §2](contracts/names-command.md#2-output) gives |

## 3. Rule ids

The rule id is the names section that the fault breaks: `names §2`, `names §3`, `names §4`, `names §5.1`, `names §5.2` and `names §5.3`. The baseline keys use these ids. The output prints each id as plain text.

## 4. Ratchet states

| Count against the baseline | Result |
|---|---|
| Above, for any rule | Fail. The output lists each fault that the baseline does not hold. |
| Equal | Pass |
| Below | Pass, with advice to run `factory:names --write` and commit the new baseline |
