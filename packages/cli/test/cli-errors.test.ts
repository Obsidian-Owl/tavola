import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CLI = join(import.meta.dirname, "..", "src", "cli.ts");

describe("the error line", () => {
  it("shows the hidden characters of a configuration key as marks", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-error-"));
    const config = join(folder, "tavola-check.json");
    writeFileSync(config, JSON.stringify({ "\u001B[2J\nfake": 1 }));
    writeFileSync(join(folder, "a.tavola.md"), "# Note\n");
    const run = spawnSync(process.execPath, [CLI, "check", "--config", config, folder], {
      encoding: "utf8",
    });
    expect(run.status).toBe(2);
    const controls = Array.from(run.stderr).filter((char) => char < " " && char !== "\n");
    expect(controls).toEqual([]);
    expect(run.stderr.trimEnd().split("\n")).toHaveLength(1);
    expect(run.stderr).toContain("⟦U+001B⟧[2J⟦U+000A⟧fake");
  });
});
