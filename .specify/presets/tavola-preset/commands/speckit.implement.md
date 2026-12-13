## Tavola rules for this command

These rules come first. Where they differ from the text below, they win.

- **Red tests first.** Before the first code task, a red commit must exist: the commit of the scenario tests, with the trailer `Factory-Step: red`. If it does not exist, stop and run `/speckit-factory-red`.
- **Scenario tests stay unchanged.** Never edit a file that `test-map.json` names. If a scenario test is wrong, stop and return to `/speckit-specify` to change the spec. A CI check fails a change to a scenario test with no change to its spec.
- **Scope.** Change only the files that each task lists. Add nothing that no scenario needs: no unused option, parameter, commented-out code or empty extension point.
- **Limits.** If one gate fails twice for the same reason, stop and report to the project lead.
- **Finish.** Run `/speckit-factory-verify` after the last task.

