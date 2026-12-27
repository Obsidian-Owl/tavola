# Report: mutation score trial

> **Summary**
> - **What:** the mutation score of `@tavola/core` for the `unit` set and the `all` set, on the 1,393 mutants of `packages/core/src/parse/`.
> - **Who:** the project lead, who sets a threshold from it.
> - **Decision:** the `all` set scores 78.8%, and about 84% without equivalent mutants. The `unit` set scores 39.9%, because most proof sits in other tests.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [pins §12.1](../../docs/architecture/pins.md#121-coverage-and-mutation-score).

## 1. Scores

Both runs used the `factory mutation` command at the code commit of this slice, on 27 December 2026. They ran in a cloud container with an Intel Xeon at 2.30 GHz, 4 cores and Node.js 26.15.0. Stryker 10.2.0 made 1,393 mutants in `packages/core/src/parse/`. The YAML code of `packages/core/src/yaml/` merged later, and these runs leave it out. No mutant was a compile or runtime error.

| File | Mutants | `unit` set | `all` set |
|---|---|---|---|
| All files | 1,393 | 39.9% | 78.8% |
| `build-tree.ts` | 484 | 36.8% | 78.5% |
| `byte-map.ts` | 80 | 62.5% | 85.0% |
| `decode-utf8.ts` | 144 | 73.6% | 77.1% |
| `find-alerts.ts` | 118 | 70.3% | 79.7% |
| `find-version.ts` | 45 | 0.0% | 53.3% |
| `parse.ts` | 140 | 43.6% | 81.4% |
| `prepare-lists.ts` | 228 | 10.5% | 85.1% |
| `report.ts` | 8 | 25.0% | 100.0% |
| `split-regions.ts` | 134 | 32.8% | 69.4% |
| `tree-node.ts` | 12 | 66.7% | 91.7% |

In the `unit` set, 331 mutants had no coverage: no unit test ran their code. In the `all` set, every mutant ran, and 296 survived.

## 2. Run times

| Set | Runner | Wall time | CPU time |
|---|---|---|---|
| `unit` | Vitest, coverage per test | 2 minutes 29 seconds | 9 minutes |
| `all` | Command runner, every test for each mutant | 18 minutes 29 seconds | 63 minutes |

The `all` set costs about 0.8 seconds of wall time for each mutant on 4 cores. A pull request that changes `build-tree.ts` alone would take about 6.5 minutes. A change to every core file would take about 18.5 minutes, over the 10 minute budget of [pins §9](../../docs/architecture/pins.md#9-time-budgets).

## 3. Survivors

These counts are the 296 survivors of the `all` set, by the Stryker mutator.

| Mutator | Survivors |
|---|---|
| Condition set to `true` or `false` | 82 |
| String set to empty | 59 |
| `===` swapped with `!==` | 36 |
| Regular expression changed | 27 |
| Optional chain made plain | 20 |
| Other kinds | 72 |

A random sample of 20 survivors, with seed 57, gave 6 equivalent mutants and 14 real gaps. An equivalent mutant changes no behaviour, such as `?.` on a value that is never undefined. So about 30% of the survivors are equivalent, and the real score is about 84%.

The sample and the full run show these real gaps:

- `find-version.ts`: in the full run, 18 changes to the version line pattern survive. No test tries a leading zero, a quote mismatch or extra spaces.
- `decode-utf8.ts`: `&&` to `||` in the range check for lead bytes F1 to F3 survives. No test tries a lead byte from F5 to FF.
- `byte-map.ts`: a sign change in the column of a character past U+FFFF survives.
- `split-regions.ts`: the CRLF check and the `...` closer of YAML front matter can change, and no test fails.

## 4. Threshold proposal

The `unit` set is not a fair measure of the core. The conformance cases and the scenario tests hold most of its proof. A `unit` threshold would reward copies of those tests as unit tests.

The proposal has three parts:

1. Read the ENG-10 targets of [pins §12.1](../../docs/architecture/pins.md#121-coverage-and-mutation-score) on the `all` set. Keep 80% at M2 and 85% at M5. Today the parser code of `packages/core/src/parse/` is 1.2 points short of the M2 target.
2. Keep the score report-only, as ENG-10 states. This proposal adds that M2 is the earliest point to make it block. A later slice can add a check that a pull request lowers the score by no more than 1 point.
3. Move the CI job to the `all` set on the changed files, with a cap of 700 mutants. Over the cap, it runs the `unit` set and says so.

The project lead chose all three parts on 27 December 2026, as [U53](../../docs/architecture/decision-register.md#owner-decisions-u). The CI job now runs the `all` set with a cap of 700 mutants.
