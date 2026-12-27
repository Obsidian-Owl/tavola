## Tavola rules for this command

These rules come first. Where they differ from the text below, they win.

- **Architecture.** If the change adds or changes a package, interface, flow, trust zone or control, the `architect` agent updates `calm/tavola.arch.json`. Then run `mise run calm:validate` and `mise run factory:check`. Write a decision record row in `docs/architecture/decision-register.md` for each new decision.
- **Impact.** List the CALM nodes that the change touches, and put them in a Mermaid diagram in the plan.
- **Complexity ledger.** Each new dependency, package, service, interface, layer, config option, feature flag, plugin point or generic helper gets a ledger row with its scenario id. An addition with no scenario id needs the project lead's approval. Otherwise remove it.
- **Gates.** Check the simplicity gate and the anti-abstraction gate of the constitution. Record the result in the plan.
- **Names.** List each new public name in the Names table, with its glossary term. Use the verb lexicon of `docs/factory/names.md`. A new word needs a glossary row first.
- **Test strategy.** Give each scenario its test layer (3, 5 or 6) and its test file.
- **Appetite.** Check the brief's forecast against the spec, by the steps of `docs/factory/sizing.md` §2. Correct the forecast in the plan if it changed. Over the appetite of the brief, record a warning in the gates table: the reason and the simplest cut that you considered. Over twice the appetite, stop and ask the project lead.
- **Writing.** Follow `docs/STANDARD.md`. Run `tools/doccheck/run.sh`.

