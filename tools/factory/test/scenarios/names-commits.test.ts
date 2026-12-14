import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { faultLines, namesRepo, runNames } from "./names-fixture.ts";

describe("name checks on commit subjects", () => {
  it("001/S-007 a commit subject that breaks Conventional Commits gives a fault", () => {
    const repo = namesRepo();
    const base = repo.git("rev-parse", "HEAD").trim();
    repo.write({ "src/one.ts": "export const ONE = 1;\n" }).commit("Added stuff");
    repo
      .write({ "src/two.ts": "export const TWO = 2;\n" })
      .commit("fix(factory): drop the empty row");
    const run = runNames(repo, ["--commits", "--base", base]);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 1, lines.join("\n"));
    assert.ok(lines[0]?.includes("Added stuff"), lines[0]);
    assert.match(lines[0] ?? "", /names §5\.3/);
    assert.ok(!run.output.includes("drop the empty row"), run.output);
  });
});
