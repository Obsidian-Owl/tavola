# Plan: Mermaid subset fit

> **Summary**
> - **What:** a throw-away harness on an experiment branch tests the subset on public diagrams, the two layouts and a prototype converter, and feeds `report.md`.
> - **Who:** the session that runs the experiment, and the project lead who reviews this plan.
> - **Decision:** draw each diagram with Mermaid 12.4.1 in headless Chromium, and measure the drawn SVG. Run it all in a GitHub Actions job on the branch.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-build-the-sample).

## 1. Approach

The harness lives in `bench/mermaid-subset/` on the branch `test/exp-08-mermaid-subset`, which never merges. A search script writes `sample.json`, the source list of FR-001 and FR-002. The job fetches each text and runs the prototype subset check (FR-003). A page in headless Chromium draws each diagram with Mermaid and the locked configuration. It counts the layout defects with dagre and with ELK (FR-006), converts the SVG to a scene and checks the loss (FR-009). It also times the converter with a 4 times CPU throttle (FR-011). A Worker runs Mermaid and the converter again on a DOM shim, and the page checks that scene (FR-014 to FR-016). A second script opens the header test file on github.com (S-002). The job uploads `results.json`. The session writes `report.md` from it, and merges only the report and the record changes of FR-013.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts of the Mermaid subset harness
  accDescr: The search writes the sample. The check reads each text. The page draws each diagram with Mermaid, counts defects, converts it to a scene and checks the loss. The header check opens GitHub. All results go to the report.
  Q["Code search"] --> L["sample.json"]
  L --> F["Fetch at commit"]
  F --> C["Subset check"]
  C --> P["Page: Mermaid, dagre and ELK"]
  P --> D["Defect count"]
  P --> V["Converter and loss check"]
  V --> T["Time and size"]
  H["Header check on github.com"] --> R["results.json, then report.md"]
  C --> R
  D --> R
  V --> R
  T --> R
```

| Item | Value |
|---|---|
| CALM change | None. The harness is not a product node, and it never merges. |
| Decision records | None now. FR-013 adds U48 only if a verdict fails. |
| Impact | No CALM node. Merged paths: `features/012-mermaid-subset-fit/`, `docs/architecture/open-items.md`, `docs/architecture/delivery-roadmap.md`. A failed verdict also changes `docs/architecture/decision-register.md`. ELK changes `pins.md`, `engine-config.md`, `browser.md`, `conflict-log.md` and `glossary.md`. |

## 3. Test strategy

The Experiment lane proves each scenario with a section of the report ([factory §2](../../docs/factory/README.md#2-lanes)). The harness has no unit tests, because it is thrown away. The subset check runs on a set of known cases first, so a bug in the check does not pass as a reject.

| Scenario | Proof | Source on the branch |
|---|---|---|
| S-001 | `report.md`: fit | `bench/mermaid-subset/search.ts`, `fetch.ts`, `subset-check.ts` |
| S-002 | `report.md`: header | `bench/mermaid-subset/github/header.md`, `header.ts` |
| S-003 | `report.md`: layout | `bench/mermaid-subset/page/draw.ts`, `defects.ts` |
| S-004 | `report.md`: loss | `bench/mermaid-subset/page/convert.ts`, `loss.ts`, `scene-check.ts` |
| S-005 | `report.md`: cost | `bench/mermaid-subset/measure.ts` |
| S-006 | `report.md`: Worker | `bench/mermaid-subset/worker/shim.ts`, `env-worker.ts`, `entry.ts` |

## 4. Complexity ledger

All rows sit on the experiment branch. None reaches `main`.

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `mermaid` 12.4.1 | S-001 to S-005: the engine under test ([pins §5](../../docs/architecture/pins.md#5-drawing-engines)) | None. It is the subject of EXP-08. |
| `@mermaid-js/layout-elk` 1.0.2 | S-003: the layout that dagre is compared with | Mermaid 12.4.1's own `elk` layout. EXP-08 found it equal (report §4), so Tavola does not ship this package (U48). |
| esbuild 0.28.2 ([pins §7.1](../../docs/architecture/pins.md#71-pinned-tools)) | S-003 to S-005: one page bundle, and the converter bundle that S-005 weighs | Import maps: the size measure needs one minified file anyway |
| Playwright 1.66.0 | S-002 to S-005: headless Chromium, its CPU throttle and the GitHub page | jsdom: no layout, so no boxes and no defects |
| A GitHub Actions workflow on the branch | S-005: times from a CI runner | This cloud session container. It is not the runner of pins §9. |
| linkedom 0.18.15 | S-006: a DOM tree with selectors and an HTML parser in a Worker | A shim of our own: days of work for one experiment |

## 5. Names

The harness code never merges, so these names are not public. They still follow [names §3](../../docs/factory/names.md#3-the-verb-lexicon).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `checkSubset(text, reading)` | Mermaid subset | The subset parser of `@tavola/core`. No code yet. |
| `findSample`, `fetchDiagram` | None: a sample is not a glossary term | None |
| `drawDiagram`, `countDefects` | None | None |
| `convertToScene`, `checkScene`, `findLoss` | Scene, scene check ([scene format](../../docs/spec/scene-format.md#3-scene-check)) | None |
| `measureConversion`, `renderReport` | None | `measureParse` and `renderReport` on the SL-04 branch |
| `makeDomEnvironment`, `makeWorkerEnvironment` | None: an environment gives the converter styles, matrices and text boxes | None |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One folder and one package outside the workspace. Options: the seed, the output path and `--report`. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The page calls Mermaid and the DOM directly. One result model for each diagram. |
| Appetite: estimate of changed lines merged to `main` | None of 400 counts: this slice merges only `features/` and `docs/`, which the appetite leaves out. The harness never merges. |

## 7. Read next

- `tasks.md` comes next: `/speckit-tasks`.
