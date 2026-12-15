import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Repo, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";

function repoWithRed(): Repo {
  const repo = new Repo({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  repo.git("checkout", "-q", "-b", "work");
  return repo
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** Runs the edit guard as the Claude Code PreToolUse hook runs it: JSON on standard input. */
const guard = (repo: Repo, file: string) =>
  run(["edit-guard", "--base", "main"], repo.root, {
    stdin: JSON.stringify({ tool_name: "Edit", tool_input: { file_path: join(repo.root, file) } }),
  });

describe("edit guard hook", () => {
  it("blocks an edit to a scenario test after its red commit", () => {
    const result = guard(repoWithRed(), TEST);
    assert.equal(result.code, 2);
    assert.match(
      result.stderr,
      /conformance\/browser\/deck.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(result.stderr, /\/speckit-specify/);
  });

  it("blocks an edit to the test map after the red commit", () => {
    assert.equal(guard(repoWithRed(), `${FEATURE_DIR}/test-map.json`).code, 2);
  });

  it("allows the edit once the spec changes after the red commit", () => {
    const repo = repoWithRed().write({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(guard(repo, TEST).code, 0);
  });

  it("allows an edit to a scenario test before any red commit", () => {
    const repo = new Repo({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: "",
    });
    repo.git("checkout", "-q", "-b", "work");
    assert.equal(guard(repo, TEST).code, 0);
  });

  it("allows an edit to any other file, and ignores input with no file path", () => {
    const repo = repoWithRed();
    assert.equal(guard(repo, "packages/view/src/deck.ts").code, 0);
    assert.equal(run(["edit-guard"], repo.root, { stdin: "{}" }).code, 0);
  });
});
