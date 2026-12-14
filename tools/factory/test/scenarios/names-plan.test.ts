import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { faultLines, namesRepo, runNames } from "./names-fixture.ts";

const PLAN = `# Plan: fixture

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| \`loadLexicon\` | Lexicon | None |
| \`loadZorble\` | Zorble | None |

## 6. Gates
`;

describe("Names check of a plan", () => {
  it("001/S-013 a Names row with a word that has no glossary row gives a fault", () => {
    const repo = namesRepo({ "features/001-fixture/plan.md": PLAN });
    const run = runNames(repo, ["--plan", "features/001-fixture/plan.md"]);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 1, lines.join("\n"));
    assert.ok(lines[0]?.includes("loadZorble"), lines[0]);
    assert.match(lines[0] ?? "", /zorble/i);
    assert.ok(!run.output.includes("loadLexicon"), run.output);
  });
});
