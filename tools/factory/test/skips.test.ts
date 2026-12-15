import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Repo } from "./fixture.ts";

describe("skipped tests", () => {
  for (const line of [
    'test.skip("a", () => {});',
    'it.only("a", () => {});',
    'test.fixme("a", () => {});',
    'xit("a", () => {});',
  ]) {
    it(`fails on: ${line}`, () => {
      const repo = new Repo({ "conformance/browser/a.ts": `${line}\n` });
      const result = run(["check"], repo.root);
      assert.equal(result.code, 1);
      assert.match(result.stderr, /conformance\/browser\/a.ts:1: skipped or focused test/);
    });
  }

  it("ignores files that are not tests", () => {
    const repo = new Repo({ "docs/notes.ts": 'test.skip("a", () => {});\n' });
    assert.doesNotMatch(run(["check"], repo.root).stderr, /skipped/);
  });
});
