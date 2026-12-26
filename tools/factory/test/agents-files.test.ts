import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { field } from "../src/json.ts";
import {
  FROZEN_TEST,
  findPreToolUseCommand,
  fixtureWithFrozenTest,
  readPreToolUseEntries,
} from "./agents-hooks.ts";
import type { Fixture } from "./fixture.ts";
import { REPO_ROOT } from "./scenarios/names-fixture.ts";

/**
 * Runs the real `edit_file` hook command in the fixture, with `node` on the path. The command
 * runs `tools/factory/src/cli.ts` from the root, so a copy of the command names the linked CLI.
 */
function runHook(fixture: Fixture, path: string): { code: number | null; stdout: string } {
  const command = findPreToolUseCommand("edit_file").replace(
    "node tools/factory/src/cli.ts",
    "node cli-tools/factory/src/cli.ts",
  );
  const result = spawnSync("/bin/sh", ["-c", command], {
    cwd: fixture.root,
    encoding: "utf8",
    input: JSON.stringify({
      cwd: fixture.root,
      toolCall: { name: "edit_file", args: { Path: path } },
    }),
  });
  return { code: result.status, stdout: result.stdout };
}

describe("Antigravity workspace files", () => {
  it("runs the edit guard before edit_file and write_file only (R4)", () => {
    const matchers = readPreToolUseEntries().map((entry) => entry.matcher);
    assert.deepEqual(matchers, ["^(edit_file|write_file)$"]);
    const matcher = new RegExp(matchers[0] ?? "");
    for (const tool of ["edit_file", "write_file"]) assert.ok(matcher.test(tool), tool);
    for (const tool of ["read_file", "run_command", "my_edit_file"]) {
      assert.equal(matcher.test(tool), false, tool);
    }
  });

  it("passes the deny of the guard through unchanged, and {} for a file that is not frozen", () => {
    const fixture = fixtureWithFrozenTest({ linkCli: true, withBase: true });
    const denied = runHook(fixture, FROZEN_TEST);
    assert.equal(denied.code, 0);
    const output: unknown = JSON.parse(denied.stdout);
    assert.equal(field(output, "decision"), "deny");
    assert.match(String(field(output, "reason")), /is a scenario test of features\/001-deck-view/);
    const allowed = runHook(fixture, "src/other.ts");
    assert.deepEqual({ code: allowed.code, stdout: allowed.stdout }, { code: 0, stdout: "{}\n" });
  });

  it("denies the edit when the guard runs and then exits with an error (FR-005)", () => {
    // With no origin/main, the guard throws when it reads the history of the frozen test.
    const result = runHook(fixtureWithFrozenTest({ linkCli: true }), FROZEN_TEST);
    assert.equal(result.code, 0);
    const output: unknown = JSON.parse(result.stdout);
    assert.equal(field(output, "decision"), "deny");
    assert.match(String(field(output, "reason")), /could not run/);
  });

  it("shares .claude/skills through the skills manifest (FR-006)", () => {
    const manifest: unknown = JSON.parse(
      readFileSync(join(REPO_ROOT, ".agents/skills.json"), "utf8"),
    );
    assert.deepEqual(manifest, { entries: [{ path: ".claude/skills" }] });
  });
});
