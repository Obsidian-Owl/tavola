## Summary

<!-- What changed, for whom, and the decision that the reader must make. Three lines at most. -->

**Risk class:** <!-- high, medium or low: run `node tools/factory/src/cli.ts risk --base origin/main` -->
**Lane and appetite:** <!-- Fix, Small, Feature or Experiment; changed lines against the appetite in brief.md -->
**Feature:** <!-- features/NNN-name, or "none" -->
**Review charter:** <!-- Light, Standard or Audit, from .claude/review/panel.md §1 -->

## What changed

<!-- A Mermaid diagram of the changed CALM nodes or files, with accTitle and accDescr. Then a short list. -->

```mermaid
flowchart LR
  accTitle: What changed
  accDescr: Replace this with one sentence that names each changed part.
  A["changed part"] --> B["part that it uses"]
```

## Evidence

<!-- One row for each scenario, from `mise run factory:trace`. Link the screenshots of the browser tests. -->

| Scenario | Test | Result |
|---|---|---|
| | | |

## Architecture

<!-- The CALM change and the decision records, or "none". -->

## Security

<!-- Tool findings, new dependencies and changed controls, or "none". -->

## Next step

<!-- What a person must do, or "none". -->
