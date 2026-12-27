# Research: Tavola YAML

> **Summary**
> - **What:** the design choices of the SL-54 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** recursive descent, one error stops the parse, and a differential test against `yaml` with its failsafe schema.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Value model | Each scalar keeps its style, its source text and its value without a schema | The project lead approved it in the brief on 27 December 2026 (U51). A schema types `tavola: 1.10` from the source text, and the validator reads the style for `syntax.yaml-implicit-type`. | Plain values only: `1.10` would lose its final zero |
| Parse method | Recursive descent, with a depth check before each collection | The YAML depth limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits) bounds the recursion, so no stack overflow is possible. The code follows the YAML productions. | An explicit stack machine: more code for the same bound |
| Errors | The first error stops the parse and leaves no root | Tree types §2 leaves `fields` absent on error. Error recovery in YAML guesses, and a guess is a value that the author did not write. | Recovery with many diagnostics: more code and wrong values |
| Key string | The source text of a plain key, or the value of a quoted key | Keys of a Tavola schema are strings. `1.10:` stays `"1.10"`. The failsafe schema of `yaml` gives the same key. | The typed value as a string: `"1.1"` |
| Duplicate keys | Compared by key string, so `a` and `"a"` clash | Both give the same key of the JSON value | Compare source text: two keys could give one JSON key |
| JSON mode | The flow parser with strict flags | YAML 1.2 is a superset of JSON. The strict flags reject each YAML form that JSON lacks. One node model serves both. | `JSON.parse`: no positions, no duplicate check and no limit before it allocates |
| Duplicate JSON names | `syntax.yaml-feature` | The rule registry gives that rule for a duplicate key in a body. RFC 8259 leaves duplicates undefined. | Last name wins, as `JSON.parse` does: a hidden value |
| Node count | Each mapping, sequence and scalar, keys included | It is the node model of YAML, so the count matches what an author sees | Values only: a mapping of 9,000 keys would count less than its parse cost |
| Byte offsets | One `Uint32Array` from UTF-16 index to UTF-8 offset, made once | Linear time, and one place for the conversion | A count at each diagnostic: quadratic for many spans |
| Differential reference | `yaml` 2.9.1 with `schema: "failsafe"` | [Pins §7](../../docs/architecture/pins.md#7-tools) holds it as the F3 reference. The failsafe schema gives strings only, so it checks structure and scalar text, not the typing row. S-001 proves the typing. | The `core` schema: it reads `~`, `0x1F` and `.inf` by YAML 1.2 core rules, not by grammar §8 |
| Diagnostic type | Import `Diagnostic` from `@tavola/schemas` | The `core-uses-schemas` link already exists. The schema package makes the type from the spec. | A copy of the type in core |
| Scenario test load | Build core with `tsc -b`, then import `dist/index.js` | `tools/factory` has `rootDir: "."`, so it cannot import core sources. CI runs `factory:test` with no build before it. | A workspace dependency on core: the test would need a build anyway |
| Single-pair mappings | `[a: 1]` gives `[{ "a": "1" }]` | It is valid YAML 1.2, and `yaml` reads it the same way | Reject it: valid YAML with no rule id |
