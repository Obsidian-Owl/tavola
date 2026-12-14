# Tavola constitution

> **Summary**
> - **What:** the rules that each Spec Kit command and each agent obeys when it changes Tavola.
> - **Who:** AI agents in the factory flow, and the people who review their work.
> - **Decision:** a change that breaks an article stops. Only the project lead can approve an exception, in the plan's complexity ledger.

**Status:** current. **Read next:** [software factory](../../docs/factory/README.md), [guardrails](../../docs/factory/guardrails.md).

**Version:** 2.0.0. **Ratified:** 2026-12-12. **Last amended:** 2026-12-14.

## 1. How to use this constitution

Each article gives a rule and the gate that checks it. The rule's home is the linked section. This file does not copy the detail. `/speckit-plan` and `/speckit-analyze` check each article. A finding against an article is critical.

## 2. Articles

### Article 1. Tests prove features

End-to-end tests (layers 5 and 6) and integration tests (layer 3) prove each scenario. Unit tests guard against regressions only. Each scenario id has a test whose name holds its token.

Gate: `mise run factory:trace`. Home: [factory §5](../../docs/factory/README.md#5-proof-by-tests).

### Article 2. Red before green

The test author commits the scenario tests before any code. The commit has the trailer `Factory-Step: red`. The tests fail at that commit for the reason that the scenario states.

Gate: `mise run factory:red-first`. Home: [factory §5](../../docs/factory/README.md#5-proof-by-tests).

### Article 3. Separate duties

The implementer never edits a scenario test. To change a scenario test, change the spec first. Never skip a test.

Gate: `mise run factory:check`. Home: [factory §5](../../docs/factory/README.md#5-proof-by-tests).

### Article 4. Simplicity

Build for the scenarios in the spec, not for a future need. Aim for the appetite in the brief, and give a reason for each diff over it. Add no unused option, parameter, extension point or commented-out code.

Gate: the plan's gates table and the reviewers. Home: [guardrails §2](../../docs/factory/guardrails.md#2-guardrails-against-excess-complexity).

### Article 5. No needless abstraction

Use the framework directly. Keep one model for each concept. Each new dependency, package, service, interface, layer, option or flag needs a row in the complexity ledger with a scenario id.

Gate: the complexity ledger and `mise run knip`. Home: [guardrails §2.2](../../docs/factory/guardrails.md#22-trace-each-addition-plan-step).

### Article 6. Architecture as code

The CALM model `calm/tavola.arch.json` states each package and each allowed connection. Code follows the model. A change to the architecture changes the model and adds a decision record in the same pull request.

Gate: `mise run calm:validate` and `mise run factory:check`. Home: [factory §6](../../docs/factory/README.md#6-architecture-as-code).

### Article 7. Safety first

Tavola documents are untrusted input. Keep the safety rules of the format specification and the security rules of the engineering plan. Never weaken a control to pass a gate.

Gate: CodeQL, dependency review and the security reviewer. Home: [security §1](../../docs/architecture/security.md#1-trust-boundaries), [engineering §7](../../docs/architecture/engineering.md#7-ci-on-github-actions), [guardrails §3](../../docs/factory/guardrails.md#3-guardrail-matrix).

### Article 8. Plain language

Specs, plans, briefs and pull request bodies follow the docs standard: summary first, short sentences, active voice and Australian English. Each Mermaid diagram has a title and a description.

Gate: `tools/doccheck/run.sh` and `node tools/factory/src/cli.ts pr-body`. Home: [STANDARD](../../docs/STANDARD.md#2-the-four-plain-language-principles).

### Article 9. One fact, one place

Link to the home of a fact. Do not copy it. Never reuse or renumber a current id.

Gate: the reviewers. Home: [STANDARD §4](../../docs/STANDARD.md#4-one-fact-one-place).

### Article 10. Gates, not promises

A claim needs evidence: a command and its output. A gate that fails twice for the same reason stops the work, and the agent reports to the project lead.

Gate: `/speckit-factory-verify`. Home: [factory §3](../../docs/factory/README.md#3-steps-and-gates).

### Article 11. Names from the lexicon

Name each concept with its glossary term, in the case of the language. Use each verb only with the meaning of the verb lexicon. Choose public names in the plan, and add a glossary row before the code uses a new word.

Gate: the plan's Names table, `/speckit-analyze` and the `review-docs` agent. When SL-50 merges, `mise run factory:names` and the glossary check of the Names table join the gate. Home: [names](../../docs/factory/names.md#2-the-lexicon).

## 3. Changes to this constitution

Only the project lead changes this constitution, in a pull request in the high risk class. Each change increases the version: major for a removed or weakened article, minor for a new article, patch for wording.
