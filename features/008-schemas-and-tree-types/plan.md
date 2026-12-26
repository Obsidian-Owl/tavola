# Plan: schemas and tree types

> **Summary**
> - **What:** add `@tavola/schemas`, a build step that makes its validators and types from `docs/spec/`, and the examples in `schemas/examples/`.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** the `types` task runs a build script before `tsc -b`. It writes ajv standalone code, bundled by esbuild, and the types, to a folder that Git ignores (U44).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

The script `packages/schemas/scripts/build-schemas.ts` reads `docs/spec/`. It writes four TypeScript files to `packages/schemas/src/generated/`, and Git ignores the folder.

| File | Source | How |
|---|---|---|
| `checks.ts` | Each schema of `docs/spec/schemas/` | ajv 2020 in strict mode adds all seven schemas. Each check stops at its first failing keyword. Its standalone code goes through esbuild, which inlines the two ajv runtime helpers. A `// @ts-nocheck` line and one typed export wrap the bundle. |
| `schema-names.ts` | The schema file names | The `SchemaName` union and the `CompiledCheck` type |
| `tree.ts` | The `ts` block of [tree types §2](../../docs/spec/tree-types.md#2-types) | The block, with `export` before each `interface` |
| `diagnostic.ts` | `diagnostic.schema.json` | json-schema-to-typescript, with the name `Diagnostic` |

The `run` line of `mise run types` runs the build script before `tsc -b`, so `tsc -b` always finds the generated files. `knip` depends on `types` for the same reason. Two hand-written files hold the package API: `src/find-schema-mismatches.ts` and `src/index.ts`. The examples sit in `schemas/examples/<schema>/`. A valid example is a JSON value. An invalid example is an object with `keyword` and `instance`.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The types task reads the schemas and the tree types in docs/spec and writes the generated sources. tsc builds them with the hand-written check into the dist folder of the schema package. The layer 3 tests check the examples, the built package and the types.
  S["docs/spec/schemas/*.schema.json"] --> B["types task: build script"]
  T["docs/spec/tree-types.md"] --> B
  B --> G["src/generated/: checks, types"]
  G --> C["tsc -b: packages/schemas/dist"]
  F["src/find-schema-mismatches.ts"] --> C
  E["schemas/examples/"] --> L["Layer 3 tests"]
  C --> L
```

| Item | Value |
|---|---|
| CALM change | The `schemas` node now says that the build reads `docs/spec/`, and that it holds the tree and diagnostic types. The `core-uses-schemas` link adds the types. No new node or link. |
| Decision records | [U44](../../docs/architecture/decision-register.md#owner-decisions-u): the examples in `schemas/examples/` and the types made at build. ENG-02 chose precompiled ajv. U38 allows layer 3 tests on the real repository. U40 allows the setup commit. |
| Impact | `calm/tavola.arch.json`, implementation §2, engineering §2, root `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json`, `mise.toml`, `knip.json`, `biome.json`, `.oxlintrc.json`, `.gitignore`, `packages/schemas/`, `schemas/examples/`, `tools/factory/test/scenarios/`, the pins §6 ajv row and a pins §7.1 row, the glossary rows Schema and Schema mismatch and the U-range row, U44, the SL-03 roadmap row |

esbuild has an install script. `allowBuilds` in `pnpm-workspace.yaml` denies it, because esbuild finds its binary in its platform package. Each new package is a development dependency, so the admission rules of [engineering §4](../../docs/architecture/engineering.md#4-dependencies) for runtime dependencies do not apply.

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/schemas-build.test.ts`: builds, then checks each example in a child Node process through `@tavola/schemas` |
| S-002 | 3 | The same file: reads the manifest, checks by package name, then copies `dist/` to a temporary folder and checks there. Outside the workspace, any import of another module fails. |
| S-003 | 3 | The same file: compares `tree.ts` with the spec block, and asks Git if it ignores it. It writes each node of the §3 example as a constant of its interface, and the diagnostic example as a `Diagnostic`. `tsc --strict` must pass, and a wrong severity must fail. |

Each test deletes `dist/` and `src/generated/`, then runs the `run` line of `types`. `factory:test` waits for `types` and `knip`, and runs one test file at a time.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Package `@tavola/schemas` | S-002 | None: the slice outcome names it |
| ajv 8.20.0, development dependency | S-001 | None: ENG-02 and pins §6 name it |
| esbuild 0.28.2, development dependency | S-002 | Copy the two ajv helpers by hand: a second home of ajv code |
| json-schema-to-typescript 16.0.0, development dependency | S-003 | Write `Diagnostic` by hand: a second home of the diagnostic fields. U44 chose generation. |
| Build script in the `types` run line | S-001, S-003 | A `prebuild` script: `mise` is the one home of tasks (engineering §3). A separate task: a second home of the command. |
| `packages/schemas/scripts/tsconfig.json` | S-002 | Script in the package project: it needs Node types, which the source must not load |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `@tavola/schemas` | Schema (new row) | The `schemas` CALM node, and its folder `packages/schemas/` |
| `findSchemaMismatches` | Schema mismatch (new row) | `validate*` returns `Diagnostic[]` (names §3), and a mismatch is not a diagnostic yet. `find*` returns a list that can be empty. `check*` is for `tools/factory` only. |
| `SchemaMismatch`, its fields `keyword` and `pointer`, `SchemaName` | Schema mismatch, schema | `RuleId` and `Severity` in no code yet; asset `status: "mismatch"` in tree types |
| `Diagnostic` | Diagnostic | The term of the glossary and of `diagnostic.md` |
| `Root`, `Heading`, `RichBlock` and the other tree types | Tavola tree | The names of tree types §2 |
| `build-schemas.ts`, `schemas-build.test.ts` | schema, build | `core-build.test.ts` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One function, its two types, and the tree and diagnostic types. No browser build, no npm publication. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. ajv, esbuild and json-schema-to-typescript run through their own APIs, in one script. |
| Appetite: estimate of changed lines | About 720 of 450, a warning (U36). The review fixes of rounds 1 and 2 added about 130. The layer 3 test is about 300 lines, because S-003 builds a TypeScript source from the example tree. The simplest cut considered: S-003 with the diagnostic example only. It would leave the tree types unproven, so the plan keeps it. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
