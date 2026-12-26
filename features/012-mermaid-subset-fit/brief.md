# Brief: Mermaid subset fit

> **Summary**
> - **What:** no one has tested the Mermaid subset on real diagrams, or the scene converter on Mermaid's SVG. So dagre, the cost limit and the PNG choice are still guesses.
> - **Who:** the renderer lead, who owns O17, and the project lead who approves this brief.
> - **Decision:** the Experiment lane. Seven and a half days of effort, and 400 changed lines merged to `main`. Slice SL-07.

**Status:** current. **Read next:** [EXP-08](../../docs/architecture/experiments.md#1-product-experiments), [Mermaid subset](../../docs/spec/mermaid-subset.md#1-accepted-constructs), [components §5](../../docs/architecture/components.md#5-the-mermaid-block).

## 1. Problem

The [Mermaid subset](../../docs/spec/mermaid-subset.md#2-rejected-constructs) rejects styles, links and most diagram types. No one knows how many public diagrams it accepts. The locked configuration uses dagre, but ELK may lay out grouped flowcharts better (roadmap risk RK4). The scene converter does not exist, so its loss and its cost are unknown. [C62](../../docs/architecture/conflict-log.md) sends every diagram to PNG if the scene is lossy or too costly. Open item [O17](../../docs/architecture/open-items.md) has no cost limit yet, and EXP-08 gates M0.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-07 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Experiment ([factory §2](../../docs/factory/README.md#2-lanes)). No CALM change. |
| Appetite | Seven and a half days: the six of EXP-08, and one and a half for the Worker part. 400 changed lines merged to `main`. The harness code stays on a branch and has no line limit. |
| Risk class | Low for the report in `features/`. High for the record changes in `docs/architecture/`. |

The experiment answers the five parts of the EXP-08 criterion and a sixth part, all with Mermaid 12.4.1 from [pins §5](../../docs/architecture/pins.md#5-drawing-engines):

1. **Fit.** A prototype subset check runs on a sample of public flowcharts and sequence diagrams. The target is 70% that pass unchanged.
2. **Header.** A test file on the harness branch shows that GitHub draws a diagram with the `id` header.
3. **Layout.** On 50 grouped flowcharts, a layout measure compares dagre with ELK.
4. **Loss.** A prototype converter turns Mermaid's SVG into a [scene](../../docs/spec/scene-format.md#2-scene-types). A count checks each node, edge and label.
5. **Cost.** The report measures the converter's gzip size and time, and proposes the O17 limit.
6. **Worker.** Mermaid and the converter run in a Worker, with a DOM shim and text measured on an `OffscreenCanvas`. The report gives the shim's size and time, and the loss on that path.

What merges to `main`:

- the report, `features/012-mermaid-subset-fit/report.md`, with the sample, the method and a verdict for each part;
- O17 closed, with the layout choice and the cost limit;
- owner decision U48 if the result changes the records, such as ELK, PNG for all diagrams or a change to the subset;
- the pins §8 budget and the locked configuration, only if the experiment chooses ELK.

## 3. Non-goals

- Do not build the subset parser of `@tavola/core`. The prototype check on the branch is throw-away; SL-09 and SL-24 build the real ones.
- Do not build the Diagram frame or the PNG path. SL-24 owns `packages/diagram/`.
- Do not change the subset grammar in this slice. The report lists each common reject, and SL-08 decides on any change.
- Do not test Mermaid 13. A new major needs a Tavola minor ([pins §5](../../docs/architecture/pins.md#5-drawing-engines)).
- Do not test charts. CMP E4 is outside EXP-08.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Public diagrams have no `accTitle` or `accDescr`, and many use `style` or `classDef` | Strict fit is close to 0%, so the 70% target says nothing | The report counts both readings, and names the one that the verdict uses |
| GitHub code search caps each query at 1,000 results | The sample leans to recent, popular repositories | Split the queries by file size, take a seeded random sample, drop copies and keep each source URL at its commit |
| "Not worse" has no measure | The layout verdict is a matter of taste | Count layout defects in the SVG, with a fixed rule for "not worse" |
| No scene converter exists | The cost has nothing to measure | The prototype converter is the cost. The report gives its gzip size and time, and the margin to the limit. |
| The 50 grouped diagrams may not all pass the subset | The layout and loss parts have fewer than 50 | Top up with grouped diagrams that pass after the `--fix` changes, and mark them |

## 5. Overlaps

- **SL-08** needs this slice. It takes the report's list of rejects and the O17 answer.
- **SL-24** needs this slice. It builds the Diagram frame on the chosen layout and output.
- **SL-06** also tests GitHub's display, for EXP-02. The two share no files.
- **SL-16** chose to run Mermaid in a Worker in the Diagram frame. Part 6 tells it whether Mermaid can run there.
- The roadmap and the decision register are shared files. This slice edits only its own rows.

## 6. Next step

The project lead approved the brief and three choices on 26 December 2026. Later that day, the project lead added the Worker part. SL-16 had chosen to run all third-party code in a Worker in both frames. The [spec](spec.md#3-rules) records the choices.
