# Spec: Mermaid subset fit

> **Summary**
> - **What:** a harness tests the Mermaid subset on public diagrams, compares dagre with ELK, and checks a prototype scene converter for loss and cost, also in a Worker.
> - **Who:** the renderer lead, who owns O17, and the project lead, who reviews this spec.
> - **Decision:** approve the sample, the three measures and the rules that turn them into the EXP-08 verdicts.

**Status:** draft. **Read next:** [brief](brief.md#1-problem), [EXP-08](../../docs/architecture/experiments.md#1-product-experiments), [Mermaid subset](../../docs/spec/mermaid-subset.md#1-accepted-constructs).

## 1. Journey

```mermaid
journey
  accTitle: Mermaid subset experiment
  accDescr: The session samples public diagrams and runs the harness on a CI runner. The renderer lead reads a verdict for each part, then closes O17.
  title Mermaid subset experiment
  section Measure
    Sample public diagrams: 3: Session
    Run the harness on a CI runner: 3: Session
    Read a verdict for each part: 4: Renderer lead
  section Decide
    Choose dagre or ELK: 4: Renderer lead
    Set the conversion cost limit: 4: Renderer lead
```

## 2. Scenarios

This slice is in the Experiment lane ([factory §2](../../docs/factory/README.md#2-lanes)). The report proves each scenario, so this spec stays draft.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The sample of FR-001 | The prototype subset check runs on each diagram | The report gives the share that passes by the reading of FR-003, the strict share, and the count of each reject reason, with a verdict against 70% | `report.md`: fit |
| S-002 | A test file with an `id` header on the harness branch | Headless Chromium opens the file on github.com | The report shows that GitHub draws the diagram with every node label | `report.md`: header |
| S-003 | The 50 grouped flowcharts of FR-005 | Mermaid lays out each one with dagre and with ELK | The report gives the defects of FR-006 for each layout, with a verdict by FR-007 | `report.md`: layout |
| S-004 | Each diagram of the sample that passes the subset check | The prototype converter turns its SVG into a scene | The report gives the count of nodes, edges and labels that the scene loses, with a verdict by FR-009 | `report.md`: loss |
| S-005 | The converter bundle and the timing diagrams of FR-011 | The harness measures its size and its time | The report gives the gzip size and the 95th percentile time, with a verdict against the O17 limit of FR-010 | `report.md`: cost |
| S-006 | The sample of FR-001 and the DOM shim of FR-014 | Mermaid and the converter run in a Worker | The report gives the share that draws, the loss of FR-009, the size and time of the shim, and a verdict by FR-016 | `report.md`: Worker |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The sample MUST hold 250 flowcharts and 250 sequence diagrams from public `.md` files that GitHub code search finds. It takes the first diagram of the type from each file, and one file from each repository. It drops copies and the `mermaid-js` organisation. A seeded shuffle picks the diagrams. |
| FR-002 | The harness MUST keep each source as its repository, path, commit and the SHA-256 of the diagram text. It MUST fetch the text from that commit. The branch holds no copy of the text. |
| FR-003 | A diagram passes when the prototype check finds no reject. The fit reading ignores an absent `id` header, `accTitle` and `accDescr`, because an author or `--fix` adds them. The strict reading counts them too. The limits of the `mermaid` block row of [pins §10](../../docs/architecture/pins.md#10-resource-limits) apply in both readings. |
| FR-004 | The denominator MUST hold only diagrams that Mermaid 12.4.1 draws with the [locked configuration](../../docs/spec/engine-config.md#11-configuration). The report counts the others apart. |
| FR-005 | The layout set MUST be the first 50 flowcharts with a `subgraph` that pass the fit reading. If fewer than 50 pass, the harness tops up with grouped flowcharts that pass after the `--fix` removal of `classDef`, `class`, `:::`, `style` and `linkStyle` lines. The report marks each one. |
| FR-006 | A defect MUST be one of: two edges that cross outside a node; an edge through a node that is not its end; an edge through a group that holds neither end. The harness counts them from the drawn SVG. |
| FR-007 | Dagre is not worse when its defect total on the 50 is at most 1.1 times the ELK total, rounded up. ELK uses `@mermaid-js/layout-elk` 1.0.2 with its default options. |
| FR-008 | The prototype converter MUST write a scene of the [scene types](../../docs/spec/scene-format.md#2-scene-types) from the SVG that Mermaid draws. Markers MUST become paths. The scene MUST pass the [scene check](../../docs/spec/scene-format.md#3-scene-check). |
| FR-009 | A scene keeps a node when it holds a shape with the bounding box of the SVG node, within 1 px. It keeps an edge when a path has the ends of the SVG edge, within 1 px. It keeps a label when a text has its words and position, within 1 px. The scene is lossless when it keeps all three, for each diagram. |
| FR-010 | The O17 limit MUST be: the converter adds at most 45 KiB gzip, so `diagram.js` stays within 300 KiB with dagre ([pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets)). Its 95th percentile time MUST be 300 ms or less in headless Chromium with a 4 times CPU throttle. |
| FR-011 | The time measure MUST run on each diagram of the layout set, and on two generated diagrams at the `mermaid` block limits: one flowchart and one sequence diagram. Each runs 5 warm-up rounds, then 30 samples. |
| FR-012 | The report MUST name the runner, the CPU, the versions of Mermaid, ELK and Chromium, the throttle and the commit of the harness. |
| FR-013 | The merged change MUST close O17 with the layout and the cost limit. If a verdict fails, owner decision U48 MUST record the result, such as ELK or PNG bytes for all diagrams ([C62](../../docs/architecture/conflict-log.md)). |
| FR-014 | The Worker part MUST run Mermaid in a dedicated Worker with no DOM. A DOM shim gives the tree (linkedom 0.18.15), the text widths (`OffscreenCanvas` `measureText`) and `getBBox` from attributes. |
| FR-015 | In the Worker, the converter MUST read styles from Mermaid's `<style>` element, and positions from attributes and the shim. The loss check of FR-009 MUST compare its scene with the Worker's SVG, drawn in the page. |
| FR-016 | The Worker path passes when each diagram that draws in the page also draws in the Worker, and its scene is lossless. Its cost uses the O17 limit of FR-010, with the shim counted apart. The CDP throttle does not slow a Worker, so the report scales Worker time by the throttle ratio measured on the page. |

## 4. Non-goals

- Do not build the subset parser of `@tavola/core`, the Diagram frame or the PNG path. SL-09 and SL-24 build them.
- Do not change the subset grammar. The report lists each common reject, and SL-08 decides.
- Do not test Mermaid 13. A new major needs a Tavola minor ([pins §5](../../docs/architecture/pins.md#5-drawing-engines)).
- Do not test charts (CMP E4) or the safety of the Diagram frame (EXP-03).
- Do not build a small DOM shim of our own. The Worker part measures linkedom, and the report names what a smaller shim would need.

## 5. Edge cases

- A file holds no diagram of the type that its search found, such as a `graph` word in prose: the harness drops it and takes the next.
- A diagram has a `---` front matter with a key other than `id`: it fails both readings, because the subset rejects it.
- Fewer than 50 grouped flowcharts pass even after the top-up: the report says so, and the verdict uses the ones that remain.
- The ELK total is 0: dagre is not worse only if its total is also 0.
- The loss check fails on a sequence diagram but not on a flowchart: C62 still applies, because the loss rule uses the whole test set.
- A CI time is within 20% of the 300 ms limit: the job runs again on another day, and the report uses the slower run.

## 6. Open questions

None. The project lead answered four questions on 26 December 2026.

| Question | Answer |
|---|---|
| Q1. Which reading of "pass unchanged" does the 70% verdict use? | Constructs only, as FR-003 gives. The report also gives the strict share. |
| Q2. How does the experiment decide that dagre is "not worse" than ELK? | The defect count of FR-006, with the 10% margin of FR-007 |
| Q3. What cost limit does O17 propose? | The chunk budget and the time limit of FR-010 |
| Q4. Does SL-07 test Mermaid in a Worker, after the SL-16 choice? | Yes. Part 6 adds S-006 and FR-014 to FR-016, and 1.5 days of effort. |

## 7. Read next

- The plan, `plan.md`, comes next: the design and the test strategy.
