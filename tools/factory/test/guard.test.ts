import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Repo, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";

function featureRepo(): Repo {
  const repo = new Repo({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  repo.git("checkout", "-q", "-b", "work");
  return repo;
}

// The red step of speckit.factory.red: the tests, the test map and the spec status in one commit.
const red = (repo: Repo): Repo =>
  repo
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "current"),
    })
    .commit("test(001): S-001\n\nFactory-Step: red");

describe("scenario test guard", () => {
  it("passes a red commit with tests, then code that leaves the tests alone", () => {
    const repo = red(featureRepo())
      .write({ "packages/view/src/deck.ts": "export {};\n" })
      .commit("feat: deck");
    const result = run(["check", "--base", "main"], repo.root);
    assert.doesNotMatch(result.stderr, /red commit|outside a red commit/, result.stderr);
  });

  it("fails a red commit that also changes source code", () => {
    const repo = featureRepo()
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        "packages/view/src/deck.ts": "export {};\n",
      })
      .commit("test: S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], repo.root).stderr,
      /red commit changes packages\/view\/src\/deck.ts/,
    );
  });

  it("fails a red commit that changes the spec of another feature", () => {
    const other = "features/002-other";
    const repo = new Repo({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      [`${other}/spec.md`]: spec(["S-001"], "draft"),
    });
    repo.git("checkout", "-q", "-b", "work");
    red(repo.write({ [`${other}/spec.md`]: spec(["S-001"], "current") }));
    assert.match(
      run(["check", "--base", "main"], repo.root).stderr,
      /red commit changes features\/002-other\/spec.md/,
    );
  });

  it("fails a red commit that changes its spec beyond the status change", () => {
    const repo = featureRepo()
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"], "current"),
      })
      .commit("test(001): S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], repo.root).stderr,
      /red commit changes features\/001-deck-view\/spec.md beyond the status change from draft to current/,
    );
  });

  it("fails a red commit that moves its spec back to draft", () => {
    const repo = new Repo({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "current") });
    repo.git("checkout", "-q", "-b", "work");
    repo
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      })
      .commit("test(001): S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], repo.root).stderr,
      /red commit changes features\/001-deck-view\/spec.md beyond the status change from draft to current/,
    );
  });

  it("fails a later change to a scenario test when the spec did not change", () => {
    const repo = red(featureRepo())
      .write({ [TEST]: 'test("001/S-001 a", () => { /* weaker */ });\n' })
      .commit("fix: test");
    assert.match(
      run(["check", "--base", "main"], repo.root).stderr,
      /changes scenario test conformance\/browser\/deck.ts outside a red commit/,
    );
  });

  it("allows the change when the spec changed in the same pull request", () => {
    const repo = red(featureRepo())
      .write({
        [TEST]: 'test("001/S-001 b", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: `${spec(["S-001"], "draft")}\nChanged.\n`,
      })
      .commit("spec: change S-001");
    assert.doesNotMatch(run(["check", "--base", "main"], repo.root).stderr, /outside a red commit/);
  });
});
