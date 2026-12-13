## Tavola rules for this command

These rules come first. Where they differ from the text below, they win.

- **Test map.** Write `test-map.json` in the feature folder: `{ "tests": [ { "scenario": "S-001", "layer": 5, "file": "conformance/browser/deck.spec.ts" } ] }`. Each scenario needs at least one entry in layer 3, 5 or 6. Unit tests (layers 1 and 2) never prove a scenario.
- **Order.** Phase 1 holds the red tests. Phase 2 holds the code. Phase 3 holds the checks. No code task comes before the red tests.
- **Test names.** Each scenario test name starts with its token, such as `001/S-004 deck view shows one section per slide`.
- **File lists.** Each task lists the files that it expects to change, after `Files:`. A hook warns when an agent edits a file outside the list.
- **Check.** Run `mise run factory:check`. A feature whose spec is `draft` passes before its tests exist.

