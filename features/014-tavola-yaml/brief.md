# Brief: Tavola YAML

> **Summary**
> - **What:** `@tavola/core` has no [Tavola YAML](../../docs/glossary.md#21-format-and-packaging) parser, so no slice can read front matter fields or mapping bodies.
> - **Who:** the session that builds SL-10 on this parser, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,300 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml), [format §5](../../docs/architecture/format.md#5-tavola-yaml).

## 1. Problem

Front matter, mapping bodies and payload headers all use Tavola YAML. No code reads it yet. ENG-02 rules out a YAML library in the core, so the parser is in-house. SL-10 needs it to fill the front matter `fields` and the block bodies.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-54 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): six scenarios. The CALM `core` node adds ENG-02 to its decisions. The plan records owner decision U51. |
| Appetite | 1,300 changed lines, tests included. The scanner and the block parser take about half. |
| Risk class | high: `packages/core/src/` |

The slice has these parts:

- **Parser.** `parseTavolaYaml(text, options)` in `packages/core/src/yaml/` returns a YAML node tree, the YAML comments and diagnostics. It reads block and flow collections, the five scalar styles and comments. Each scalar keeps its style and its source text, so a schema can type it later.
- **Rules and limits.** Each feature outside the subset gives `syntax.yaml-feature`. The YAML depth limit and node limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits) give `limit.exceeded`. A text whose first non-space character is `{` is read as one JSON object, under the same limits.
- **Proof.** Six layer 3 scenarios, one for each rule group of grammar §8. A dev-only differential test compares the values with `yaml` 2.9.1, the F3 reference in pins.

Each span and each diagnostic location adds the YAML text start that the caller passes in the option `start` ([U51](../../docs/architecture/decision-register.md#owner-decisions-u)).

Shared paths: `packages/core/src/index.ts`, `package.json`, the lockfile, `calm/tavola.arch.json` and `tools/factory/test/scenarios/`.

## 3. Non-goals

- No schema step. The parser does not type values by schema, and it does not give `syntax.yaml-implicit-type`. It keeps the data that the validator needs for that warning.
- No `safety.long-comment` and no `schema.body-parse` for a root that is not a mapping. SL-10 and the validator own those checks.
- No wiring into front matter or block bodies. SL-10 does that.
- No writer. The block style of W12 and W21 belongs to SL-12.
- No fuzz target F3. SL-18 adds it.
- O36 changes only the hazard table of the validator warning. Plain dates stay strings here in every case, so O36 does not affect this slice.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| YAML 1.2 has many edge cases in indentation, block scalars and plain multi-line scalars | Wrong values that SL-10 builds on | The differential test against `yaml` on each hand-made input |
| A crafted input makes the parser slow or deep | A denial of service in the viewer | The node count and depth limits stop the parse early. Iteration, not recursion, past the depth limit. |
| `packages/core/package.json` and the lockfile clash with SL-09 | A merge conflict | SL-09 owns the runtime dependencies. This slice adds two dev dependencies to `@tavola/core`: `yaml` and `@tavola/schemas`, for its types. The second to merge resolves. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36). |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 27 December 2026. Next: `/speckit-specify`.
