import assert from "node:assert/strict";
import { mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";

describe("trace matrix", () => {
  it("passes when each scenario has a browser test that holds its token", () => {
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"]),
      [`${FEATURE_DIR}/test-map.json`]: testMap([
        { scenario: "S-001", layer: 5, file: "conformance/browser/deck.ts" },
        { scenario: "S-002", layer: 3, file: "conformance/cases/deck.ts" },
      ]),
      "conformance/browser/deck.ts": 'test("001/S-001 deck view shows slides", () => {});',
      "conformance/cases/deck.ts": 'test("001/S-002 one section per slide", () => {});',
    });
    const result = run(["trace"], fixture.root);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /\| 001 \| S-001 \| conformance\/browser\/deck.ts \(layer 5\) \|/);
  });

  it("fails when a test lacks the token, a file is missing, or the layer is a unit layer", () => {
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002", "S-003"]),
      [`${FEATURE_DIR}/test-map.json`]: testMap([
        { scenario: "S-001", layer: 5, file: "conformance/browser/deck.ts" },
        { scenario: "S-002", layer: 5, file: "conformance/browser/missing.ts" },
        { scenario: "S-003", layer: 1, file: "packages/core/deck.test.ts" },
        { scenario: "S-009", layer: 5, file: "conformance/browser/deck.ts" },
      ]),
      "conformance/browser/deck.ts": 'test("deck view shows slides", () => {});',
      "packages/core/deck.test.ts": 'test("001/S-003", () => {});',
    });
    const result = run(["check"], fixture.root);
    assert.equal(result.code, 1);
    assert.match(
      result.stderr,
      /001\/S-001: conformance\/browser\/deck.ts has no test name with "001\/S-001"/,
    );
    assert.match(
      result.stderr,
      /001\/S-002: test file conformance\/browser\/missing.ts does not exist/,
    );
    assert.match(result.stderr, /001\/S-003: layer 1 cannot prove a scenario/);
    assert.match(result.stderr, /S-009 is not a scenario in spec.md/);
    assert.match(result.stderr, /001\/S-001: no browser or conformance test proves this scenario/);
  });

  it("fails a built feature with no test map, but skips a draft spec", () => {
    const built = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"]) });
    assert.match(run(["trace"], built.root).stderr, /no test-map.json, so no scenario has a proof/);
    const draft = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
    assert.equal(run(["trace"], draft.root).code, 0);
  });

  it("reports a repeated scenario id and a test map that is not JSON", () => {
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-001"], "draft"),
      [`${FEATURE_DIR}/test-map.json`]: "{ not json",
      "features/002-other/spec.md": spec([], "draft"),
      "features/002-other/test-map.json": JSON.stringify({ tests: [{ scenario: 1 }] }),
      "features/notes.md": "not a feature folder",
    });
    const result = run(["trace"], fixture.root);
    assert.match(result.stderr, /scenario S-001 appears twice/);
    assert.match(result.stderr, /test-map.json: not valid JSON/);
    assert.match(result.stderr, /002-other\/test-map.json: "tests" must list/);
  });

  it("reports a spec or a test map that is a symbolic link (FR-006)", () => {
    const fixture = new Fixture({
      "docs/shared.md": spec(["S-001"], "draft"),
      "docs/shared.json": testMap([]),
    });
    mkdirSync(join(fixture.root, FEATURE_DIR), { recursive: true });
    symlinkSync("../../docs/shared.md", join(fixture.root, FEATURE_DIR, "spec.md"));
    symlinkSync("../../docs/shared.json", join(fixture.root, FEATURE_DIR, "test-map.json"));
    const result = run(["trace"], fixture.root);
    assert.match(result.stderr, /001-deck-view\/spec.md: a symbolic link leads here/);
    assert.match(result.stderr, /001-deck-view\/test-map.json: a symbolic link leads here/);
  });

  it("reports a feature folder or a features folder that is a symbolic link (FR-006)", () => {
    const linkedFeature = new Fixture({ "store/001-deck-view/spec.md": spec(["S-001"], "draft") });
    mkdirSync(join(linkedFeature.root, "features"));
    symlinkSync("../store/001-deck-view", join(linkedFeature.root, FEATURE_DIR));
    assert.match(
      run(["trace"], linkedFeature.root).stderr,
      /features\/001-deck-view: a symbolic link leads here/,
    );
    const linkedFeatures = new Fixture({ "store/001-deck-view/spec.md": spec(["S-001"], "draft") });
    symlinkSync("store", join(linkedFeatures.root, "features"));
    assert.match(
      run(["trace"], linkedFeatures.root).stderr,
      /features\/001-deck-view\/spec.md: a symbolic link leads here/,
    );
  });
});
