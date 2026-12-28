# Plan: layout block rules

> **Summary**
> - **What:** one new pass in `@tavola/core` sets the status of each layout container and the title of each alert. `kpi` joins the rich block catalogue with a new schema.
> - **Who:** the implementer of SL-62, and the reviewer of this plan.
> - **Decision:** the tree gains two optional fields and no node type. The spec file `docs/spec/layout-blocks.md` is the one home of the layout block rules.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

SL-55 already parses every `:::` container, and SL-10 every rich block. A new pass, `buildLayoutBlocks`, runs after `buildRichBlocks` and `buildHeadingIds` in `parse.ts`, so footnotes in a title keep their GitHub numbers. It walks the tree once with an explicit stack, as the rich block pass does. In Tavola mode it sets `status` on each `grid`, `details` and `toc` container. In both modes it moves an alert's bold first line into `title`. `kpi` gets a JSON Schema, so the SL-10 schema check sets its status with no new code path.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: parse calls buildRichBlocks, then the new buildLayoutBlocks pass. buildRichBlocks checks kpi bodies against the new kpi schema from schemas. The cases in the new spec file test both passes.
  P["core parse.ts"] --> R["blocks/build-rich-blocks.ts"]
  P --> L["blocks/build-layout-blocks.ts (new)"]
  R --> S["schemas: kpi.schema.json (new)"]
  C["docs/spec/layout-blocks.md cases"] --> P
```

| Item | Value |
|---|---|
| CALM change | None. The pass stays inside `@tavola/core`, which already uses `@tavola/schemas`. |
| Decision records | U74 records the five forms that the project lead chose. O57 stays unused unless the spec step finds an open question. |
| Impact | `packages/core/src/` and `docs/spec/`: risk high, Audit charter |

**Doc homes.** `docs/spec/layout-blocks.md` holds the syntax, tree, fallback, requirement rows and cases of all six blocks. Each other file gets a short change and a link:

| File | Change |
|---|---|
| `docs/architecture/format.md` | §9 names the three layout containers and links the new file. §2 names the titled callout. W20 changes, and also puts a callout title alone on the alert's second line. |
| `docs/spec/tree-types.md` | `Container.status` and `Alert.title` |
| `docs/spec/schemas/kpi.schema.json` | New, with examples in `schemas/examples/kpi/` |
| `docs/spec/rules.md` | Two `syntax` rows for SL-27: a layout block that breaks its rules, and a stray `:::card` |
| `docs/architecture/security.md` | §8 gains a paragraph on closed `details` sections and the notice rule of FR-010 |
| `docs/architecture/views-and-deck.md` | §5 says how each layout block forms slide cells, and how the `grid` block differs from the `grid` layout |
| `docs/architecture/pins.md` | §10 gains the card and tile limits; other rows lose words, because pins is at its 5,500 word budget |
| `docs/glossary.md` | The layout block row links the new spec file. The glossary is at its 6,600 word budget. |
| Records | U74 in the decision register; the components §1 list of built-in names gains `kpi`; size log row; roadmap SL-62 Done |

If a budget cannot absorb its change, the project lead gets a card on raising it.

## 3. Test strategy

The cases are `example` fences beside each `R-LAY` row, so the SL-66 `spec:extract` task writes them to `conformance/cases/lay/`. That tool comes with PR 45, and the card headings need the heading ids of PR 43. So the red step starts after both merge.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-006 | 3 | `tools/factory/test/scenarios/layout-blocks.test.ts`, which runs the `lay-grid`, `lay-details`, `lay-toc`, `lay-kpi`, `lay-alert` and `lay-mode` cases |
| S-007 | 3 | the same file: it generates each limit file and times `parse` against the 2 s budget, with a linear growth check at two sizes |

Unit tests in `packages/core/test/unit/build-layout-blocks.test.ts` cover the attribute checks and the card count. The mutation run of SL-57 covers the new pass.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `Container.status` | S-001 to S-003, S-006 | Leave checks to the viewer: SL-63, SL-33 and the agent view would each repeat them |
| `Alert.title` | S-005 | Leave the bold line in the paragraph: each view would then find and hide it in its own way |
| `kpi.schema.json` | S-004 | Hand-written checks: the SL-10 schema path already gives status and typing |

No new dependency or option. `skipPrefix` is exported inside `@tavola/core`.

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `Container.status`, `Alert.title` | status, title | `RichBlock.status`; `title` of rich blocks |
| `buildLayoutBlocks` (internal) | layout block | `buildRichBlocks`, `buildRichBlock` |
| `kpi` tile keys `label`, `value`, `change`, `tone` | KPI | `chart` keys `title`, `description` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No card node and no layout model: views read cards from the children by FR-003. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The pass reuses the tree, the container attributes and the schema check. |
| Appetite: forecast of code and config | About 260 of 300 forecast; 166 built. The alert title sits in the same pass. Tests 205 and test data 758 before review; the cases are shorter than forecast. |
| Regular expressions | Pass. The pass compares attribute values as strings. No pattern repeats a group (FR-012). |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
