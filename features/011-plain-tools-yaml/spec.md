# Spec: plain tools and YAML

> **Summary**
> - **What:** a harness checks that plain Markdown tools hide and keep Tavola comments. It also checks that generic YAML tools agree on Tavola values.
> - **Who:** the specification editor, who sets the draft 0.1 rules for ids, assets and Tavola YAML, and the project lead, who reviews this spec.
> - **Decision:** approve the six scenarios, the seven parser set-ups and the rule that makes a YAML case pass.

**Status:** draft. **Read next:** [brief](brief.md#1-problem), [EXP-02 and EXP-18](../../docs/architecture/experiments.md#1-product-experiments), [quality targets](../../docs/architecture/pins.md#11-quality-targets-for-v1).

## 1. Journey

```mermaid
journey
  accTitle: Plain tools and YAML experiment
  accDescr: The specification editor runs the harness, reads a verdict for each tool and each YAML reader, and takes each proposed fix to SL-08.
  title Plain tools and YAML experiment
  section Measure
    Run the harness on the sample files: 3: Specification editor
    Read a verdict for each tool and reader: 4: Specification editor
  section Decide
    Take each proposed fix to SL-08: 4: Specification editor
```

## 2. Scenarios

This slice is in the Experiment lane ([factory §2](../../docs/factory/README.md#2-lanes)). The report proves each scenario, so this spec stays draft.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The sample files of FR-001 | GitHub, GitLab, VS Code and Obsidian show each file | No heading id comment and no asset section text shows. This is the pins §11 target. | `report.md`: display |
| S-002 | The sample files, and a one-character edit in the body | VS Code, Obsidian, Prettier or mdformat saves the file | The id comments and the asset section keep every byte | `report.md`: save |
| S-003 | The heading `## Revenue <!-- id: revenue -->` and nine others of FR-004 | GitHub renders each one | Its anchor equals the Tavola slug of [format §7](../../docs/architecture/format.md#7-ids) | `report.md`: slugs |
| S-004 | The seven parser set-ups of FR-003 | Each one renders the sample files | The report lists each set-up that escapes raw HTML, and shows what it displays | `report.md`: escaped HTML |
| S-005 | The 200 canonical cases of FR-006 | js-yaml, PyYAML and go-yaml read each case | Each reader gives the expected values of FR-007 | `report.md`: YAML values |
| S-006 | The 200 canonical cases and 20 non-canonical inputs | The formatter of FR-009 runs twice | The second run changes no byte | `report.md`: format stability |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The sample set MUST hold five Tavola files. They hold headings with id comments, a rich block, a table, a deck and an asset section. Each file MUST follow the writer rules W01 to W21. |
| FR-002 | A tool hides a comment when its visible text and its accessible name hold none of the comment's characters. Each verdict MUST name the tool, its version and the view, such as a preview or a reading view. |
| FR-003 | The seven parser set-ups are GitHub, GitLab, the VS Code preview, the Obsidian reading view, Obsidian Live Preview, markdown-it and micromark. The last two use their defaults. |
| FR-004 | The slug set MUST hold ten headings: plain text, punctuation, non-ASCII, emphasis, code, a link, a trailing space before the comment, and three duplicates. |
| FR-005 | A save check MUST compare bytes outside the edited line. Prettier and mdformat MUST run with their defaults. The report MUST also list each other byte that they change. |
| FR-006 | A seeded generator MUST write the canonical cases from the front matter, chart and dataset schemas in `docs/spec/schemas/`. It MUST include each form of the [hazard table](../../docs/spec/tavola-grammar.md#8-tavola-yaml), dates, numbers, literal blocks and non-ASCII text. |
| FR-007 | The expected values of a case are its Tavola values: each value typed by its schema. A reader passes a case when its result, as JSON with typed values, equals the expected values. |
| FR-008 | Each reader MUST use its default safe load: `load` in js-yaml, `safe_load` in PyYAML, and `Unmarshal` into `any` in go-yaml. The report MUST give each version. |
| FR-009 | The formatter is a throw-away canonical writer on the harness branch. It writes W02, W12 and W21, and quotes each hazard form. |
| FR-010 | For each failed case, the report MUST give the reader, the value it gave and the writer rule that would fix it. |
| FR-011 | The merged change MUST set the SL-06 row to Done, with a link to this folder. |

## 4. Non-goals

- Do not build the Tavola YAML parser or the canonical writer. SL-09 builds the parser, and SL-12 builds the writer. The branch writer is throw-away.
- Do not change the writer rules, the hazard table or the id form. The report proposes each fix, and SL-08 decides.
- Do not test tools outside FR-003 and the save tools of S-002, such as Typora or Pandoc.

## 5. Edge cases

- A tool hides a comment in one view but shows it in another: the report gives a verdict for each view.
- Obsidian Live Preview shows a comment only on the cursor line: the report counts this as hidden, and says so.
- A reader gives a date object for a plain date: the case fails, and FR-010 names the fix.
- The GitHub slug differs from the Tavola slug for one heading only: the report gives that heading and both slugs.

## 6. Open questions

| Question | Answer |
|---|---|
| Q1. How does the harness reach GitLab, VS Code and Obsidian? | Answered 26 December 2026. The project lead chose the real apps on their computer. |
| Q2. What formatter does S-006 use? | Answered. S-006 uses the throw-away writer of FR-009. |

## 7. Read next

- The plan, `plan.md`, comes next: the design and the test strategy.
