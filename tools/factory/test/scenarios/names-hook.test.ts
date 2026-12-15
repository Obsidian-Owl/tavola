import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { namesRepo, runNames } from "./names-fixture.ts";

/** A file of 1,000 lines, the size that FR-009 sets, with one fault on its last line. */
function editedSource(): string {
  const constants = Array.from(
    { length: 999 },
    (_unused, index) => `export const LINE_${index} = ${index};`,
  );
  return [...constants, "export function getInfo(): string { return LINE_0.toString(); }", ""].join(
    "\n",
  );
}

describe("PostToolUse hook", () => {
  it("001/S-012 the hook reports the fault of the edited file only, in 2 seconds or less", () => {
    const repo = namesRepo({
      "src/edited-file.ts": editedSource(),
      "src/other-file.ts": "export function handleOther(): void {}\n",
    });
    const hookInput = JSON.stringify({
      tool_name: "Edit",
      tool_input: { file_path: join(repo.root, "src/edited-file.ts") },
    });
    const run = runNames(repo, ["--hook"], hookInput);
    assert.equal(run.code, 2, run.output);
    assert.match(run.stderr, /getInfo/);
    assert.match(run.stderr, /names §4/);
    assert.ok(!run.output.includes("handleOther"), run.output);
    assert.ok(run.milliseconds <= 2000, `the hook took ${Math.round(run.milliseconds)} ms`);
  });
});
