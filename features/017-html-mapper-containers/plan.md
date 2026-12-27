# Plan: HTML mapper and reserved containers

> **Summary**
> - **What:** add a micromark document construct for reserved containers, a `container` node in the builder, and a mapper pass for raw HTML and comments.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** containers are a document construct, like block quotes, with a nesting cap. The mapper is one pass over the built tree. No new dependency (U54).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

Each part is one file in `packages/core/src/parse/`, or a change to an SL-09 file.

| Part | File | What it does |
|---|---|---|
| Fence line | `parse-container-fence.ts` | Parses one fence line with the regular expressions of [grammar §6](../../docs/spec/tavola-grammar.md#6-reserved-containers). It gives the colon count, `name`, `label`, `id` and `attributes`, or `undefined` (FR-008, FR-010). |
| Construct | `container-construct.ts` | A micromark `document` construct on `:`. It opens on a line that the fence parser accepts. Its continuation closes the container on a `container-close` line with enough colons (FR-009). |
| Tree | `build-tree.ts` | Opens a `container` node with the fence fields, and closes it. `tavolaContainer` joins the block levels of the nesting fallback (FR-011). |
| Mapper | `build-mapped-html.ts` | One pass over the body tree after the alert pass. It maps `break`, the three pairs and `comment` nodes (FR-002 to FR-007). |
| Pass call | `parse.ts` | Calls the mapper on the body children. |

**Construct.** A document construct, like a block quote, feeds every line to one flow tokenizer. A flow construct would parse each nesting level again, which cost 1.2 s for 800 nested containers in a spike ([research §1](research.md#1-decisions)). The construct counts its open containers in a per-parse map. Past 33 open, an opener line stays text inside the 33rd container, and the nesting fallback turns the 33rd into source text (FR-011).

**Continuation.** A line that does not start with a space or `:` continues at once. Else a sticky regular expression on the body text checks for `container-close` before any micromark attempt. A match sets `_closeFlow`, so micromark closes the flow and the deeper containers first. The next line then ends the container.

**Mapper.** The pass walks each parent once. In a phrasing parent, a stack pairs the tags of FR-003 to FR-005, so each child moves at most once. A flow parent maps only comments. Positions come from the tag nodes, so the byte map does not change (FR-012).

**Shared file.** SL-10 adds its own pass to `parse.ts`. Whoever merges second resolves the two calls. A rich block inside a container is a child of the `container` node, so SL-10 walks container children too.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: Parse in the core package calls micromark with the GFM extensions and the new container construct. The builder folds the events into the tree, then the alert pass and the new mapper pass run. The Node adapter runs the new cases.
  A["tools/conformance: Node adapter"] --> P["@tavola/core parse"]
  P --> M["micromark + GFM + container construct"]
  M --> B["builder: container node"]
  B --> L["alert pass"]
  L --> H["mapper: break, pairs, comments"]
  C["conformance/cases/syn/"] --> A
```

| Item | Value |
|---|---|
| CALM change | None. The `core` node keeps its links and controls. The construct uses only micromark's own API. |
| Decision records | U54: the in-house construct, the nesting cap, the comment value without its delimiters, and the interim heading id comment |
| Impact | `packages/core/src/parse/`, `packages/core/test/unit/`, `conformance/cases/syn/`, `tools/factory/test/scenarios/`, U54 and the U-range rows, O46 in the open items, a note in tree types §2, the SL-55 roadmap row, the size log |

## 3. Test strategy

Each case is a JSON file in `conformance/cases/syn/`, with `classes: ["parser"]` and a subset tree match.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/html-mapper.test.ts`: runs the `syn-html-break-*` cases through the harness |
| S-002 | 3 | The same file: the `syn-html-pair-*` cases |
| S-003 | 3 | The same file: the `syn-html-unpaired-*` cases, which hold each tag and each text run in order |
| S-004 | 3 | The same file: the `syn-html-comment-*` and `syn-html-raw-*` cases |
| S-005 | 3 | `tools/factory/test/scenarios/containers.test.ts`: the `syn-container-*` cases |
| S-006 | 3 | The same file: the `syn-container-edge-*` cases |
| S-007 | 3 | The same file: builds six hostile bodies, up to the body byte limit, and times `parse` against a control body of plain lines |

`parser-cases.ts` repeats the case runner of `core-parse.test.ts`. That file is a scenario test of 013, and the scenario guard lets it change only with a change to the 013 spec. So the copy stays until a 013 change can import the helper.

The SL-09 differential test leaves out each CommonMark example whose reference holds an `html` node that the mapper changes. That is five of the 652 examples. The cases of S-001 to S-004 prove those nodes. The red commit holds that change, because the guard allows a change to another slice's scenario test only there.

The unit tests in `packages/core/test/unit/` check the fence parser and the pair stack.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Container document construct | S-005, S-006, S-007 | A flow construct: each nesting level parses the content again ([research §1](research.md#1-decisions)) |
| Per-parse map of open containers | S-007 | No cap: 100,000 nested containers would check 100,000 continuations on each line |
| Sticky close check on the body text | S-007 | A micromark attempt on each line: 33 attempts a line for nested input |
| Mapper pass | S-001 to S-004 | Handlers in the builder: a pair needs its closing tag, which comes later |

## 5. Names

| New name | Glossary term | Existing names searched |
|---|---|---|
| `parseContainerFence` | Reserved container | `parse`, `parseTavolaYaml` |
| `buildReservedContainerSyntax` | Reserved container | `buildBody` |
| `buildMappedHtml` | Tavola tree | `buildBody`, `findAlerts` |

No public name changes. `parse` and `ParseResult` keep their shape.

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No option, no plugin point. Leaf and inline forms get no code. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The construct uses the micromark document API, as block quotes do. |
| Appetite: forecast of code and config | About 450 of 650. The forecast drops to 450 code, 400 tests, 1,000 test data and 560 review fixes: 2,410 in total. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
