import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { field, isRecord } from "../src/json.ts";
import { REPO_ROOT } from "./scenarios/names-fixture.ts";

/** The parsed JSON of a file in `.agents/`. */
function readAgentsFile(name: string): unknown {
  return JSON.parse(readFileSync(join(REPO_ROOT, ".agents", name), "utf8"));
}

describe("Antigravity workspace files", () => {
  it("runs the edit guard before edit_file and write_file only (R4)", () => {
    const hooks = readAgentsFile("hooks.json");
    const groups = isRecord(hooks) ? Object.values(hooks) : [];
    const matchers = groups.flatMap((group) => {
      const entries = field(group, "PreToolUse");
      return Array.isArray(entries) ? entries.map((entry) => String(field(entry, "matcher"))) : [];
    });
    assert.deepEqual(matchers, ["^(edit_file|write_file)$"]);
    const matcher = new RegExp(matchers[0] ?? "");
    for (const tool of ["edit_file", "write_file"]) assert.ok(matcher.test(tool), tool);
    for (const tool of ["read_file", "run_command", "my_edit_file"]) {
      assert.equal(matcher.test(tool), false, tool);
    }
  });

  it("shares .claude/skills through the skills manifest (FR-006)", () => {
    assert.deepEqual(readAgentsFile("skills.json"), { entries: [{ path: ".claude/skills" }] });
  });
});
