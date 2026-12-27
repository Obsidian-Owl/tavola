# Brief: plain tools and YAML

> **Summary**
> - **What:** no one has checked that plain Markdown tools hide and keep Tavola markup. No one has checked that YAML tools agree on Tavola values.
> - **Who:** the specification editor, who sets the draft 0.1 rules for ids, assets and Tavola YAML, and the project lead who approves this brief.
> - **Decision:** the Experiment lane. Ten days of effort, and no code merged to `main`. Slice SL-06.

**Status:** current. **Read next:** [EXP-02 and EXP-18](../../docs/architecture/experiments.md#1-product-experiments), [quality targets](../../docs/architecture/pins.md#11-quality-targets-for-v1).

## 1. Problem

The format bets that a Tavola file reads well in plain tools (P2). Heading id comments and the asset section are HTML comments, so plain viewers should hide them. No one has checked this, so roadmap risk RK5 is open. Tavola YAML also assumes that generic YAML tools agree on canonical values. PyYAML reads YAML 1.1, so `yes` and `2026-12-11` may change type there.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-06 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Experiment ([factory §2](../../docs/factory/README.md#2-lanes)). No CALM change. |
| Appetite | Ten days, the sum of the two 5-day efforts. No code merges to `main`. The harness code stays on the branch `test/exp-02-18-plain-tools` and has no line limit. |
| Risk class | High, because the PR adds `spec.md` ([SL-52](../005-spec-risk-class/brief.md#1-problem)). Low for the report. |

The report proves six scenarios:

1. GitHub, GitLab, VS Code and Obsidian hide heading id comments and the asset section. This is the [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1) target.
2. A save in VS Code, Obsidian, Prettier or mdformat keeps both, byte for byte.
3. The GitHub slug of a heading with an id comment equals the Tavola slug.
4. The report lists each tool that escapes raw HTML, and what it shows.
5. js-yaml, PyYAML and go-yaml give identical values for 200 canonical cases.
6. A second format run changes no byte.

What merges to `main`: the paths of the Impact row in [plan §2](plan.md#2-architecture). They are the feature folder, the SL-06 and SL-08 rows, O35 to O38, the traceability status and three counts.

## 3. Non-goals

- Do not build the Tavola YAML parser or the canonical writer. Any writer on the branch is throw-away, and SL-12 builds the canonical writer.
- Do not change the writer rules, the hazard table or the id form. The report gives each fault and a proposed fix, and SL-08 decides.
- Do not test tools outside the experiment rows, such as Typora or Pandoc.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The GitLab Markdown API needs a sign-in, and the cloud gets HTTP 429 | No GitLab result from the cloud | A choice for the project lead: a GitLab token, or a run on the lead's computer |
| VS Code and Obsidian are desktop apps | The cloud runs only stand-ins, such as the VS Code markdown-it set-up | The same choice. The report marks each stand-in result. |
| No Tavola formatter exists | Scenario 6 has nothing to run | A choice for the project lead: a throw-away writer on the branch, or a deferral to SL-12 |
| PyYAML and js-yaml make date objects from plain dates | Scenario 5 can fail on W02 output | The report names each case that differs and the writer rule that would fix it |

**Other slices.** SL-03 may move the schemas in `docs/spec/schemas/`. The case generator reads them from `main` when it runs. SL-05 tests the same id and YAML rules with agents, but shares no files.

## 5. Next step

The project lead approved the brief on 26 December 2026. The spec sets the method of EXP-02 and EXP-18.
