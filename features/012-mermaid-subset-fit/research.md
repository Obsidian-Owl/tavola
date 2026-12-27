# Research: Mermaid subset fit

> **Summary**
> - **What:** the method choices of the SL-07 harness, each with its reason and the options it rejects.
> - **Who:** the session that runs EXP-08, and the reviewer of the plan.
> - **Decision:** sample with GitHub code search, draw in headless Chromium, and count loss and defects by geometry in the drawn SVG.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options rejected |
|---|---|---|---|
| Mermaid | 12.4.1, the reference version of [pins §5](../../docs/architecture/pins.md#5-drawing-engines). ELK through `@mermaid-js/layout-elk` 1.0.2. | 1.0.2 is the last ELK layout package with a `mermaid` 12 peer. Version 13 needs `@mermaid-js/core` 13. | Mermaid 13.0.0, the npm latest: a new major needs a Tavola minor |
| Search | GitHub code search for `` ```mermaid `` and the type word in `.md` files, split by file size | One query returns at most 1,000 results. Size slices reach older and smaller repositories. | A Hugging Face data set: its diagrams are mostly written by models, not people |
| Sample | One file from each repository, then a shuffle with seed 8, then the first 250 of each type | One busy repository does not weigh more than others. A seed makes the pick repeatable. | All results: popular repositories dominate |
| Text | The branch keeps only the source and its SHA-256. The job fetches the text from `raw.githubusercontent.com` at the commit. | The branch is public, and the diagrams belong to their authors | A copy of each diagram: a licence question for each file |
| Subset check | A line-by-line check of the [grammar](../../docs/spec/mermaid-subset.md#3-grammar) and the rules under it, with a reason for each reject | No subset parser exists yet. A reason for each reject gives SL-08 its list. | Mermaid's own parser: it accepts the whole language |
| Drawing | `mermaid.render` in headless Chromium with the locked configuration and `deterministicIds` | The Diagram frame runs Mermaid in a browser. `getBBox` and `getTotalLength` need layout. | jsdom: it has no layout, so every box is 0 |
| Geometry | Each edge path sampled every 2 px with `getPointAtLength`, in the root coordinates of the SVG | One method serves defects (FR-006) and loss (FR-009) | Parse each `d` string: misses transforms |
| Crossing | Two segments of two edges that intersect, outside the box of each node | Edges meet at a shared node by design | Count all intersections: punishes a hub node |
| Converter | Walk the SVG elements. Map `rect`, `circle`, `ellipse`, `line`, `path`, `polygon` and `text` to scene shapes. Bake each transform into the coordinates. Place each marker at its path end as a path. | The scene has no `use`, no marker and no transform but `translate` | Keep the group transforms: `rotate` and `scale` have no scene form |
| Bundle | esbuild, minified, for the browser. The size measure bundles the converter alone, then gzip at level 9. | [Pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets) reads gzip sizes from esbuild | The Mermaid bundle with and without the converter: shared code hides the cost |
| Time | `performance.now()` around one conversion. `Emulation.setCPUThrottlingRate` at 4. 5 warm-up rounds, then 30 samples, with the 95th percentile by nearest rank. | The same clock, throttle and samples as [SL-04](../002-parse-speed/research.md#1-decisions) | The calibration factor of SL-04: CI time is slower, so raw CI time errs on the safe side |
| Header | Headless Chromium opens the test file on github.com. It waits for the diagram frame of `viewscreen.githubusercontent.com`, then reads its SVG text. | GitHub draws Mermaid in that frame | The GitHub Markdown API: it returns HTML, not the drawn diagram |
| Runner | GitHub Actions `ubuntu-24.04`, on push to the experiment branch | The CI runner of [pins §9](../../docs/architecture/pins.md#9-time-budgets) | This cloud container: an unknown CPU |
