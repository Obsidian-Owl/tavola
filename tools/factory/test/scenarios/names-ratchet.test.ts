import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { namesRepo, runNames } from "./names-fixture.ts";

const OLD_NAMES = ["handleAlpha", "handleBravo", "handleCharlie", "handleDelta", "handleEcho"];
const FILE = "src/old-handlers.ts";

function source(names: readonly string[]): string {
  return names.map((name) => `export function ${name}(): void {}\n`).join("\n");
}

/** A repository with five old verb faults, each in the committed baseline (data model: RatchetBaseline). */
function repoWithBaseline(names: readonly string[]) {
  const baseline = OLD_NAMES.map((name) => ({ rule: "names §3", file: FILE, name }));
  return namesRepo({
    [FILE]: source(names),
    "tools/factory/names-baseline.json": `${JSON.stringify(baseline, null, 2)}\n`,
  });
}

describe("ratchet against the baseline", () => {
  it("001/S-009 a new fault above the baseline fails, and the output names only the new fault", () => {
    const repo = repoWithBaseline([...OLD_NAMES, "handleFoxtrot"]);
    const run = runNames(repo, ["--ratchet"]);
    assert.equal(run.code, 1, run.output);
    assert.ok(run.output.includes("handleFoxtrot"), run.output);
    for (const name of OLD_NAMES) assert.ok(!run.output.includes(name), run.output);
  });

  it("001/S-010 fewer faults than the baseline pass, with advice to lower it to 4", () => {
    const repo = repoWithBaseline(OLD_NAMES.slice(0, 4));
    const run = runNames(repo, ["--ratchet"]);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /baseline/i);
    assert.match(run.output, /\b4\b/);
    assert.match(run.output, /--write/);
  });
});
