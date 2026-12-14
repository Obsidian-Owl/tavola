# Brief: parse speed

> **Summary**
> - **What:** no one has measured whether the planned TypeScript core meets the speed budgets, so the body byte limit is still a guess.
> - **Who:** the core lead, who sets the parser strategy and the body byte limit, and the project lead who approves this brief.
> - **Decision:** an experiment slice in the Small lane. Two weeks of effort, and 400 changed lines merged to `main`. Slice SL-04.

**Status:** current. **Read next:** [EXP-06](../../docs/architecture/experiments.md#1-product-experiments), [time budgets](../../docs/architecture/pins.md#9-time-budgets).

## 1. Problem

[C08](../../docs/architecture/conflict-log.md) keeps one TypeScript parser on micromark. Its evidence ran 0.8 MB/s on prose and 0.28 MB/s on tables. No one has run the planned core against the budgets of [pins §9](../../docs/architecture/pins.md#9-time-budgets). [Pins §10](../../docs/architecture/pins.md#10-resource-limits) holds the body byte limit at 1 MiB until EXP-06 reports (O16). EXP-06 gates M0, and roadmap risk RK2 depends on it.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-04 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Small: an experiment slice. It follows the method of EXP-06, not the spec flow ([roadmap §2](../../docs/architecture/delivery-roadmap.md#shapes-in-the-diagrams)). No CALM change. |
| Appetite | Two weeks, the EXP-06 effort. 400 changed lines merged to `main`. The harness code stays on a branch and has no line limit. |
| Risk class | Low for the report in `features/`. High for the record changes in `docs/architecture/pins.md` and the open items. |

The experiment measures four budgets of [pins §9](../../docs/architecture/pins.md#9-time-budgets), each with the EXP-06 proof:

1. Core parse of one 50 KiB file, for prose and for tables.
2. LSP check after an edit, on files up to 1 MiB.
3. Native binary check request, start-up included.
4. Parse at the body byte limit on the slowest supported device.

The report also gives the calibration factor from CI timings to the reference laptop, which the M0 [platform gate](../../docs/architecture/roadmap.md#22-platform-gates) needs.

What merges to `main`:

- the report, `features/002-parse-speed/report.md`, with the method, the samples and the verdict for each budget;
- the final body byte limit in pins §10, and O16 closed;
- the calibration factor in pins §9.

## 3. Non-goals

- Do not build `@tavola/core`. The prototype parser on the branch is throw-away; SL-09 builds the core.
- Do not choose a Rust parser. If the core misses a budget, the report says by how much, and SL-08 decides.
- Do not add the nightly speed jobs or the A/B gate. SL-18 and X-ENG-8 own them.
- Do not close O20. The report names the devices that it used.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| O20 is open, so the reference laptop and phone have no model | The verdicts have no fixed device | Use the CI runner and a CPU throttle. The report states each assumption, and O20 can re-run it. |
| No core parser exists yet | The prototype misses the cost of rich blocks and the in-house YAML parser | The prototype adds a stub for each cost that C08 names. The report gives the margin to each budget. |
| No LSP and no binary exist | Budgets 2 and 3 have nothing to measure | Measure a re-parse of changed top-level blocks, and a Node.js SEA that answers one request on standard I/O. |
| The cloud container has no phone | Budget 4 has no measure on the slowest device | Use the throttle that pins §9 gives for first render. The report marks the phone result as open. |

## 5. Next step

The project lead approves the lane and the appetite. Then write the EXP-06 method in the report, and run it on a branch.
