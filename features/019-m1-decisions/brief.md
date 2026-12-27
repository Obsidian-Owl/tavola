# Brief: M1 decisions

> **Summary**
> - **What:** six open items and the IANA template are due in M1. Research each one, put it to the project lead, and record each answer.
> - **Who:** the leads that own each item, and the project lead, who decides each item and approves this brief.
> - **Decision:** Small lane, with an appetite of 40 changed lines of code and config. Slice SL-20. Owner decisions U56 to U62.

**Status:** current. **Read next:** [factory §2](../../docs/factory/README.md#2-lanes), [open items](../../docs/architecture/open-items.md).

## 1. Problem

The [delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite) row SL-20 holds the M1 decisions. Each item must close, or record a new date. Two of them gate the M1 platform gates. None of them blocks SL-10.

| Item | Question | Why it matters now |
|---|---|---|
| O7 | Which default embedding model does the indexer use? | `@tavola/index` bundles it, so its licence and size bind every release. |
| O11 | Who runs the extension prefix registry, and how? | Extension authors need a prefix before they publish. |
| O12 | How does the security response meet the 7-day advisory rule? | It gates M1. The process needs two release managers, and the project has one maintainer. |
| O21 | Which GitHub plan, and enough fuzz minutes? | It gates M1. The fuzz rotation uses about 90% of the Free plan minutes. |
| O26 | Which URL does `conformsTo` use? | A published citation keeps it for ever. It waits for the domain (O15). |
| O27 | Which Apple uniform type identifier? | A shipped app keeps it for ever. It also waits for the domain. |
| IANA | The template for the variant `tavola` | The M1 exit needs it sent. Its references must work when it is sent. |

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-20 in the [M1 table](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite). It owns `docs/` records, and this brief adds a root `SECURITY.md` for O12. |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): records only, with no scenario tests. Review proves the records, as for SL-56. |
| Appetite | 40 changed lines of code and config: the new `SECURITY.md`. |
| Forecast | Code and config 40, tests 0, test data 0, review fixes 12: about 52. The closest slice is SL-56. |
| Risk class | high: the decision register |

The slice has seven items, more than three parts. It stays one slice, because each item is a few rows in the same records. Each answer gets one owner decision, U56 to U62. The open items table, the pins and the records that each answer touches change with it. The IANA template goes in this folder, and Tavola sends it later (§3).

## 3. Non-goals

- No submission to IANA or any outside body. The project lead sends the template.
- No move of the draft addresses to the domain. The project lead moved O15 here on 27 December 2026, and the move waits for the M0 exit (U63).
- No fuzz targets, indexer code or registry tooling. SL-18 and later slices build them.
- No retrieval test of the embedding model. EXP-05 tests it in M4.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| O26, O27 and the IANA references wait for the domain | They cannot close in M1 | Fix their form now. The project lead then chose and bought `tavola.page`, so all three close (U63). |
| Other threads edit the roadmap, register and open items | Merge conflicts in shared rows | Keep to the SL-20, U56 to U62 and own O rows. Merge main when another slice lands first. |
| The embedding model is chosen before EXP-05 | Retrieval may miss its target | The model is replaceable. EXP-05 can reopen the choice. |

## 5. Next step

The project lead approved the lane and the appetite on 27 December 2026. The [spec](spec.md#2-rules) is next.
