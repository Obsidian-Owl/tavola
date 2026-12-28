# Spec: schemas and tree types

> **Summary**
> - **What:** `@tavola/schemas` checks a value against each Tavola JSON Schema, and it exports the types of the Tavola tree and of a diagnostic.
> - **Who:** each session that builds SL-09 or a later slice on the tree, and the project lead, who reviews this spec.
> - **Decision:** the build makes the validators and the types from `docs/spec/`. Each schema proves itself on the examples in `schemas/examples/`.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [tree types](../../docs/spec/tree-types.md), [diagnostic object](../../docs/spec/diagnostic.md).

## 1. Journey

```mermaid
journey
  accTitle: A session uses the schema package
  accDescr: A session builds the workspace. The build makes the validators and the types from the spec files. The session checks a value against a schema and imports the tree types. The examples prove each schema on every pull request.
  title A session uses the schema package
  section Build
    Build the workspace: 5: Agent
    The build makes validators and types from docs/spec: 4: Agent
  section Use
    Check a value against a schema: 5: Agent
    Import the tree and diagnostic types: 5: Agent
  section Pull request
    The examples prove each schema: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each runs the real build on the real repository.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The eight schemas of `docs/spec/schemas/` (seven, then `kpi` by U74), their `examples` keywords, and the folders of `schemas/examples/` | A user builds the workspace and checks each example against its schema | Each schema has at least one valid and one invalid example. It accepts each valid example. It rejects each invalid example, and the mismatches name the keyword that the example states. | 3, from the plan |
| S-002 | A clean build of `@tavola/schemas` | Node imports the package by its name and checks one value | The import and the check succeed. A name that is not a schema, such as `constructor`, throws a `RangeError`. The built files import no other module, and the package declares no runtime dependency. | 3, from the plan |
| S-003 | A clean build of `@tavola/schemas` | `tsc` compiles the JSON examples of [tree types §3](../../docs/spec/tree-types.md#3-json-example) and of the [diagnostic object](../../docs/spec/diagnostic.md#example) against the exported types | Both compile under `strict`, and a wrong field fails. The built `tree.ts` holds the `ts` block of tree types §2, and Git ignores it, so the package holds no copy. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `packages/schemas/` MUST hold the package `@tavola/schemas`, in the pnpm workspace and in the `tsc -b` references. It MUST have no runtime dependency. |
| FR-002 | The build MUST compile each schema of `docs/spec/schemas/` with ajv in strict mode, as standalone code ([ENG-02](../../docs/architecture/decision-register.md#09-engineering-platform-eng)). A schema that fails to compile MUST fail the build. |
| FR-003 | The built validators MUST inline the ajv runtime helpers, so that they import no module. |
| FR-004 | The build MUST make the tree types from the `ts` code block of [tree types §2](../../docs/spec/tree-types.md#2-types), and the diagnostic type from `diagnostic.schema.json`. Git MUST ignore each made file. |
| FR-005 | A check MUST return the list of mismatches, each with its keyword and its JSON Pointer into the value. An empty list means the value matches. It MUST NOT throw for a bad value. It MUST throw for a name that is not a schema. |
| FR-006 | The folders of `schemas/examples/` MUST be the schema names. Each file MUST start with `valid-` or `invalid-`. A valid example MAY also sit in the `examples` keyword of its schema. An invalid example MUST state the keyword that it breaks. |
| FR-007 | ajv, esbuild and the type generator MUST be development dependencies, with the exact pins of [pins §6](../../docs/architecture/pins.md#6-libraries) and [pins §7](../../docs/architecture/pins.md#7-tools). |
| FR-008 | `@tavola/schemas` MUST export nothing that a scenario or SL-09 does not need. Knip MUST pass. |

## 4. Non-goals

- No change to the content of a schema in `docs/spec/schemas/`, and no move of the schemas to `schemas/`.
- No parse code and no runtime dependency in `@tavola/core`.
- No validator diagnostics: no rule ids, messages or locations from a mismatch.
- No browser test, bundle budget, Stryker run or npm publication.
- No types for the other spec files, such as the deck model or the renderer API.

## 5. Edge cases

- A schema refers to another schema: the chart schema uses parts of the dataset schema. The check of a chart resolves that reference with no network access.
- A schema in `docs/spec/schemas/` has no folder in `schemas/examples/`. S-001 fails and names the schema.
- A check stops at its first failing keyword. So each invalid example breaks the stated keyword first.
- A text limit counts Unicode code points, not UTF-16 code units. A valid example with characters outside the Basic Multilingual Plane proves this for one schema.
- The red commit has the manifest of `packages/schemas/` but no build script yet. Each red run MUST still name its scenario token, and fail because the build script does not exist.

## 6. Open questions

None. The brief settled the home of the examples and how the types are made (U44).

## 7. Read next

- [Plan](plan.md): the build steps, the exported names and the test strategy.
- [Engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools): the schema and library rules.
