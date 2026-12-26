# Research: schemas and tree types

> **Summary**
> - **What:** the design choices of the SL-03 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** one build script, ajv standalone code bundled by esbuild, generated types, and examples as JSON files.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Home of the examples | `schemas/examples/<schema>/`, plus the `examples` keyword of a schema | The project lead chose it on 26 December 2026 (U44). The theme schema already holds an example, so the test reads it and adds no copy. | The `examples` keyword in each schema: it edits the spec. Examples from the topic files: they are YAML, and no YAML parser exists before SL-09. |
| How the types are made | At build, from the spec | The project lead chose it on 26 December 2026 (U44). The spec stays the one home of each type. | Hand-written types with a drift test: two homes of one fact |
| Form of an invalid example | `{ "keyword", "instance" }` | The file states the keyword that it breaks (FR-006). The instance stays a plain JSON value. | A keyword in the file name: names use kebab-case, and JSON Schema keywords use camelCase |
| ajv runtime helpers | esbuild inlines `ucs2length` and `equal` | ajv standalone code calls `require` for them. A text limit counts code points only through `ucs2length`. | `unicode: false`: limits would count UTF-16 code units, against JSON Schema |
| Type of the bundle | A TypeScript file with `// @ts-nocheck` and one typed export | `tsc -b` emits it with the rest of `dist/`, and `isolatedDeclarations` holds for the export | A `.js` file beside a `.d.ts` file: `tsc` does not copy it to `dist/` |
| ajv options | `Ajv2020`, `strict: true`, `allErrors: false` | All seven schemas use draft 2020-12 and compile in strict mode. ajv advises against `allErrors` on hostile input, and each file is hostile (SEC-01). Each invalid example breaks its keyword first. | `allErrors: true`: one mismatch object for each fault of a hostile value (review R1-SEC-02) |
| Pins | ajv 8.20.0, esbuild 0.28.2, json-schema-to-typescript 16.0.0 | ajv and esbuild are in pins. ajv 8.21.0 and json-schema-to-typescript 17.0.0 came out in the last 7 days, so the release age rule refuses them. | The newest releases: `pnpm install` refuses them |
| esbuild install script | Denied in `allowBuilds` | `strictDepBuilds` fails the install on an unknown script. esbuild finds its binary in the platform package, with no script. | Allow the script: it runs code at install for no gain |
| Tree types in which package | `@tavola/schemas` | The Owns cell of SL-03 is `packages/schemas/`. `@tavola/core` imports them in SL-09 through the `core-uses-schemas` link. | `@tavola/core`: SL-09 owns it |
| Proof of the tree types | Each node of the §3 example becomes a constant of its interface | Nested literals of `Node[]` fail the excess property check of TypeScript for every Tavola field. | One literal for the whole tree: it fails for that reason, not for a wrong type |
| Coverage of child processes | `factory:test` excludes `../../packages/**` from its coverage gates | Node passes `NODE_V8_COVERAGE` to each child process, even when the test deletes it. The generated checks then count against the factory gates. | Set the variable to an empty string in the test: the red commit froze the test |
| Order of the build | The `run` line of `types` runs the build script, then `tsc -b`. `factory:test` runs one test file at a time. | The 004 scenario test runs only that line, so a `depends` entry never runs in it. Two test files that delete and rebuild `dist/` at once race. | `depends = ["schemas:build"]`: CI failed 004/S-001 on a fresh checkout |
| Unknown schema name | `COMPILED_CHECKS` has a null prototype, and `findSchemaMismatches` throws a `RangeError` for a name that it does not own | A cast name such as `constructor` would else find an inherited function, and match every value (review R1-SEC-01). A wrong name is a bad argument, not a bad value. | Return an empty list: the value would match |
| Home of the build script | `packages/schemas/scripts/`, not `tools/` | The Owns cell of SL-03 is `packages/schemas/`, and the script serves only this package. A later slice can move it to `tools/` if a second package needs it. | `tools/schemas-gen/`: outside the Owns cell |
| Inlined ajv helpers | Part of the ajv pin, not a runtime dependency | They are ajv code at the pinned version, and the build copies them into `dist/`. The pins row of ajv says so. | A separate pin for `fast-deep-equal`: a second home of the ajv version |
