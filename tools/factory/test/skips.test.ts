import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture } from "./fixture.ts";

describe("skipped tests", () => {
  for (const line of [
    'test.skip("a", () => {});',
    'it.only("a", () => {});',
    'test.fixme("a", () => {});',
    'xit("a", () => {});',
  ]) {
    it(`fails on: ${line}`, () => {
      const fixture = new Fixture({ "conformance/browser/a.ts": `${line}\n` });
      const result = run(["check"], fixture.root);
      assert.equal(result.code, 1);
      assert.match(result.stderr, /conformance\/browser\/a.ts:1: skipped or focused test/);
    });
  }

  it("ignores files that are not tests", () => {
    const fixture = new Fixture({ "docs/notes.ts": 'test.skip("a", () => {});\n' });
    assert.doesNotMatch(run(["check"], fixture.root).stderr, /skipped/);
  });
});
