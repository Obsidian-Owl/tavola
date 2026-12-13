import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Repo } from "./helpers.ts";

function changed(files: Record<string, string>): Repo {
  const repo = new Repo();
  repo.git("checkout", "-q", "-b", "work");
  return repo.write(files).commit("change");
}

describe("risk class", () => {
  it("rates docs as low, packages as medium and the core as high", () => {
    assert.match(
      run(["risk", "--base", "main"], changed({ "docs/a.md": "a" }).root).stdout,
      /^Risk class: low/,
    );
    assert.match(
      run(["risk", "--base", "main"], changed({ "packages/view/a.ts": "a" }).root).stdout,
      /^Risk class: medium/,
    );
    const high = run(
      ["risk", "--base", "main", "--json"],
      changed({ "packages/core/a.ts": "a", "docs/b.md": "b" }).root,
    );
    const parsed: unknown = JSON.parse(high.stdout);
    assert.deepEqual(parsed, {
      riskClass: "high",
      files: { high: ["packages/core/a.ts"], medium: [], low: ["docs/b.md"] },
    });
  });

  it("rates a file inside a folder whose name starts with a dot, as CODEOWNERS does", () => {
    assert.match(
      run(["risk", "--base", "main"], changed({ "packages/core/.hidden/a.ts": "a" }).root).stdout,
      /^Risk class: high/,
    );
    assert.match(
      run(["risk", "--base", "main"], changed({ "packages/view/.cache/a.ts": "a" }).root).stdout,
      /^Risk class: medium/,
    );
  });

  it("rates a head revision that is not checked out", () => {
    const repo = changed({ "packages/core/a.ts": "a" });
    const head = repo.git("rev-parse", "HEAD").trim();
    repo.git("checkout", "-q", "main");
    const result = run(["risk", "--base", "main", "--head", head], repo.root);
    assert.match(result.stdout, /^Risk class: high/);
  });

  it("refuses a base or head that git would read as an option", () => {
    const repo = changed({ "docs/a.md": "a" });
    assert.throws(() => run(["risk", "--base=--output=x"], repo.root), /not a valid revision/);
    assert.throws(
      () => run(["risk", "--base", "main", "--head=--output=x"], repo.root),
      /not a valid revision/,
    );
  });

  it("writes CODEOWNERS from the risk classes, then accepts it", () => {
    const repo = new Repo();
    assert.match(run(["check"], repo.root).stderr, /CODEOWNERS does not match the risk classes/);
    assert.equal(run(["codeowners", "--write"], repo.root).code, 0);
    const text = readFileSync(join(repo.root, ".github/CODEOWNERS"), "utf8");
    assert.match(text, /^\/packages\/\*\* @owner$/m);
    assert.match(text, /^\/packages\/core\/\*\* @owner$/m);
    assert.equal(run(["codeowners"], repo.root).stdout, text);
    assert.doesNotMatch(run(["check"], repo.root).stderr, /CODEOWNERS/);
  });
});
