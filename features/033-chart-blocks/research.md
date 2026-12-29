# Research: dataset and chart blocks

> **Summary**
> - **What:** the checks behind the plan: the engine versions, the bundle size and a headless Vega run.
> - **Who:** the implementer and the reviewers.
> - **Decision:** take the newest patches that clear the release age. Keep a custom Vega build as the cut if `chart.js` passes its budget.

**Status:** current. **Read next:** [plan](plan.md#1-approach), [pins §5](../../docs/architecture/pins.md#5-drawing-engines).

## 1. Findings

| Question | Finding | Decision |
|---|---|---|
| Which versions? | On 29 December 2026, npm has Vega 6.4.6 and vega-interpreter 2.3.6, both from 28 December. Pins §5 names 6.4.2 and 2.3.2. Vega-Lite 6.5.0 is the newest. | Pin the newest patches that the 7-day `minimumReleaseAge` allows before the pull request leaves draft. |
| Why move? | vega-interpreter 2.3.4 to 2.3.6 harden the interpreter. They limit `join`, `indexof` and RegExp calls to real arrays, strings and RegExp objects. `npm audit` lists no advisory for 2.3.2. | The C66 rule keeps file strings out of expressions, so the old version is not open. The patches are defence in depth. |
| Does Vega run with no DOM? | Yes. In Node, with `renderer: "none"`, the interpreter and a loader that rejects, a bar chart gives a scenegraph of axis groups, rules, text and rect marks. | The Worker run of engine config §2.3 works as written. |
| How do texts measure in a Worker? | Vega measures text with a canvas when one exists, and estimates it otherwise. | The verify report checks label overlap on the seven chart types. |
| Size of `chart.js`? | esbuild, minified: Vega-Lite, Vega and vega-interpreter are 284 KiB gzip. Vega-Lite is 249 KiB minified, and unused geo, force, hierarchy and voronoi code is about 120 KiB minified. | The compiler and `toScene` have 16 KiB gzip left. If that is not enough, build Vega from its needed modules only. |
| Does the bundle hold `new Function`? | Yes, once, in the `d3-dsv` CSV loader. The loader rejects every load, so this code never runs. | The S-004 CSP case proves that no code path needs `'unsafe-eval'`. |
| Does a `srcdoc` frame need the page CSP? | Yes. A `srcdoc` frame inherits the page policy. The standalone policy holds only the viewer script hash today. | The viewer build adds the frame boot script hash to `script-src`. |
| Licences? | Vega, Vega-Lite and vega-interpreter are BSD-3-Clause, which ENG-05 allows. | The change needs no owner decision. |
