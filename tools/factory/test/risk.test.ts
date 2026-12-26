import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture } from "./fixture.ts";
import { REPO_ROOT } from "./scenarios/names-fixture.ts";

function changed(files: Record<string, string>): Fixture {
  const fixture = new Fixture();
  fixture.git("checkout", "-q", "-b", "work");
  return fixture.write(files).commit("change");
}

describe("risk class", () => {
  it("rates each harness settings file as high with the repository config (R1-SEC-04)", () => {
    const config: object = JSON.parse(
      readFileSync(join(REPO_ROOT, "tools/factory/factory.config.json"), "utf8"),
    );
    const files = [
      "opencode.json",
      "opencode.jsonc",
      ".mcp.json",
      ".agents/hooks.json",
      ".agents/environment.json",
      ".agents/skills.json",
      ".agents/bootstrap-cloud.sh",
    ];
    for (const file of files) {
      const fixture = new Fixture({}, config);
      fixture.git("checkout", "-q", "-b", "work");
      fixture.write({ [file]: "{}" }).commit("change");
      assert.match(run(["risk", "--base", "main"], fixture.root).stdout, /^Risk class: high/, file);
    }
  });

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
    const fixture = changed({ "packages/core/a.ts": "a" });
    const head = fixture.git("rev-parse", "HEAD").trim();
    fixture.git("checkout", "-q", "main");
    const result = run(["risk", "--base", "main", "--head", head], fixture.root);
    assert.match(result.stdout, /^Risk class: high/);
  });

  it("refuses a base or head that git would read as an option", () => {
    const fixture = changed({ "docs/a.md": "a" });
    assert.throws(() => run(["risk", "--base=--output=x"], fixture.root), /not a valid revision/);
    assert.throws(
      () => run(["risk", "--base", "main", "--head=--output=x"], fixture.root),
      /not a valid revision/,
    );
  });

  it("writes CODEOWNERS from the risk classes, then accepts it", () => {
    const fixture = new Fixture();
    assert.match(run(["check"], fixture.root).stderr, /CODEOWNERS does not match the risk classes/);
    assert.equal(run(["codeowners", "--write"], fixture.root).code, 0);
    const text = readFileSync(join(fixture.root, ".github/CODEOWNERS"), "utf8");
    assert.match(text, /^\/packages\/\*\* @owner$/m);
    assert.match(text, /^\/packages\/core\/\*\* @owner$/m);
    assert.equal(run(["codeowners"], fixture.root).stdout, text);
    assert.doesNotMatch(run(["check"], fixture.root).stderr, /CODEOWNERS/);
  });
});
