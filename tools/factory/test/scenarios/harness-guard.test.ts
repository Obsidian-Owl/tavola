import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Fixture, spec, testMap } from "../fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const CLI = join(REPO_ROOT, "tools/factory/src/cli.ts");
const FEATURE = "features/001-deck-view";
const FROZEN_TEST = "conformance/t.test.ts";

/** A fixture whose red commit froze the scenario test `t.test.ts` of its feature. */
function fixtureWithFrozenTest(): Fixture {
  const fixture = new Fixture({ [`${FEATURE}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("checkout", "-q", "-b", "work");
  return fixture
    .write({
      [`${FEATURE}/test-map.json`]: testMap([{ scenario: "S-001", layer: 3, file: FROZEN_TEST }]),
      [FROZEN_TEST]: 'test("001/S-001 a", () => {});\n',
      "src/other-file.ts": "export const OTHER = 1;\n",
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** Runs `edit-guard` as a process in the fixture, with the hook input on standard input. */
function runGuard(fixture: Fixture, hookInput: object): { code: number; stderr: string } {
  const result = spawnSync(process.execPath, [CLI, "edit-guard", "--base", "main"], {
    cwd: fixture.root,
    encoding: "utf8",
    input: JSON.stringify(hookInput),
  });
  return { code: result.status ?? 1, stderr: result.stderr };
}

describe("edit guard in each agent harness", () => {
  it("003/S-001 a Codex apply_patch that updates a frozen scenario test is blocked", () => {
    const patch = [
      "*** Begin Patch",
      `*** Update File: ${FROZEN_TEST}`,
      "@@",
      '-test("001/S-001 a", () => {});',
      '+test("001/S-001 b", () => {});',
      "*** Update File: src/other-file.ts",
      "@@",
      "-export const OTHER = 1;",
      "+export const OTHER = 2;",
      "*** End Patch",
    ].join("\n");
    const run = runGuard(fixtureWithFrozenTest(), {
      hook_event_name: "PreToolUse",
      tool_name: "apply_patch",
      tool_input: { command: patch },
    });
    assert.equal(run.code, 2, run.stderr);
    assert.match(
      run.stderr,
      /conformance\/t\.test\.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(run.stderr, /\/speckit-specify/);
  });

  it("003/S-002 an OpenCode edit with the path in filePath is blocked", () => {
    const fixture = fixtureWithFrozenTest();
    const run = runGuard(fixture, {
      tool_name: "edit",
      tool_input: { filePath: join(fixture.root, FROZEN_TEST) },
    });
    assert.equal(run.code, 2, run.stderr);
    assert.match(
      run.stderr,
      /conformance\/t\.test\.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(run.stderr, /\/speckit-specify/);
  });
});
