# Names in code, files and records

> **Summary**
> - **What:** the rules for each name in Tavola: identifiers, files, folders, format keys, commands, commits and ids, and the check for each rule.
> - **Who:** agents and people who add a name, and the reviewers who check it.
> - **Decision:** one concept has one word, from the glossary. Each verb has one meaning. Scripts check each rule in CI, and a ratchet stops new faults.

**Status:** current. **Read next:** [glossary](../glossary.md#3-words-with-one-meaning), [guardrails](guardrails.md#3-guardrail-matrix), [constitution](../../.specify/memory/constitution.md#article-11-names-from-the-lexicon).

## 1. Why names need rules

Each agent session starts with no memory of the last one. It copies the names in its context, and it picks a synonym when no rule stops it.

| Evidence | What it means here |
|---|---|
| LLM code differs from human code in style. Two of the style faults are mixed case formats and generic names ([Wang et al., FSE 2025](https://arxiv.org/abs/2407.00456)). | The case rules of §5 and the deny list of §4 need a check, not only an instruction. |
| Word names let people find defects 19% faster than letters or abbreviations ([Hofmeister et al. 2017](https://www.se.cs.uni-saarland.de/publications/docs/HoSeHo17.pdf)). | Use full words. Allow only the abbreviations of §4. |
| Names that mislead cause the largest drop in model comprehension of code ([Lexical superstition study](https://arxiv.org/pdf/2609.26388)). | A bad name harms the next agent session too, so drift grows. |
| The style of the examples in the context sets the style of the output ([ICL study](https://arxiv.org/pdf/2508.06414)). | Each language has an exemplar module (§6). |
| Context files add cost and do not raise task success. Agents do follow concrete rules in them ([Gloaguen et al. 2026](https://arxiv.org/abs/2602.11988)). | `AGENTS.md` links this file in one line. The checks of §7 enforce the rules. |

In December 2026, the factory tools had three meanings of `check*`, three forms for a list of problems and 71 one-letter names. The Tavola schemas used three key cases. This file and C71 correct those faults.

## 2. The lexicon

The [glossary](../glossary.md#1-how-to-use-this-glossary) is the lexicon. A name in code uses the glossary word for its concept, in the case of its language.

| Rule | Detail |
|---|---|
| One concept, one word | Use the glossary term. Never use a synonym for a concept that has a term. |
| One word, one concept | Do not use a term for a second concept. [Glossary §3](../glossary.md#3-words-with-one-meaning) gives the qualifiers, such as "trust level" and "heading level". |
| Same word in each language | Only the case changes: `parseDocument`, `ParseDocument`, `parse_document`. |
| New concept | Add the glossary row in the same pull request, before the code uses the word. |
| Code name of a term | The term in the case of the language. "Slide cell" gives `SlideCell` and `slide_cell`. The table below lists each exception. |

| Glossary term | Code name | Reason |
|---|---|---|
| Tavola document, Tavola file | `Document`, `document` | "Tavola" is the namespace of each package. A Tavola file is a document in code (U28). |
| Tavola tree | `Tree` | The same reason. Not `TypedTree`. |
| Doc view, doc model, doc PDF | `DocumentView`, `DocumentModel`, `DocumentPdf` | U28 bans `doc` in names. |

## 3. The verb lexicon

Each verb at the start of a function or method name has one meaning and one result shape. The table holds the TypeScript form. Go and Python use the same verbs.

The table is open. A specific verb that is not in it, such as `present*`, is allowed. It keeps one meaning in all the code, and it is never a vague verb of the second table.

| Verb | Meaning | Result |
|---|---|---|
| `parse*` | Text or bytes to a typed value | The value, such as `parse(bytes): Tree` ([implementation §2](../architecture/implementation.md#2-one-core)). It does not throw for bad input. |
| `validate*` | Check a value against the rules | `Diagnostic[]`. An empty list means valid. It does not throw. |
| `assert*` | Stop on a broken precondition or bad argument | Throws. Returns nothing, or its input with a narrower type. |
| `check*` | Run one factory gate, in `tools/factory` only | A gate result with its list of problems |
| `verify*` | Verify a signature or an attestation, or run the factory verify step | A verification result |
| `is*`, `has*`, `can*` | Answer a question with no side effect | `boolean` |
| `get*` | Return a value that always exists. No I/O. | The value |
| `find*` | Search for a value that can be absent | `undefined`, or a list that can be empty |
| `read*` | Read bytes or text from disk or a stream | The raw bytes or text |
| `load*` | Read, then parse | The parsed value |
| `write*` | Write bytes or text to disk or a stream | Nothing |
| `build*` | Make a value from other values, with no I/O | The new value |
| `render*` | Make output that a person sees: a scene, HTML, Markdown or text | The output |
| `to*`, `from*` | Convert one form to another | The other form |

| Do not write | Write |
|---|---|
| `handle*`, `process*`, `manage*`, `do*`, `perform*` | A specific verb that says what the function does. Event handlers use `on*`. |
| `validate*` that throws, or `check*` in product code | `assert*` or `validate*` |
| `issues`, `errors` or `failures` for a list of faults | `diagnostics` in product code; `problems` in `tools/factory` |
| `error` for a fault that is not thrown | A diagnostic with the severity `error` |

## 4. Words to avoid

| Rule | Detail |
|---|---|
| Full words | Use full words. Use an abbreviation only if [glossary §5](../glossary.md#5-abbreviations-and-units) lists it, such as `csv`, `pdf` or `url`. |
| Common short names | Allowed: `id`, `i` and `j` (a loop index), `T` (a type parameter), and the Go names `err`, `ctx`, `ok` and short receivers |
| Generic names | Never name a value only `data`, `info`, `item`, `obj`, `temp`, `tmp`, `val`, `value2` or `result2`. Name what it holds. |
| Generic modules | Never name a file or a module `utils`, `helpers`, `common`, `misc`, `shared` or `lib`. Name it after its concept. |
| One-letter names | Only a loop index, a type parameter or a Go receiver. A callback parameter is a word: `(feature) => …`, not `(f) => …`. |
| `doc` | Never in a name in code (U28). Spell out the view terms: `DocumentView`, not `DocView`. The CLI value `--profile doc` is a value, not a name. |
| `file` | Only for a path, bytes on disk, or a glossary term with "file", such as `ThemeFile`. A Tavola file is a `Document` (U28). |
| Negative booleans | Name a boolean for the true case: `isSigned`, not `isNotSigned`. |
| Type in the name | No `I` prefix, and no `Type`, `Interface`, `Class`, `Enum` or `Impl` suffix |

## 5. Case rules

### 5.1 Code

| Item | TypeScript | Go | Python |
|---|---|---|---|
| Value, function, method | `camelCase` | `mixedCaps`; exported `MixedCaps` | `snake_case` |
| Type, class, interface | `PascalCase` | `MixedCaps` | `PascalCase` |
| Constant | `UPPER_SNAKE` for a module constant | `MixedCaps` | `UPPER_SNAKE` |
| Initialism | One word: `parseUrl`, `CsvTable` | Fixed case: `ParseURL`, `CSVTable`, `ID` | One word: `parse_url` |
| Source file | `kebab-case.ts` | `snake_case.go`, `_test.go` | `snake_case.py` |
| Test file | `name.test.ts` for `name.ts` | `name_test.go` | `test_name.py` |
| Package or module | `@tavola/kebab-case`, folder `kebab-case` | Short, lower case, one word, no stutter: `tavola.Validate`, not `tavola.TavolaValidate` | `tavola`, `snake_case` modules |
| Getter | `get*` only if §3 allows it | No `Get` prefix: `Owner()` | A property |

### 5.2 Format keys and values

A format key is a key in a file that a person writes. Its case is part of the format, and it cannot change after v1.0 (U27).

| Where | Case | Examples |
|---|---|---|
| Front matter, rich block bodies, theme keys that Tavola owns, policy files | `kebab-case` | `slide-level`, `x-title`, `number-format`, `max-bytes`, `tavola-policy` |
| Enum values and names in those files | `kebab-case` | `show-data`, `built-in`, `category-1` |
| A policy or a theme, wherever it goes: a file, a message or an API option, such as the renderer option `policy` | `kebab-case`, as in its schema | `external-data`, `theme-version` |
| Developer contracts: extension manifest, catalogue entry, protocol messages, diagnostics, search records, renderer API | `camelCase`, the same as the TypeScript type | `datasetRefs`, `byteStart`, `formatVersion` |
| Keys of an external standard | The case of that standard | DTCG `colorSpace`, Mermaid `maxEdges`, JSON Schema `$defs` |
| Rule ids | `category.kebab-name` | `content.chart-option` |
| DOM ids of the renderer | The prefix `tav-`, then `kebab-case` | [Browser §4.2](../architecture/browser.md#42-embedded-mode) |

### 5.3 Commands, files and records

| Item | Rule | Example |
|---|---|---|
| CLI commands | One lower-case word | `tavola check` |
| CLI flags | `--kebab-case` | `--build-sea` |
| Environment variables | `TAVOLA_UPPER_SNAKE` | `TAVOLA_BIN` |
| `mise` tasks | `area:name`: the area, then the action or the output. Or `area` alone. | `factory:check`, `factory:metrics`, `calm:validate` |
| Folders | `kebab-case` | `review-runner` |
| Docs | `kebab-case.md`. Only `README`, `AGENTS`, `STANDARD`, `REVIEW-STANDARD` and `SKILL` use capitals. | `delivery-roadmap.md` |
| Feature folders | `features/NNN-kebab-name/` | `features/004-core-parse/` |
| Branches | `type/kebab-topic`, or the name that the agent platform sets | `fix/fence-repair` |
| Commits | [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): summary`. The scope is a CALM node, `factory`, `review`, `features` (a change to feature folders only) or a docs topic file. The summary is in the imperative and in lower case. | `fix(factory): …` |
| Commit types | `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`, `revert` | |
| Scenario tests | The name starts with the scenario token ([factory §5](README.md#5-proof-by-tests)) | `001/S-004 …` |
| Other tests | The unit, then the behaviour, as a sentence | `parseDocument rejects a BOM` |
| Record ids | The families of [glossary §4](../glossary.md#4-id-families). Never reuse or renumber an id. | `ENG-30`, `SL-50` |

## 6. Names in the factory flow

Names are a design choice. The factory makes the choice before the code exists, and a person sees it. A part that names a slice starts when that slice merges.

| Step | What happens to names |
|---|---|
| Plan | `plan.md` has a Names table: each new public name, its glossary term and the current names that the author searched. From SL-50, `/speckit-analyze` checks each row against the glossary. |
| Red tests | Scenario tests prove what a user sees, and do not import code names. The plan's Names table holds the public names, and the review checks the code against it. |
| Code | Before a new export, the implementer searches for the term. From SL-50, `mise run factory:names TERM` does the search. It lists each symbol that uses the term, so the implementer reuses a name and does not copy it. |
| Exemplar | One short module in each language follows every rule of this file. For TypeScript, it is [`tools/factory/src/risk.ts`](../../tools/factory/src/risk.ts), from SL-51. SL-14 and SL-15 add the Go and Python exemplars. The agent briefs point to them. |
| Review | The `review-docs` agent asks three questions. Does each new name use a glossary term? Does each verb match §3? Does a name repeat a named concept? Each finding names the replacement. |
| Audit | From factory phase 3, the monthly docs audit lists code words with no glossary row, and glossary terms with no use in code ([factory §11](README.md#11-audits-and-release-checks)). |

## 7. Checks

Each rule that a script can check has a CI check, as [guardrails §1](guardrails.md#1-where-guardrails-sit) requires. A ratchet compares the count of faults with `main`, so old faults do not block new work. Slices SL-50 and SL-51 of the [delivery roadmap](../architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01) build the checks and clear the old faults.

| Rule | Check | Status |
|---|---|---|
| TypeScript file case | oxlint `unicorn/filename-case`, `kebabCase` | Active |
| Short and generic names (§4) | oxlint `id-length` and `id-denylist`. Both are off for `tools/factory` until SL-51. There, `factory:names` checks the generic names of §4, and one-letter names stay unchecked. | Active |
| TypeScript case rules and the verb lexicon (§3, §5.1) | `mise run factory:names`, with `oxc-parser` (U37). Oxlint has no case rule for each kind of name. | Active |
| Lexicon (§2, §4) | `factory:names` splits each identifier into words. A word fails if it is on the [synonym list](../glossary.md#31-synonyms-not-used-in-code) or is a generic name of §4. It also fails if it is a short form, such as `cfg` or `msg`, that glossary §5 does not list. No new dependency (U32). | Active |
| Folders, docs and other files (§5.3) | `factory:names` with a glob table in `tools/factory/factory.config.json` (U30) | Active |
| Format keys (§5.2) | `factory:names` reads each schema in `docs/spec/schemas/` and `schemas/` | Active |
| Commit messages (§5.3) | `factory:names --commits` in `ci-ok`. Review checks that a `features` commit changes only feature folders. | Active |
| Go names | golangci-lint `revive` `var-naming`, with the initialisms of [glossary §5](../glossary.md#5-abbreviations-and-units), and staticcheck `ST1003` | Planned: SL-14 |
| Python names | ruff `N` rules (pep8-naming) | Planned: SL-15 |
| Fast stop | A `PostToolUse` hook runs `factory:names` on the edited file only | Active |
| Meaning of a name | `review-docs` (§6) | Active |

## 8. Decisions

| Id | Title |
|---|---|
| [ENG-30](../architecture/decision-register.md#09-engineering-platform-eng) | Name rules and lexicon checks |
| [U27](../architecture/decision-register.md#owner-decisions-u) | Kebab-case format keys |
| [U28](../architecture/decision-register.md#owner-decisions-u) | Document is the code word for a Tavola file |
| [U29](../architecture/decision-register.md#owner-decisions-u) | Verbs split by result |
| [U30](../architecture/decision-register.md#owner-decisions-u) | Path names checked by a project script |
| [U32](../architecture/decision-register.md#owner-decisions-u) | Word check in the factory script |
| [U33](../architecture/decision-register.md#owner-decisions-u) | Synonym table in the glossary |
| [U35](../architecture/decision-register.md#owner-decisions-u) | Commit scope for feature folders |
| [U37](../architecture/decision-register.md#owner-decisions-u) | Parser for the TypeScript name check |
| [C71](../architecture/conflict-log.md) | Format keys in kebab-case |

## 9. Read next

- [Glossary](../glossary.md#3-words-with-one-meaning): the lexicon, and the words with one meaning.
- [Guardrails](guardrails.md#3-guardrail-matrix): where the name checks sit among the other guardrails.
- [Delivery roadmap](../architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01): SL-50 and SL-51 build the checks.
