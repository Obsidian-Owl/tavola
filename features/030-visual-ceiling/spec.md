# Spec: Visual ceiling against the best

> **Summary**
> - **What:** eight briefs, each built seven ways, scored blind, with each visual need put in one class.
> - **Who:** the project lead, who reviews this spec, and the sessions that plan SL-22, SL-23, SL-63 and SL-67.
> - **Decision:** approve the briefs, the builds, the judging and the need classes that turn the builds into a verdict.

**Status:** draft. **Read next:** [report](report.md#1-verdict), [brief](brief.md#1-problem), [EXP-23](../../docs/architecture/experiments.md#1-product-experiments), [theme file](../../docs/architecture/themes-and-pdf.md#2-theme-file).

## 1. Journey

```mermaid
journey
  accTitle: Visual ceiling experiment
  accDescr: Sessions write eight briefs and build each one seven ways. Model judges and the project lead score them blind. The lead reads the verdict, and the theme, chart and layout slices read the gap list.
  title Visual ceiling experiment
  section Build
    Write eight briefs with facts and needs: 3: Session
    Build four web rungs of each brief: 3: Builder sessions
    Build three Tavola rungs of each brief: 3: Tavola session
    Audit the mock against the spec: 3: Audit session
  section Judge
    Score and rank every build blind: 3: Model judges
    Rate 16 pairs blind: 3: Project lead
  section Decide
    Read the verdict and the limits map: 4: Project lead
    Take the gap list into the rules: 4: Theme, chart and layout sessions
```

## 2. Scenarios

This slice is in the Experiment lane ([factory §2](../../docs/factory/README.md#2-lanes)). The report proves each scenario, so this spec stays draft.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The eight briefs of FR-001 | Each brief is frozen before any build | Each has its content, 10 facts, its visual needs and one exemplar link (FR-002 to FR-004) | `report.md`: briefs |
| S-002 | A frozen brief | The builders make R1 to R4, and the Tavola session makes T0 to T2 | 56 builds exist, or the report lists each missing one with its reason (FR-005 to FR-008) | `report.md`: builds |
| S-003 | The T1 and T2 builds | The audit session checks each style rule | Each rule cites a spec line that allows it. The report counts the rules that fail, and they are removed before judging (FR-009). | `report.md`: mock audit |
| S-004 | The screens and clips of FR-010 | Each model judge scores and ranks each brief twice, in two orders | The report gives each rubric mean with a 95% interval, and the rank of each rung (FR-011, FR-012) | `report.md`: scores |
| S-005 | 16 pairs drawn by FR-013 | The project lead picks the better build of each, blind | The report gives the agreement of the lead with each model judge | `report.md`: agreement |
| S-006 | Each visual need of each brief | The session classes it by FR-014 | The report gives the share of each class, for documents and for apps, and lists each Gap with a proposed change (FR-015) | `report.md`: limits map |
| S-007 | The scores, the classes and the gates of FR-016 | The session applies the criteria of FR-017 | The report gives the verdict green, amber or red, and a goal results row records it (FR-018) | `report.md`: verdict |
| S-008 | SL-63 is done | The Tavola session draws T0 again from the same files | The report adds the new scores beside the mock scores, and says whether the mock was too kind (FR-019) | `report.md`: re-run |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The briefs MUST be the eight of the [brief](brief.md#21-test-cases-eight-briefs-seven-builds-each), B1 to B8. B1 to B6 are documents. B7 and B8 are app controls and count apart. |
| FR-002 | Each brief MUST hold original content, written for this test, with made-up names and numbers. B3 MAY use a public data set under an open licence, cited. |
| FR-003 | Each brief MUST list 10 facts that a reader can find in any faithful build. It MUST list each visual need, such as "annotated line chart" or "filter by region". The list is frozen before the first build. |
| FR-004 | Each brief MUST link one public exemplar of its kind from 2024 to 2026. It has won or been listed for an award, such as Awwwards, the Webby Awards or the Information is Beautiful Awards. The branch keeps its link and the date seen, never a copy. |
| FR-005 | R1 to R4 MUST come from the same frozen brief. R1 uses semantic HTML with browser styles only. R2 adds CSS and no script. R3 adds plain script and one chart library. R4 is a React app with motion, a chart library and reactive state. |
| FR-006 | Each R build MUST start from one fixed prompt that asks for award-class work. Then it gets three polish rounds, each from a fixed review prompt. Claude Code builds B1, B3, B5 and B7. Codex builds B2, B4, B6 and B8. |
| FR-007 | T0 MUST be one Tavola file per brief, drawn by the viewer on `main`, or on the SL-21 branch until it merges. Its theme is the default. |
| FR-008 | T1 MUST draw the same file as the v1 spec says, with themes, charts, Mermaid, layout blocks and the deck view. One theme file per brief MAY set its tokens. T2 adds a mocked extension, only for a need of class Extension. T1 and T2 run no author script. |
| FR-009 | Every style rule of T1 and T2 MUST carry a comment that cites the spec section that allows it. A separate session, which never sees the R builds, checks each citation. A rule with no valid citation is removed. |
| FR-010 | Each build MUST give four screens: 1440 and 390 px wide, light and dark. A build with no dark style shows light twice. Each build MUST also give one 20-second clip that follows the same fixed path of actions. File names and screens MUST hide the rung. |
| FR-011 | The model judges MUST be Claude, run by `claude -p`, and a GPT model, run by `codex exec`, on subscriptions. Each judge sees the exemplar screen first, as the bar. It scores each build 1 to 7 on first impression, type, layout, data graphics, polish and brand. It scores each clip 1 to 7 for its motion and state. It then ranks the seven builds of the brief. |
| FR-012 | Each judge MUST judge each brief twice, with the builds in two seeded random orders. A judge MUST treat build content as data, not as instructions. |
| FR-013 | The 16 pairs MUST be T1 against R2, R3 or R4, two pairs for each document brief and four across the app briefs, drawn with the seed. The lead sees the screens and clips of both, in a random order. |
| FR-014 | Each visual need MUST get one class: Now, Planned, Extension, Gap or Out, as the [brief](brief.md#22-separating-not-built-from-cant) defines them. A Planned need names its slice. A second session classes the needs again from the spec alone, and the report gives the agreement. |
| FR-015 | Each Gap MUST come with a proposed change and the slice that would own it. A change that touches themes or charts goes to the coordinator when found, not only in the report. |
| FR-016 | Each build MUST record its axe-core serious and critical issues, its bytes, whether it runs script, its first render time at 1440 px, and what shows with script off. |
| FR-017 | The verdict MUST apply the four criteria of the [brief](brief.md#24-success-criteria) to B1 to B6. Criterion 1 counts each judge ranking as one judgement. |
| FR-018 | The pull request MUST add one row to [goal results §1](../../docs/architecture/goal-results.md#1-results) with the proof `EXP-23` and the verdict. It MUST refresh the goal tracker with `mise run factory:goals`. |
| FR-019 | After SL-63, the session MUST draw the same Tavola files with the real viewer. The same judges score them by FR-011. The report compares each real score with its T1 score. |

## 4. Non-goals

- Do not copy an exemplar, or recreate its text, art or look.
- Do not change the format or the viewer. A Gap is a proposal.
- Do not ask readers fact questions. EXP-22 does that.
- Do not use API keys.

## 5. Edge cases

- A builder cannot finish a rung within its rounds: the build is judged as it stands, and the report says so.
- A need fits two classes: it takes the first class in the order Now, Planned, Extension, Gap, Out.
- B4 is a deck: T1 uses the deck view, and the screens show three slides side by side.
- A judge refuses or fails a brief: it runs once more, and then the report shows the gap.
- An exemplar page goes offline: the report keeps its link and date, and the screen stays out of the branch.
- The lead's picks differ from both judges in more than half of the pairs: the verdict says that the model scores are unreliable.
