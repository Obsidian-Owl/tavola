# Brief: schemas and tree types

> **Summary**
> - **What:** no package checks a value against the Tavola JSON Schemas, and no code holds the types of the Tavola tree or of a diagnostic.
> - **Who:** each session that builds SL-09 or a later slice on the tree, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 450 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools), [tree types](../../docs/spec/tree-types.md).

## 1. Problem

The seven schemas in `docs/spec/schemas/` are text that no code has run. No test shows that they compile or that they accept their own examples. Only the theme schema holds an example. The [tree types](../../docs/spec/tree-types.md) are a code block that no compiler has read. SL-09 needs both to parse a file, so SL-03 is on the [critical path](../../docs/architecture/delivery-roadmap.md#3-critical-path). SL-03 is a contract slice: its types and validators are a seam that later slices build on.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-03 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. The CALM model already has the `schemas` node and the `core-uses-schemas` link. The slice updates their descriptions and adds no node or link. |
| Appetite | 450 changed lines, tests included. The example files for seven schemas take about a third. This is above the usual Small target of 300. |
| Risk class | high: `schemas/`, `pnpm-workspace.yaml` and the lint settings. The slice is a contract, so a person approves it. |

The slice has three parts, one for each scenario:

- **Schemas validate their examples.** Each schema accepts each of its valid examples. It rejects each invalid example at the stated keyword.
- **Standalone validators.** A build step in `packages/schemas/` compiles each schema with ajv to standalone code ([ENG-02](../../docs/architecture/decision-register.md#09-engineering-platform-eng)). The built `@tavola/schemas` has zero runtime dependencies and imports in Node.
- **Tree and diagnostic types.** `@tavola/schemas` exports the [tree types](../../docs/spec/tree-types.md) and a `Diagnostic` type. They compile under `strict` and `isolatedDeclarations`. The JSON examples of [tree types §3](../../docs/spec/tree-types.md#3-json-example) and the [diagnostic example](../../docs/spec/diagnostic.md#example) type-check against them.

The project lead chose two answers on 26 December 2026. The examples live in `schemas/examples/`, with one folder for each schema. A build step makes the types from the spec: the code block of the tree types and the diagnostic schema. The plan records both as owner decision U44.

Shared and unowned paths: `package.json`, the lockfile and `pnpm-workspace.yaml` get the new package and the ajv pin of [pins §6](../../docs/architecture/pins.md#6-libraries). The slice also adds layer 3 tests in `tools/factory/test/scenarios/` and `packages/schemas` entries to `knip.json` and `tsconfig.json`. None of these is in the Owns cell.

Overlap: SL-02 runs in parallel and edits the same shared files. The second to merge merges `main` and keeps both changes. The SL-02 harness MAY import the `Diagnostic` type after SL-03 merges. SL-09 needs SL-03.

## 3. Non-goals

- No change to the content of a schema in `docs/spec/schemas/`. A schema that fails its examples goes back to the specification editor as a finding.
- No move of the schemas from `docs/spec/schemas/` to `schemas/`. The GitHub Pages publication of the schemas is a later slice.
- No parse code and no runtime dependency in `@tavola/core`. SL-09 adds them and imports the types from `@tavola/schemas`.
- No validator diagnostics: no rule ids, messages or locations from a schema error. The validator slices add them.
- No browser test, bundle, size budget, Stryker run or npm publication of `@tavola/schemas`.
- No types for the other spec files, such as the deck model or the renderer API.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A schema has a mistake that its examples show | A scenario fails on the docs, not the code | Report it to the project lead. Fix it in its own change, with the owner of the topic file. |
| ajv standalone output breaks on a 2020-12 keyword or a cross-schema `$ref` | A validator does not build | The chart schema refers to the dataset schema. The build adds both schemas to one ajv instance before it writes code. |
| The types in the package drift from the spec file | Two homes of one fact | The build makes the types from the spec file, so the package holds no copy. |
| The diff exceeds the appetite | The review takes too long | Keep one valid and one invalid example for each schema. Over twice the appetite, go back to the project lead (U36). |

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
