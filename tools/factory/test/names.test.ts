import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRatchet, type NameProblem } from "../src/names.ts";

const fault = (name: string): NameProblem => ({
  file: "src/a.ts",
  line: 1,
  rule: "names §3",
  name,
  fix: "use a verb",
});

describe("ratchet", () => {
  it("passes a rename that keeps the count of a rule", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const result = checkRatchet([fault("handleNew")], baseline);
    assert.deepEqual(result.failures, []);
    assert.deepEqual(result.advice, []);
  });

  it("lists every fault of a rule above the baseline when each one is in it", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const result = checkRatchet([fault("handleOld"), fault("handleOld")], baseline);
    assert.equal(result.failures.length, 2);
  });
});
