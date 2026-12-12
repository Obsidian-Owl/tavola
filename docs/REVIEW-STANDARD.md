# Review standard

> **Summary**
> - **What:** the rules for any review of code, docs, designs or specs, by people or AI agents.
> - **Who:** approvers, coordinators, reviewers and fixers, human or AI.
> - **Decision:** cap every review loop. Close on exit criteria set before round 1, or the approver closes at a cap. Never wait for "zero findings".

**Status:** current. **Read next:** [documentation standard](STANDARD.md#8-checks), [glossary](glossary.md#1-how-to-use-this-glossary).

## 1. Principles

| # | Principle | Reason |
|---|---|---|
| P1 | Freeze the yardstick. | A standard that changes during a review makes old work fail. |
| P2 | Give evidence for each finding. | A finding with no quote, test or rule is an opinion. |
| P3 | Grade by consequence, not by taste. | Two reviewers must give one defect the same grade. |
| P4 | Reviewers find. Approvers decide. | A fix must not make a design decision. |
| P5 | Check each fix. | 15% to 24% of fixes in large systems were wrong. In one AI review, one finding in five came from a fix. |
| P6 | Cap every loop. Stop on evidence, not on zero. | Each review reads a sample. On a large scope, a fresh reviewer usually finds more. |
| P7 | Let scripts check what scripts can check. | A script checks every line each time. A reviewer checks a sample. |

## 2. Profiles

The coordinator proposes a profile in the charter, and the approver accepts it.

| Profile | Use for | Reviewers | Caps | Exit (§9.2) |
|---|---|---|---|---|
| Light | One change, such as a pull request | 1 or 2 | 1 full round. 2 delta reviews. | Route A with criteria 1 to 4, or Route B |
| Standard | A large change, a design or a doc set | 2 to 5, with different lenses | 3 full rounds. 2 delta reviews after each full round. | Route A with criteria 1 to 5, or Route B |
| Audit | Security, safety, a release or a contract | 3 or more, with different methods, plus a verifier. At least one pair shares a part and a lens (§10.2). | 3 full rounds. 2 delta reviews after each full round. | Route A with criteria 1 to 5, or Route B |

The caps are maximums. A charter can lower a cap, but not raise it.

### 2.1 Sections that each profile uses

Each profile uses §3, §6, §7 and §8. Each profile uses §11 when an AI reviews.

| Section | Light | Standard | Audit |
|---|---|---|---|
| §5.1 Charter | Short form in the change description | Full | Full |
| §5.4 Fixed sample | No | Yes | Yes |
| §9.3 Circuit breakers | No | Yes | Yes |
| §10 Measures | No | Yes | Yes |
| §10.2 Defects left | No | Optional | Yes, for criterion 5a |
| §12 Records | Exit statement only | Full | Full |

### 2.2 Roles in a pull request

[Factory §9](factory/README.md#9-reviews) tailors these roles. In a pull request, the author is the fixer. The reviewer who approves is the coordinator and the verifier. The maintainer who approves the merge is the approver. These rules apply:
- The approver is never the author. When the author is the only maintainer, a second maintainer acts as approver.
- With one reviewer, that reviewer's grade is final. The second limit in §3 does not apply.
- With two reviewers, the coordinator can change the other reviewer's grade only when that reviewer agrees. When they do not agree, the approver decides.

## 3. Roles

| Role | Does | Does not |
|---|---|---|
| Approver | Approves the charter and its changes. Decides design questions. Accepts risks and the exit. | Change the yardstick during the review. |
| Coordinator | Writes the charter. Merges, regrades and triages findings. Tracks the measures. Runs the exit check. | Fix findings that they triaged in the same round. |
| Reviewer | Finds defects against the charter and reports them. | Fix, change the standard or decide design. |
| Fixer | Changes the work for accepted findings only. | Decide design. Review their own fix. |
| Verifier | Tries to refute findings. Settles questions about possible blocking defects. Reviews each fix diff. | Add new scope. |

One person or agent can hold more than one role, with three limits:
- A fixer never verifies their own fix.
- A reviewer never sets the final grade of their own finding.
- A coordinator never fixes a finding that they triaged in the same round.

## 4. Flow

```mermaid
flowchart TD
  accTitle: Review flow from charter to exit
  accDescr: The charter and automated checks come first. Each round finds, verifies, triages and fixes. Each fix gets a delta review. The exit check closes by Route A, starts another round, or sends the review to the approver for Route B.
  C[Charter: scope, profile, yardstick, caps, exit] --> A[Automated checks pass]
  A --> R[Full review round]
  R --> V[Verify: refute weak findings and settle questions]
  V --> T[Triage: grade and disposition]
  T -->|design question| O[Approver decides]
  T -->|accepted| F[Fix]
  O --> F
  F --> D[Delta review of the fix diff]
  D --> E{Exit check}
  E -->|Route A criteria hold| X[Close and record]
  E -->|new defects, under the delta cap| T
  E -->|other cases, under the round cap| R
  E -->|round cap, last delta cap or plateau| B[Approver closes by Route B]
  B --> X
```

## 5. Before the review

### 5.1 The charter

The coordinator writes a charter. The approver approves it before round 1.

| Field | Content |
|---|---|
| Scope | The files, commits or artefacts under review, and what is out of scope |
| Baseline | The revision that round 1 reviews |
| Profile | Light, standard or audit (§2) |
| Yardstick | The standard, rules and automated checks, each pinned to a version |
| Settled decisions | Decisions that the review must not reopen without new evidence |
| Known nits | Accepted style points that reviewers do not report |
| Method | Full read, fixed sample or fixed question set, and the lens of each reviewer |
| Size unit | Lines of code, words, pages or diagram elements, for size limits and yield |
| Severity rubric | §7, or a named variant |
| Caps | Full rounds and delta reviews, at or below the profile maximums |
| Exit limits | The limit for criterion 5a or 5b (§9.2), and the circuit-breaker thresholds (§9.3) |
| Decision deadline | How long the approver has to answer a design question. The default is 5 business days. |

### 5.2 Entry criteria

- Automated checks pass on the baseline.
- The work is complete enough to review. Mark each draft part and each known gap.
- Each reviewer gets a part that they can read in full in one session.
  - For code, review at most about 400 lines a session, at about 200 to 500 lines an hour.
  - For docs and designs, the charter sets the size of one session.
  - For AI reviewers, keep each part well inside the model's effective context.

### 5.3 Freeze the yardstick

- Do not change the standard, the rules, the checks or the budgets while the review is open.
- Put each proposed change in a queue.
- Apply the queue after the review closes, as a separate change with its own review.

### 5.4 Fix the sample

- Use the same sample or question set in each full round. A count that falls then means better work, not an easier sample.
- Add the fix diffs to each later round.
- Sample by risk: read every high-risk part in full, and sample the rest.

### 5.5 Change the charter

- Only the approver can change the charter during the review, except the yardstick (§5.3). The log records each change and its reason.
- A change to the method restarts the measures, but not the caps.
- Rounds carry over when the review restarts or the approver changes the scope. The approver can reset the count once in a review, with a recorded reason.
- The approver approves each addition to the settled decisions or the known nits.

## 6. Findings

### 6.1 Fields

| Field | Required | Content |
|---|---|---|
| Id | Yes | A stable id, such as `R2-V3-07` (round, reviewer, number) |
| Revision | Yes | The revision that the reviewer read. Round 1 reads the baseline. Later rounds and delta reviews read the current head. |
| Location | Yes | File and line, or an element or section id, at that revision |
| Type | Yes | Defect, question or suggestion |
| Expectation | For a defect | The rule, requirement or fact that the work breaks, with its source |
| Evidence | Yes | An exact quote, a screenshot region, a failed test, command output or steps to repeat it. For a gap, the location where the item should be and the rule that needs it. |
| Consequence | For a defect | What goes wrong, and for whom |
| Basis | For a defect | Rule, test or judgement |
| Origin | For a defect | Baseline, or the id of the fix that wrote the text |
| Severity | For a defect | Blocking, should or nit (§7) |
| Confidence | Yes | High, medium or low |
| Fix | No | The smallest change that removes the defect |

### 6.2 Acceptance tests

The coordinator applies these tests to each finding.

| Test | If the finding fails the test |
|---|---|
| The evidence is exact and is at the stated location in the stated revision. | Reject it. |
| It cites a rule or shows a real consequence. | Make it a suggestion. |
| The reviewer confirmed the defect. | Make it a question. A question about a possible blocking defect goes to the verifier first. |
| It reopens a settled decision with no new evidence. | Reject it, and cite the decision. |
| It is in scope. | Move it to the backlog. |
| It is new. | If the earlier finding is open or deferred, merge into it. If it is closed, reopen it and record a regression. If it was rejected or risk-accepted, reject the repeat and cite the earlier id, unless the repeat has new evidence. |

### 6.3 Questions and suggestions

- The fixer or the approver answers each question before the exit.
- The verifier confirms or refutes each question about a possible blocking defect before triage. A confirmed question becomes a defect.
- Suggestions never block the exit. The fixer accepts or declines each one.

## 7. Severity

| Severity | Test | Examples | Effect on the exit |
|---|---|---|---|
| Blocking | A user or reader who trusts the work gets a wrong, unsafe or broken result. | A security hole. Data loss. Two must-rules that contradict. A failed build or test. A wrong value in a contract. | Fix it, or the approver accepts the risk in writing. |
| Should | A careful reader can still get it right, but the work is incomplete or unclear. | A missed edge case. A term with a plausible wrong meaning. No test for a risky path. | Fix it, or defer it with a record. |
| Nit | A preference about style, words or order. No reader gets a wrong result. | Word choice. Section order. Name style. | It never blocks. Batch it with a later change, or drop it. |

Grade with these rules:
- Grade the consequence, not the effort to fix.
- When you are not sure between two grades, take the lower grade and give the reason.
- Audit rule: when you are not sure between blocking and should, send the finding to the verifier. When the verifier cannot settle it, take the higher grade.
- The reviewer's grade is a proposal. The coordinator sets the final grade with this rubric.
- When two reviewers grade one defect differently, the coordinator records one grade and the reason.
- A style rule gives a should finding only when readers can misread the text.

## 8. Triage and fixes

### 8.1 Dispositions

```mermaid
stateDiagram-v2
  accTitle: Lifecycle of a finding
  accDescr: The coordinator rejects, merges or accepts each new finding. An accepted finding goes to a fix, a deferral, a risk acceptance or a design decision. A fix closes after a delta review passes. A regression reopens it.
  [*] --> New
  New --> Rejected: fails acceptance test
  New --> Merged: duplicate of an open or deferred finding
  New --> Accepted: passes
  Accepted --> Decide: design question
  Decide --> Accepted: approver decides
  Decide --> Deferred: deadline passes, should or nit only
  Accepted --> Deferred: defer
  Accepted --> RiskAccepted: approver accepts risk in writing
  Accepted --> Fixed: fix made
  Fixed --> Accepted: design question, or delta review fails
  Fixed --> Closed: delta review passes
  Closed --> Accepted: reopened as a regression
  Rejected --> [*]
  Merged --> [*]
  Deferred --> [*]
  RiskAccepted --> [*]
  Closed --> [*]
```

| Disposition | Meaning | Record |
|---|---|---|
| Fix | The fixer changes the work. | The finding id in the change |
| Defer | The defect is real, but the fix waits. | An issue with an assignee and a target |
| Accept risk | The approver keeps a blocking defect open on purpose. | The approver's written reason and name |
| Reject | The finding fails an acceptance test. | The reason, and the test that failed |
| Decide | A design choice must come first. | The question, with options, to the approver |
| Merge | The finding duplicates an open or deferred finding. | The id it merges into |

### 8.2 Design questions

- The fixer never makes a design decision. When a fix needs one, the fixer returns the finding to the coordinator.
- The coordinator writes the question with its options and their costs.
- The approver answers by the decision deadline. The coordinator records the decision and adds it to the settled decisions.
- When the deadline passes, the coordinator defers a should or nit finding and assigns it to the approver.
- A blocking finding stays open when the deadline passes. The review then goes to Route B at a cap.

### 8.3 Fix rules

- Fix only accepted findings. Name the finding ids in each change.
- Make the smallest change that removes the defect. Do not rewrite nearby text.
- Change each fact at its home. Update or remove its copies in the same change.
- Give each file or fact one fixer in a round. Hand other changes to that fixer.
- Run the automated checks before you hand the fix back.
- A verifier, not the fixer, reviews each fix diff against the finding and the yardstick.
- When a later finding cites text that a fix wrote, set its origin to that fix.

## 9. Rounds and exit

### 9.1 Round types

| Round | Reads | When | Counts toward |
|---|---|---|---|
| Full | The full scope, or the fixed sample, plus earlier fix diffs | Round 1, and later rounds | The round cap |
| Delta | Each fix diff and the text next to it | After each batch of fixes | The delta cap |
| Confirmation | The same fixed sample or question set as round 1 | Once, as the last full round, for criterion 5a or 5b | The round cap |

When a confirmation round finds new defects, the normal exit check follows. A review runs one confirmation round at most.

### 9.2 Exit routes

**Route A: the review meets its criteria.** The review closes when the criteria of its profile hold:

1. No blocking finding is open or deferred, unless the approver accepted its risk in writing.
2. Each finding of any type has a final disposition. Each defect is closed, deferred, risk-accepted, rejected or merged. Each question has an answer.
3. The last delta review found no new blocking finding.
4. The automated checks pass.
5. One of these holds (standard and audit profiles):
   - **5a.** The upper bound of the estimate of defects left (§10.2) is under the limit in the charter. Calculate it with the Chapman method from one pair of reviewers. The audit profile uses 5a.
   - **5b.** The last full round found fewer new blocking and should defects than the limit in the charter. Measure it per size unit of the text that the round read, such as 1 for each 10,000 words.

**Route B: the approver closes the review at a cap.** Route B is open to each profile when one of these is true:
- the review reached its round cap;
- the review reached a delta cap after the last full round;
- the plateau circuit breaker tripped (§9.3).

To close by Route B, the approver signs a list of the open findings. Each open blocking finding gets the "accept risk" disposition with a written reason. The approver defers the other open findings. The review then closes.

Never make "zero findings from every reviewer" an exit criterion. Human peer reviews find about 60% of defects in one pass, and AI reviewers find different defects in each run.

### 9.3 Circuit breakers

The coordinator checks these signals after each full round. When one trips, stop the loop and correct the process first. The charter can change the thresholds.

| Signal | Trips when | Action |
|---|---|---|
| Regressions | More than 25% of the defects in a full round have a fix as their origin | Tighten the fix rules. Add delta reviews within the cap. |
| Yardstick change | The standard, rules or checks changed during the review | Revert the change to the queue. |
| Plateau | The should count of full round k is within 20% of round k−1, with no open blocking finding | The approver may close by Route B now. |
| Judgement calls | More than 60% of the defects in a full round have the basis "judgement" | Regrade each one with the rubric. |
| Repeats | More than 15% of findings repeat earlier findings | Propose them as settled decisions or known nits. The approver approves (§5.5). |
| Back and forth | Fixes change the same text back and forth twice | The approver decides. Add the result to the settled decisions. |

Compute the regression share on full rounds only. Delta reviews read fix text by design.

## 10. Measures

### 10.1 Per full round

| Measure | Formula |
|---|---|
| Precision | Accepted findings ÷ all findings |
| Regression rate | Defects with a fix as origin ÷ all defects |
| Repeat rate | Repeated findings ÷ all findings |
| Judgement share | Defects with the basis "judgement" ÷ all defects |
| Yield (criterion 5b) | New blocking and should defects ÷ size read |
| Grade agreement | Defects with one grade ÷ defects found by two reviewers |
| Defects left (criterion 5a) | Capture-recapture estimate (§10.2) |

### 10.2 Estimate the defects left

Capture-recapture estimates the total number of defects from the overlap between reviewers.

Set up the reviewers:
- Give two or more reviewers the same part with the same lens. Each works alone.
- Use different methods, prompts or models. Reviewers with the same method share blind spots, and the estimate is then too low.
- Reviewers with different lenses or different parts look for different defects. Do not pair them for an estimate.

With two reviewers A and B:
1. Count the defects that A found (n1), that B found (n2) and that both found (m).
2. Calculate the Chapman estimate: N = (n1 + 1)(n2 + 1) ÷ (m + 1) − 1.
3. Calculate the variance: V = (n1 + 1)(n2 + 1)(n1 − m)(n2 − m) ÷ ((m + 1)²(m + 2)).
4. Calculate the upper bound: N + 2√V.
5. Calculate the defects left: upper bound − (n1 + n2 − m).

With k reviewers, where k is 3 or more, the first-order jackknife (model Mh) gives a cross-check:
1. Count the distinct defects found (S), and the defects that exactly one reviewer found (f1).
2. Calculate the estimate: N = S + f1 × (k − 1) ÷ k.
3. When it is higher than the Chapman upper bound, report both in the exit statement. Criterion 5a uses the Chapman upper bound.

Use the estimate with care:
- It covers only the part that the reviewers read. Scale it to the full scope, or state that limit in the exit statement.
- With few reviewers or a small overlap, the range is wide. Compare the upper bound, not N, with the limit.

## 11. AI reviewers

| Rule | Reason |
|---|---|
| Fix the brief, the model and the settings for the whole review. Record their versions. | Results then compare across rounds. |
| State that "no findings" is a valid result. Do not tell the reviewer to "look hard" or to fill a quota. | Models report defects when the prompt expects them. |
| Ask for a list ranked by severity, with a confidence for each finding. Do not set a fixed count. | A count invites filler. |
| Require exact evidence for each finding. Check each quote with a script against the stated revision. | It removes invented or misplaced evidence. |
| Give each reviewer a part it can read in full. | Accuracy falls as the input gets longer. |
| Give each reviewer the settled decisions and the known nits. | A fresh agent has no memory of earlier rounds. |
| Treat one run as one sample. For high stakes, run two or more independent passes. | Output changes between identical runs, even at temperature 0. |
| Use different lenses, prompts or models, and real tools where they apply. | Identical reviewers share blind spots. |
| Have a separate agent try to refute each finding before triage. | It removes weak findings before they cost a fix. |
| Never let the agent that wrote a fix review that fix. | Models often fail to correct their own work with no outside feedback. |

## 12. Records

Keep one review log. It holds the charter and its changes, and the reviewers, findings, dispositions and measures of each round. It also holds the approver's decisions and risk acceptances, and the exit statement.

Exit statement:

```text
Review:          <name>           Profile: <light | standard | audit>
Baseline:        <revision>       Final:   <revision>
Rounds:          <n> of <cap>     Delta reviews: <n>
Open blocking:   <n>  (risk accepted: <ids>)
Should:          <n> closed, <n> deferred (links), <n> rejected
Questions:       <n> answered
Last delta:      <result>
Exit:            Route A (criteria 1-4 | 1-5a | 1-5b) | Route B (round cap | delta cap | plateau)
Value:           <value> against limit <limit>, or none
Accepted by:     <approver>, <date>
```

## 13. Sources

- **Reviews:** [Fagan, Design and code inspections (1976)](https://doi.org/10.1147/sj.153.0182), [IEEE 1028-2008, Software Reviews and Audits](https://standards.ieee.org/ieee/1028/4402/), [Google engineering practices: comments](https://google.github.io/eng-practices/review/reviewer/comments.html), [Conventional Comments](https://conventionalcomments.org/).
- **Review yield and rates:** [Boehm and Basili, Software Defect Reduction Top 10 (2001)](https://umiacs.umd.edu/node/12156), [Kemerer and Paulk (IEEE TSE, 2009)](https://dblp.org/rec/journals/tse/KemererP09), [SmartBear, code review](https://smartbear.com/learn/code-review/what-is-code-review/).
- **Wrong fixes:** [Yin et al., How Do Fixes Become Bugs? (2011)](https://doi.org/10.1145/2025113.2025121).
- **Capture-recapture:** [Eick et al. (ICSE 1992)](https://doi.org/10.1145/143062.143090), [Briand et al. (2000)](https://publica.fraunhofer.de/handle/publica/197040), [Petersson et al. (JSS, 2004)](https://dblp.uni-trier.de/rec/journals/jss/PeterssonTRW04.html).
- **AI review variance and bias:** [Zeng et al., SWR-Bench (2025)](https://arxiv.org/html/2509.01494v1), [Atil et al. (2024)](https://arxiv.org/abs/2408.04667), [Jin and Chen (2025)](https://arxiv.org/abs/2508.12358), [Sharma et al., sycophancy (ICLR 2024)](https://arxiv.org/abs/2310.13548).
- **AI self-correction:** [Huang et al. (ICLR 2024)](https://arxiv.org/abs/2310.01798).
- **AI context:** [Liu et al., Lost in the Middle (2024)](https://aclanthology.org/2024.tacl-1.9/), [Hsieh et al., RULER (2024)](https://arxiv.org/abs/2404.06654), [Chroma, Context Rot (2025)](https://research.trychroma.com/context-rot).
