# Research: parse speed

> **Summary**
> - **What:** the method choices of the SL-04 harness, each with its reason and the options it rejects.
> - **Who:** the session that runs EXP-06, and the reviewer of the plan.
> - **Decision:** time with `performance.now()`, throttle with the Chrome DevTools Protocol, and run the size sweep on to 4 s of CI time.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options rejected |
|---|---|---|---|
| Clock | `performance.now()` around one `parse` call, in each host | The same clock in Node.js and Chromium, with sub-millisecond steps | `process.hrtime`: Node.js only |
| Samples | 5 warm-up rounds, then 30 samples. Median and 95th percentile by nearest rank (FR-002). | ENG-12 uses 30 samples for its speed test | Mean: one GC pause moves it |
| Throttle | `Emulation.setCPUThrottlingRate` at 4 through a CDP session | The same 4 times throttle as the first render row of [pins §9](../../docs/architecture/pins.md#9-time-budgets) | A slow VM: not repeatable |
| Size sweep | Grow the body by 256 KiB from 256 KiB. Stop at the first median of 4 s or more of CI time. The report divides each median by the factor, and the limit is the last size under 2 s. | FR-007 steps. A CI runner is up to 2.7 times slower than the laptop, so a stop at 2 s of CI time ends too soon. A stop at 4 s keeps the job under 30 minutes. | Binary search: the 2 s line is noisy, and a monotone sweep shows the curve |
| Worker | Above 256 KiB, Chromium parses in a dedicated Worker. The clock runs inside the Worker. The throttled sweep times the page instead. | Spec §5: time the parse, not the transfer. The CDP throttle slows the page 4 times, but not a Worker: 146.6 ms against 36.8 ms on 50 KiB. | A throttled Worker: Chromium does not throttle it |
| LSP edit | Split the body into top-level blocks at blank lines outside fences. Add a word to the first line after the middle that starts with a letter, and re-parse its block. | C08: the LSP re-checks only changed top-level blocks | A full re-parse: not the planned path |
| Binary | `node --build-sea` with a config file. One request on standard input, one JSON line out. The clock covers spawn to exit. | ENG-04 plans a Node.js SEA. FR-006 includes the start-up. | A Node.js script: no SEA start-up cost |
| YAML | `yaml` 2.9.1 parses each rich block body | No Tavola YAML parser exists. A full YAML parser is likely slower, so the result errs on the safe side. | Skip YAML: hides a cost |
| Worst-case file | Nested lists and block quotes at 32 levels, 200 rich blocks, and long tables, each inside [pins §10](../../docs/architecture/pins.md#10-resource-limits) | Spec §5: the limit uses the worst case | Random Markdown: misses the slow paths |
| Bundle | esbuild with the neutral platform for the page and the Worker | The browser build of a micromark dependency calls `document`, which a Worker lacks. The core needs the same DOM-free build. | The browser platform: fails in a Worker |
| Playwright | 1.65.2, not the 1.66.0 of [pins §7.1](../../docs/architecture/pins.md#71-pinned-tools) | The 7-day minimum release age of engineering §4 blocks 1.66.0 until 17 December 2026 | Lift the age rule: it guards the supply chain |
| Runner | GitHub Actions `ubuntu-24.04`, on push to the experiment branch, and one re-run of the job the next day | The CI runner of pins §9. Two runs on two days show the noise. | This cloud container: an unknown CPU |
