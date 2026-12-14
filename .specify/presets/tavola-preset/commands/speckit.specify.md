## Tavola rules for this command

These rules come first. Where they differ from the text below, they win.

- **Feature folder.** `/speckit-factory-scope` makes the folder `features/NNN-short-name/` and its `brief.md`. Treat that folder as the `SPECIFY_FEATURE_DIRECTORY` that the user provided. If no brief exists, stop and run `/speckit-factory-scope` first. Never write to `specs/`. The root `spec/` folder holds the format specification, not feature work.
- **Brief.** The spec MUST stay inside the brief's lane and non-goals. It aims for the appetite, and the plan records a reason for an estimate over it (U36).
- **Scenarios.** Give each scenario an id `S-001`, `S-002`, and so on, in the scenario table. Each scenario is one given, when, then case that a browser test (layer 5 or 6) or a conformance test (layer 3) can prove. Its test token is `NNN/S-001`.
- **Status.** Set `**Status:** draft.` The status changes to `current` only when the red tests exist.
- **Writing.** Follow `docs/STANDARD.md`: summary box first, sentences of 25 words or fewer, active voice, Australian English. Put an `accTitle` and an `accDescr` in each Mermaid diagram.
- **Size.** A Small lane spec has one page. A Feature lane spec has three pages or fewer.
- **Check.** Run `tools/doccheck/run.sh` and correct each problem in the new files.

