import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";

function featureRepo(): Fixture {
  const fixture = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("checkout", "-q", "-b", "work");
  return fixture;
}

// The red step of speckit.factory.red: the tests, the test map and the spec status in one commit.
const red = (fixture: Fixture): Fixture =>
  fixture
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "current"),
    })
    .commit("test(001): S-001\n\nFactory-Step: red");

describe("scenario test guard", () => {
  it("passes a red commit with tests, then code that leaves the tests alone", () => {
    const fixture = red(featureRepo())
      .write({ "packages/view/src/deck.ts": "export {};\n" })
      .commit("feat: deck");
    const result = run(["check", "--base", "main"], fixture.root);
    assert.doesNotMatch(result.stderr, /red commit|outside a red commit/, result.stderr);
  });

  it("fails a red commit that also changes source code", () => {
    const fixture = featureRepo()
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        "packages/view/src/deck.ts": "export {};\n",
      })
      .commit("test: S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], fixture.root).stderr,
      /red commit changes packages\/view\/src\/deck.ts/,
    );
  });

  it("fails a red commit that changes the spec of another feature", () => {
    const other = "features/002-other";
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      [`${other}/spec.md`]: spec(["S-001"], "draft"),
    });
    fixture.git("checkout", "-q", "-b", "work");
    red(fixture.write({ [`${other}/spec.md`]: spec(["S-001"], "current") }));
    assert.match(
      run(["check", "--base", "main"], fixture.root).stderr,
      /red commit changes features\/002-other\/spec.md/,
    );
  });

  it("fails a red commit that changes its spec beyond the status change", () => {
    const fixture = featureRepo()
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"], "current"),
      })
      .commit("test(001): S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], fixture.root).stderr,
      /red commit changes features\/001-deck-view\/spec.md beyond the status change from draft to current/,
    );
  });

  it("fails a red commit that moves its spec back to draft", () => {
    const fixture = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "current") });
    fixture.git("checkout", "-q", "-b", "work");
    fixture
      .write({
        [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
        [TEST]: 'test("001/S-001 a", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      })
      .commit("test(001): S-001\n\nFactory-Step: red");
    assert.match(
      run(["check", "--base", "main"], fixture.root).stderr,
      /red commit changes features\/001-deck-view\/spec.md beyond the status change from draft to current/,
    );
  });

  it("fails a later change to a scenario test when the spec did not change", () => {
    const fixture = red(featureRepo())
      .write({ [TEST]: 'test("001/S-001 a", () => { /* weaker */ });\n' })
      .commit("fix: test");
    assert.match(
      run(["check", "--base", "main"], fixture.root).stderr,
      /changes scenario test conformance\/browser\/deck.ts outside a red commit/,
    );
  });

  it("allows the change when the spec changed in the same pull request", () => {
    const fixture = red(featureRepo())
      .write({
        [TEST]: 'test("001/S-001 b", () => {});\n',
        [`${FEATURE_DIR}/spec.md`]: `${spec(["S-001"], "draft")}\nChanged.\n`,
      })
      .commit("spec: change S-001");
    assert.doesNotMatch(
      run(["check", "--base", "main"], fixture.root).stderr,
      /outside a red commit/,
    );
  });
});
