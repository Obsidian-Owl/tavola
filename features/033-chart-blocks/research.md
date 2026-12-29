# Research: dataset and chart blocks

> **Summary**
> - **What:** the checks behind the plan: the engine versions, the bundle size and a headless Vega run.
> - **Who:** the implementer and the reviewers.
> - **Decision:** take the newest patches that clear the release age. Keep a custom Vega build as the cut if `chart.js` passes its budget.

**Status:** current. **Read next:** [plan](plan.md#1-approach), [pins §5](../../docs/architecture/pins.md#5-drawing-engines).

## 1. Findings

| Question | Finding | Decision |
|---|---|---|
| Which versions? | On 29 December 2026, npm has Vega 6.4.6 and vega-interpreter 2.3.6, both from 28 December. Pins §5 names 6.4.2 and 2.3.2. Vega-Lite 6.5.0 is the newest. | Start on the Vega 6.4.3 module set of 16 December. Before the pull request leaves draft, move to the newest set that the 7-day `minimumReleaseAge` allows. |
| Why move? | vega-interpreter 2.3.4 to 2.3.6 harden the interpreter. They limit `join`, `indexof` and RegExp calls to real arrays, strings and RegExp objects. `npm audit` lists no advisory for 2.3.2. | The C66 rule keeps file strings out of expressions, so the old version is not open. The patches are defence in depth. npm dates 2.3.3 to 16 December, 2.3.4 to 24 December, 2.3.5 to 26 December and 2.3.6 to 28 December. So 2.3.3 is the newest that the 7-day wait allows until 31 December. |
| Does Vega run with no DOM? | Yes. In Node, with `renderer: "none"`, the interpreter and a loader that rejects, a bar chart gives a scenegraph of axis groups, rules, text and rect marks. | The Worker run of engine config §2.3 works as written. |
| How do texts measure in a Worker? | Vega measures text with a canvas when one exists, and estimates it otherwise. | The verify report checks label overlap on the seven chart fixtures of the six chart types. |
| Size of `chart.js`? | esbuild, minified: Vega-Lite, Vega and vega-interpreter are 284 KiB gzip. A build from the Vega modules that charts need is 233 KiB gzip. Vega-Lite imports only `vega-util` helpers from `vega`, so an esbuild alias serves them. | Build from the needed modules: `vega-dataflow`, `vega-encode`, `vega-parser`, `vega-scenegraph`, `vega-transforms`, `vega-util`, `vega-view` and `vega-view-transforms`. |
| Do all shipped licences pass ENG-05? | The full `vega` ships `robust-predicates`, whose licence is the Unlicense, through `vega-voronoi`. The module build ships only BSD-3-Clause and ISC code. `vega` stays a dev dependency for the Vega-Lite peer, so it never ships. | The build fails if its metafile names a package outside the `FRAME_PACKAGES` list of `build-viewer.ts`: these modules and the packages they import. |
| Does the bundle hold `new Function`? | Yes, once, in the `d3-dsv` CSV loader. The loader rejects every load, so this code never runs. | The S-004 CSP case proves that no code path needs `'unsafe-eval'`. |
| Does a `srcdoc` frame need the page CSP? | Yes. A `srcdoc` frame inherits the page policy. The standalone policy holds only the viewer script hash today. | The viewer build adds the frame boot script hash to `script-src`. |
| Licences? | Vega, Vega-Lite and vega-interpreter are BSD-3-Clause, which ENG-05 allows. | The change needs no owner decision. |
