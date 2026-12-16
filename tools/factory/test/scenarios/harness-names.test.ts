import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { namesRepo, runNames } from "./names-fixture.ts";

/** A file of 1,000 lines, the size that FR-005 sets. With `fault`, its last line holds `getInfo`. */
function source(prefix: string, fault: boolean): string {
  const constants = Array.from(
    { length: 999 },
    (_value, index) => `export const ${prefix}_${index} = ${index};`,
  );
  const last = fault
    ? `export function getInfo(): string { return ${prefix}_0.toString(); }`
    : `export const ${prefix}_LAST = 0;`;
  return [...constants, last, ""].join("\n");
}

/** A Codex `apply_patch` body that adds each file with its full text. */
function addPatch(files: Record<string, string>): string {
  const lines = ["*** Begin Patch"];
  for (const [path, text] of Object.entries(files)) {
    lines.push(`*** Add File: ${path}`);
    for (const line of text.trimEnd().split("\n")) lines.push(`+${line}`);
  }
  lines.push("*** End Patch");
  return lines.join("\n");
}

describe("name hook in each agent harness", () => {
  it("003/S-003 a Codex apply_patch that adds a file with a bad name gets the fault of that file only", () => {
    const added = {
      "src/added-file.ts": source("ADDED", true),
      "src/second-file.ts": source("SECOND", false),
      "src/third-file.ts": source("THIRD", false),
    };
    const fixture = namesRepo({ "src/other-file.ts": "export function handleOther(): void {}\n" });
    fixture.write(added);
    const hookInput = JSON.stringify({
      hook_event_name: "PostToolUse",
      tool_name: "apply_patch",
      tool_input: { command: addPatch(added) },
    });
    const run = runNames(fixture, ["--hook"], hookInput);
    assert.equal(run.code, 2, run.output);
    assert.match(run.stderr, /getInfo/);
    assert.match(run.stderr, /names §4/);
    assert.ok(!run.output.includes("handleOther"), run.output);
    assert.ok(run.milliseconds <= 2000, `the hook took ${Math.round(run.milliseconds)} ms`);
  });
});
