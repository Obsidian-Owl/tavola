# Plan: plain tools and YAML

> **Summary**
> - **What:** a throw-away harness on an experiment branch renders, saves and reads the sample files, and writes `report.md` for EXP-02 and EXP-18.
> - **Who:** the session that runs the experiment, and the project lead who reviews this plan.
> - **Decision:** run every tool that runs headless in the cloud container. Check the desktop apps and GitLab on the project lead's computer.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-in-the-cloud).

## 1. Approach

The harness lives in `bench/plain-tools/` on the branch `test/exp-02-18-plain-tools`, which never merges. It has two halves.

The Markdown half holds the sample files of FR-001 and the slug set of FR-004. It renders them through GitHub, markdown-it and micromark, then reads the visible text in headless Chromium (FR-002). It formats them with Prettier and mdformat, and compares the bytes (FR-005). The session checks VS Code, Obsidian and GitLab on the project lead's computer, by [quickstart §2](quickstart.md#2-run-on-the-project-leads-computer).

The YAML half builds the 200 canonical cases of FR-006 with a seed. Three small readers, in Node.js, Python and Go, load each case and print typed JSON (FR-007, FR-008). A throw-away canonical writer formats each case twice (FR-009). The session writes `report.md` from the results. It merges the report, the roadmap rows, the open items O35 to O38 and the traceability status.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts of the plain tools harness
  accDescr: The sample files go to the renderers, the formatters and the apps on the lead's computer. The case builder feeds three YAML readers and the writer. Every part writes results that the report reads.
  S["Sample files"] --> R["GitHub, markdown-it, micromark"]
  S --> F["Prettier, mdformat"]
  S --> A["VS Code, Obsidian, GitLab"]
  C["Case builder"] --> Y["js-yaml, PyYAML, go-yaml"]
  C --> W["Canonical writer"]
  R --> O["results, then report.md"]
  F --> O
  A --> O
  Y --> O
  W --> O
```

| Item | Value |
|---|---|
| CALM change | None. The harness is not a product node, and it never merges. |
| Decision records | None. The report proposes fixes, and SL-08 decides them. |
| Impact | No CALM node. Merged paths: `features/011-plain-tools-yaml/`, `docs/architecture/delivery-roadmap.md`, `docs/architecture/open-items.md`, `docs/architecture/traceability.md`, `docs/glossary.md`, `docs/README.md`. |

## 3. Test strategy

The Experiment lane proves each scenario with a section of the report ([factory §2](../../docs/factory/README.md#2-lanes)). The harness has no unit tests, because the session throws it away.

| Scenario | Proof | Source on the branch |
|---|---|---|
| S-001 | `report.md`: display | `render.ts`, `visible-text.ts`, and the app checks of quickstart §2 |
| S-002 | `report.md`: save | `format.ts`, and the app checks of quickstart §2 |
| S-003 | `report.md`: slugs | `slugs.ts` |
| S-004 | `report.md`: escaped HTML | `render.ts`, `visible-text.ts` |
| S-005 | `report.md`: YAML values | `cases.ts`, `read-js.ts`, `read_py.py`, `read-go/main.go` |
| S-006 | `report.md`: format stability | `canonical-writer.ts` |

## 4. Complexity ledger

All rows sit on the experiment branch. None reaches `main`.

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Prettier 3.10.3 and mdformat 1.0.0 | S-002: the formatters that EXP-02 names | None. They are the subject. |
| markdown-it 15.1.1, micromark 4.0.3 and micromark-extension-gfm 3.0.0 | S-001, S-004: two of the seven parser set-ups | None. FR-003 names them. |
| github-slugger 2.0.0 | S-003: the Tavola slug ([pins §6](../../docs/architecture/pins.md#6-libraries)) | A copy of the algorithm. It could drift from the pin. |
| js-yaml 5.6.1, PyYAML 6.0.5 and go-yaml v4.0.0 | S-005: the readers that EXP-18 names | None. They are the subject. |
| `yaml` 2.9.1 | S-006: the writer reads the source text of each plain scalar | A regex reader. It would miss block scalars. |
| Playwright 1.66.0 | S-001, S-004: the visible text and the accessible names | Text from the HTML string. It misses CSS that hides text. |

## 5. Names

The harness code never merges, so these names are not public. They still follow [names §3](../../docs/factory/names.md#3-the-verb-lexicon).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `renderWithGitHub`, `renderWithMarkdownIt`, `renderWithMicromark` | None | None |
| `findVisibleComments` | Heading id comment, asset section | None |
| `buildCases` | None: a case is not a glossary term | `buildTestFile` in SL-04, on its branch only |
| `loadWithJsYaml`, `load_with_pyyaml`, `loadWithGoYaml` | Tavola YAML | None |
| `renderCanonicalYaml` | Canonical writer | None. SL-12 owns the real writer. |
| `renderReport` | None | `renderReport` in SL-04, on its branch only |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One folder and no package. `run.ts` has two flags, `--out` and `--report` (T010), and no other options. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Each check calls its tool directly. One result row model ([research](research.md#1-decisions), row "Results"). |
| Appetite: changed lines of code merged to `main` | Zero. Only docs merge: `features/`, two roadmap rows, four open items, one traceability cell and three counts. The appetite leaves docs out. |

## 7. Read next

- `tasks.md` comes next: `/speckit-tasks`.
