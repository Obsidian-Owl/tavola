# Report: Mermaid subset fit (EXP-08)

> **Summary**
> - **What:** the EXP-08 results of five CI runs and one Local run on 500 public diagrams, 50 grouped flowcharts and two diagrams at the block limits.
> - **Who:** the renderer lead, who owns O17, and the project lead.
> - **Decision:** the subset fits 70.4% of real diagrams. Mermaid's own ELK layout replaces dagre, with a larger viewer budget. The scene converter meets the O17 limit outside a Worker, but not yet in one (U48).

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [Mermaid subset](../../docs/spec/mermaid-subset.md#1-accepted-constructs), [scene format](../../docs/spec/scene-format.md#2-scene-types).

## 1. Runs

| Run | CI run | CPU | Harness commit | What changed |
|---|---|---|---|---|
| CI 1 | 52013425975 | AMD EPYC 7763, 4 cores | `c0e57a8` | First full run, dagre timing only |
| CI 2 | 52014803443 | AMD EPYC 7763, 4 cores | `9a6d076` | Layout set from the whole pool |
| CI 3 | 52016519550 | AMD EPYC 9V45, 4 cores | `a95deb2` | ELK timing added |
| CI 4 | 52017736215 | AMD EPYC 9V74, 4 cores | `6234ffe` | PNG check in the Worker |
| CI 5 | 52024573582 | AMD EPYC 9V74, 4 cores | `399dc83` | Mermaid's own ELK, after the review |
| Local | None: a cloud session container | Intel Xeon at 2.30 GHz, 4 cores | `3bcf219` to `6ff0c18` | Review fixes: ELK loss, own ELK, chunk sizes |

Each CI run used GitHub Actions `ubuntu-24.04`, image 20261129.29.1, Node.js 26.15.0 and Chromium 160.0.8195.19 (FR-012). The engines were Mermaid 12.4.1 and linkedom 0.18.15. CI 1 to CI 4 used the ELK layout package (`@mermaid-js/layout-elk`) 1.0.2. CI 5 used Mermaid's own ELK, which loads elkjs 0.12.2. The Local run used both, to compare them. The harness lives on the branch `test/exp-08-mermaid-subset` and never merges. Each run used sample seed 8, so CI 2 to CI 4 measured the same diagrams.

Each time takes 5 warm-up rounds, then 30 samples (FR-011). Times are in milliseconds. The page times use a 4 times CPU throttle through the Chrome DevTools Protocol. Sections 2 to 5 give CI 4, and CI 2 and CI 3 match it. Rows marked Local are the exception. The Local runs used Node.js 22.24.0, Chrome for Testing 159.0.8154.112 and esbuild 0.28.2, with no throttle.

## 2. Fit

S-001. The sample holds 250 flowcharts and 250 sequence diagrams, one from each repository (FR-001). Mermaid drew 490 of them; the 10 others are left out (FR-004).

| Type | Drawn | Pass, fit reading | Pass, strict reading |
|---|---|---|---|
| Flowchart | 243 | 139 (57.2%) | 0 |
| Sequence diagram | 247 | 206 (83.4%) | 0 |
| Both | 490 | 345 (70.4%) | 0 |

Verdict: **meets** the 70% target. The margin is small, and flowcharts alone miss it. No real diagram has an `id` header, so none passes the strict reading.

Reject reasons of the fit reading, as the share of the drawn diagrams of the type. A diagram can have more than one reason.

| Reason | Flowchart | Sequence diagram |
|---|---|---|
| Syntax outside the grammar | 86 (35.4%) | 29 (11.7%) |
| `style`, `classDef`, `class` or `:::` | 35 (14.4%) | 8 (3.2%) |
| HTML or Markdown in a label | 8 | 6 |
| `click` or a link | 2 | 0 |
| Front matter key other than `id` | 2 | 0 |
| `%%{init}%%` directive | 1 | 0 |
| Feature outside the subset | 0 | 1 |

The syntax rejects, by their first faulty line, show what SL-08 could add to the grammar:

| Form | Diagrams |
|---|---|
| Edge text between dashes, such as `A -- text --> B` | 33 |
| Subgraph title form, such as `subgraph Title with spaces` | 20 |
| Participant id form, such as a quoted id or a space | 20 |
| A line that ends in `;` | 14 |
| A space before an edge label | 6 |
| Keyword letter case, such as `Participant` | 5 |
| Other forms, each in 3 diagrams or fewer | 17 |

Real diagrams sit far below the `mermaid` block limits of [pins §10](../../docs/architecture/pins.md#10-resource-limits). The largest flowchart has 72 nodes and 53 edges; the 99th percentile has 32 and 27. The largest sequence diagram has 12 participants and 38 messages.

## 3. Header

S-002. Headless Chromium opened a test file with an `id: approval-flow` header on github.com. GitHub drew the diagram with all 6 node labels, and did not show the header text. Verdict: **meets**.

## 4. Layout

S-003. The layout set holds the first 50 grouped flowcharts that pass the fit reading, so none needed the top-up of FR-005. Both layouts drew all 50.

| Layout | Crossings | Edge through a node | Edge through a group | Total |
|---|---|---|---|---|
| Dagre | 53 | 31 | 2 | 86 |
| ELK | 21 | 1 | 0 | 22 |

Dagre passes at 25 or fewer, which is 1.1 times the ELK total, rounded up (FR-007). Verdict: **dagre is worse**, so ELK replaces it. ELK has fewer defects in 17 diagrams, and the same in 33. Dagre is never better.

The runs used ELK from `@mermaid-js/layout-elk`. Mermaid 12.4.1 also registers its own `elk` layout. After the review, harness commit `1f87e95` compared the two in the Local run. On the 50, both gave 22 defects. On 171 flowcharts, the layout set and those that pass, both had the same defect total. The scenes of Mermaid's own ELK were lossless for all 171. CI 5 then repeated every measure with Mermaid's own ELK. It gave the same 22 defects, and the same scenes to the byte. So Tavola uses Mermaid's own ELK and needs no extra package.

## 5. Loss

S-004. The prototype converter turned each SVG into a scene, and the scene check passed for each one (FR-008).

| Set | Layout | Diagrams | Nodes lost | Edges lost | Labels lost |
|---|---|---|---|---|---|
| Flowcharts that pass | Dagre | 139 | 0 of 1,202 | 0 of 1,161 | 0 of 2,659 |
| Sequence diagrams that pass | Dagre | 206 | 0 of 2,003 | 0 of 2,018 | 0 of 4,587 |
| Layout set | Dagre | 50 | 0 of 697 | 0 of 526 | 0 of 1,697 |
| Layout set | ELK | 50 | 0 of 697 | 0 of 526 | 0 of 1,697 |
| Flowcharts that pass | ELK, Local run | 139 | 0 of 1,202 | 0 of 1,161 | 0 of 2,659 |

The last row is from the Local run, harness commit `3bcf219`. Sequence diagrams use no graph layout, so ELK gives them the same scene. Verdict: **lossless** by FR-009, for each diagram. One dagre diagram names an arrowhead marker that its SVG does not hold, so neither the SVG nor the scene draws it. The ELK drawing of that diagram has the arrowhead.

The generated flowchart at the block limits gives a scene of 2.17 MiB with dagre, so it fails the 1 MiB scene limit. With ELK its scene is 773 KiB and passes. The generated sequence diagram gives 265 KiB. The largest real scene is 261 KiB, and the median is 13 KiB.

## 6. Cost

S-005. The O17 limit has two parts (FR-010). The converter adds 3.8 KiB gzip in the page build, which is within the 45 KiB limit. Its Worker build is 4.2 KiB (§7). The time is the 95th percentile with a 4 times throttle.

| Diagram | Layout | CI 1 | CI 2 | CI 3 | CI 4 | CI 5 | Verdict |
|---|---|---|---|---|---|---|---|
| Flowchart at the block limits | Dagre | 310.4 | 314.3 | 148.0 | 219.4 | 200.3 | fails |
| Flowchart at the block limits | ELK | Not run | Not run | 76.3 | 106.8 | 102.2 | meets |
| Sequence diagram at the block limits | Dagre | 92.5 | 83.9 | 45.7 | 65.2 | 60.6 | meets |
| Sequence diagram at the block limits | ELK | Not run | Not run | 45.3 | 57.8 | 56.8 | meets |
| Slowest of the 50 real diagrams | Dagre | 36.2 | 31.2 | 16.5 | 23.8 | 21.5 | meets |
| Slowest of the 50 real diagrams | ELK | Not run | Not run | 15.8 | 22.8 | 20.5 | meets |

Each verdict uses the slowest run (spec §5). Dagre fails on the EPYC 7763 runners. ELK did not run on an EPYC 7763. There, dagre took 1.4 to 2.1 times its CI 3 and CI 4 times, so ELK would take about 165 ms. ELK keeps a margin of 64% on its slowest run, so the 20% rule did not apply. Verdict: with ELK, the scene converter **meets** the O17 limit outside a Worker.

ELK grows `diagram.js`. In the Local run, harness commit `6ff0c18` built Mermaid with esbuild code splitting. Chromium drew one grouped flowchart and one sequence diagram, and the harness weighed each script that loaded.

| Build | Scripts loaded | Gzip |
|---|---|---|
| Mermaid 12.4.1, dagre | 37 | 255.4 KiB |
| Mermaid 12.4.1, its own ELK | 34 | 700.5 KiB |
| Mermaid 12.4.1, ELK layout 1.0.2 | 37 | 798.3 KiB |

The dagre value matches the 255 KiB of [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets). With Mermaid's own ELK and the converter, `diagram.js` takes about 704 KiB, within the 750 KiB budget that pins held for ELK. But `tavola-viewer.html` inlines every chunk, so its 900 KiB budget cannot hold ELK. U48 raises it.

## 7. Worker

S-006. Mermaid ran in a dedicated Worker with linkedom and an `OffscreenCanvas` shim (FR-014). The converter read styles from Mermaid's `<style>` element (FR-015).

| Check | Result | Verdict |
|---|---|---|
| Diagrams that draw in the page and in the Worker | 490 of 490 | meets |
| Loss against the Worker's SVG, for each set of §5 | 0 nodes, edges or labels lost | meets |
| Gzip size of the converter | 4.2 KiB; limit 45 KiB | meets |
| Gzip size of the DOM shim, counted apart | 107.3 KiB; with the converter 111.5 KiB, over the 45 KiB limit | fails |
| Time of the DOM shim | Not apart: the shim runs inside each Mermaid call, so the Worker times below include it | None |
| Slowest real diagram, scaled time | 199.0 (dagre, CI 1); 62.3 (ELK, CI 4); 58.0 (Mermaid's own ELK, CI 5) | meets |
| Flowchart at the block limits, scaled time | 877.5 (dagre, CI 1); 393.2 (ELK, CI 4); 322.5 (Mermaid's own ELK, CI 5) | fails |

The throttle does not slow a Worker, so each Worker time is multiplied by the throttle ratio of its run (FR-016). The ratio is 4.30 to 5.00. Verdict: the Worker path **fails** the O17 limit. Only linkedom's size and the diagram at the block limits miss.

Two more findings for the shim:
- The Worker measures text with `OffscreenCanvas`, not the DOM. So 24 of 1,364 flowchart labels overflow their shape by more than 1 px. In the page, none does.
- A smaller shim needs only what Mermaid 12.4.1 calls: element create, attributes, `querySelector`, `<style>` rules, `getBBox`, `getComputedTextLength` and `getTotalLength`.

[Spec Q4](spec.md#6-open-questions) and O39 ask whether pinned Mermaid lays out in a Worker with no DOM, and whether that Worker draws the PNG fallback of C62. Both hold for the 490 diagrams of the sample. The flowchart at the block limits fails until the PNG canvas has a cap. The Worker drew each scene on an `OffscreenCanvas` at 2 times scale and encoded a PNG, with no new library.

| PNG measure | Result |
|---|---|
| Diagrams encoded, with the PNG magic bytes | 490 of 490 |
| Time, median and 95th percentile | 14.5 and 51.2 |
| Size, median and 95th percentile | 166 KiB and 569 KiB |
| Sequence diagram at the block limits | 8.7 MiB in 1,041 ms |
| Flowchart at the block limits | fails: the canvas of 17,580 by 55,948 pixels is over the Chromium limit |

So the PNG path must cap its scale or its canvas size. In the review, a separate session bundled Mermaid with ELK into one script. It drew a grouped flowchart in a sandboxed `srcdoc` frame under the exact Diagram frame CSP of [browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode), with a script hash only. It also drew with `worker-src 'none'`, because elkjs then runs in the frame thread. A full page draw of the flowchart at the block limits also takes 1.5 s with ELK, and 4.0 s with dagre. The display limit is 3 s.

## 8. Records

The merged change closes O17 (FR-013). U48 records the ELK layout, its budgets and the Worker result, and U49 the elkjs licence. These records change with it:
- [Open items](../../docs/architecture/open-items.md): O17 and O39 close. O41 gates SL-24 on a DOM shim within the O17 limit and a PNG cap. O42 asked about the elkjs licence, and U49 closes it.
- [Pins](../../docs/architecture/pins.md#5-drawing-engines): Mermaid uses its own ELK layout. Pins §8 and §9 hold the budgets and the converter limit.
- [Engine configuration](../../docs/spec/engine-config.md#11-configuration): `layout` is `elk`.
- [Conflict log](../../docs/architecture/conflict-log.md): C06 and C07 carry a U48 note.
- [Engineering §4](../../docs/architecture/engineering.md#4-dependencies): U49 allows EPL-2.0 for elkjs only, which ships unmodified with its notice.
