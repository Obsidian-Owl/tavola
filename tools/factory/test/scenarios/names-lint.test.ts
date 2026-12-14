import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

describe("oxlint name rules", () => {
  it("001/S-011 a PascalCase file name and a one-letter callback parameter fail lint", () => {
    const folder = mkdtempSync(join(tmpdir(), "factory-lint-"));
    writeFileSync(
      join(folder, "ThemeFile.ts"),
      'export const THEME_NAMES = ["light"].map((f) => f.trim());\n',
    );
    const result = spawnSync(
      join(REPO_ROOT, "node_modules/.bin/oxlint"),
      ["-c", join(REPO_ROOT, ".oxlintrc.json"), "--deny-warnings", folder],
      { cwd: REPO_ROOT, encoding: "utf8" },
    );
    const output = `${result.stdout}\n${result.stderr}`;
    assert.notEqual(result.status, 0, output);
    assert.match(output, /filename-case/);
    assert.match(output, /id-length/);
  });
});
