import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../../src/cli.ts";
import { loadConfig } from "../../src/config.ts";
import { checkCodeowners } from "../../src/risk.ts";
import { Fixture } from "../fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

function readRepositoryText(path: string): string {
  return readFileSync(join(REPO_ROOT, path), "utf8");
}

/** The first line of `factory risk` for a branch that changes one file, with the real config. */
function classifyOneFile(file: string): string {
  const config: object = JSON.parse(readRepositoryText("tools/factory/factory.config.json"));
  const fixture = new Fixture({}, config);
  fixture.git("checkout", "-q", "-b", "work");
  fixture.write({ [file]: "changed\n" }).commit("change");
  return run(["risk", "--base", "main"], fixture.root).stdout.split("\n")[0] ?? "";
}

/** The first line of `factory risk` for a branch that renames one file, with the real config. */
function classifyRename(from: string, to: string): string {
  const config: object = JSON.parse(readRepositoryText("tools/factory/factory.config.json"));
  const text = "# Spec\n\nThe same text on both sides, so git sees a rename.\n";
  const fixture = new Fixture({ [from]: text }, config);
  fixture.git("checkout", "-q", "-b", "work");
  fixture.git("mv", from, to);
  fixture.commit("rename");
  return run(["risk", "--base", "main"], fixture.root).stdout.split("\n")[0] ?? "";
}

describe("spec risk class", () => {
  it("005/S-001 a change to only a feature's spec or test map is high, and its brief stays low", () => {
    for (const file of ["features/007-sample/spec.md", "features/007-sample/test-map.json"]) {
      assert.equal(classifyOneFile(file), "Risk class: high", file);
    }
    for (const file of ["features/007-sample/brief.md", "features/007-sample/contracts/spec.md"]) {
      assert.equal(classifyOneFile(file), "Risk class: low", file);
    }
    assert.equal(
      classifyRename("features/007-sample/spec.md", "features/007-sample/old-spec.md"),
      "Risk class: high",
    );
  });

  it("005/S-002 CODEOWNERS gives the spec and the test map to the code owner, and matches the config", () => {
    const config = loadConfig(REPO_ROOT);
    const lines = readRepositoryText(".github/CODEOWNERS").split("\n");
    for (const pattern of ["/features/*/spec.md", "/features/*/test-map.json"]) {
      assert.ok(
        lines.includes(`${pattern} ${config.codeOwner}`),
        `CODEOWNERS has no ${pattern} line`,
      );
    }
    assert.deepEqual(checkCodeowners(REPO_ROOT, config, config.codeOwner), []);
  });
});
