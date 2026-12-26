# Quickstart: plain tools and YAML

> **Summary**
> - **What:** how to run the SL-06 harness in the cloud and on the project lead's computer, and what each run gives.
> - **Who:** the session that runs EXP-02 and EXP-18, and the project lead, who approves each app on their computer.
> - **Decision:** none. This file is a run guide.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [research](research.md#1-decisions).

## 1. Run in the cloud

1. Check out the branch `test/exp-02-18-plain-tools`.
2. In `bench/plain-tools`, run `pnpm install --frozen-lockfile` and `pip install --require-hashes -r requirements.txt`.
3. In `bench/plain-tools/read-go`, run `go build -o ../out/read-go .`. This step downloads the Go modules too.
4. Back in `bench/plain-tools`, run `node run.ts --out results-cloud.jsonl`.

Expected: one result line for each check of S-001 to S-006, except the app checks. It takes about five minutes.

## 2. Run on the project lead's computer

1. The lead connects a scratch folder, and the session copies the sample files into it.
2. For each of VS Code and Obsidian, the lead approves the app. The session opens each sample file and reads the view.
3. The session makes the one-character edit of S-002, saves, and copies the file back.
4. The session uploads the sample files to a private GitLab project and reads each file view. It also reads the `href` of each heading anchor in the slug file. It uses Claude's own browser, signed in to GitLab only, and opens no other site.
5. The session writes one result line for each check, with a screenshot, into `results-device.jsonl`. It crops each screenshot to the app window and checks it for personal data before the push.

Expected: a verdict for each app and view of FR-003, and a save verdict for VS Code and Obsidian.

## 3. Write the report

1. Run `node run.ts --report results-cloud.jsonl results-device.jsonl`.
2. Copy the output into `features/011-plain-tools-yaml/report.md`, and name the harness commit.
