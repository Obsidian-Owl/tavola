import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CLI = join(import.meta.dirname, "..", "src", "cli.ts");

function runCheck(...args: string[]): { status: number | null; stderr: string } {
  return spawnSync(process.execPath, [CLI, "check", ...args], { encoding: "utf8" });
}

describe("the configuration search", () => {
  it.skipIf(process.platform === "win32")("skips a linked tavola-check.json in the tree", () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-config-link-"));
    writeFileSync(join(top, "secret"), "SECRET=hunter2\n");
    const tree = join(top, "tree");
    mkdirSync(tree);
    symlinkSync(join(top, "secret"), join(tree, "tavola-check.json"));
    writeFileSync(join(tree, "a.tavola.md"), "# Note\n");
    const run = runCheck(tree);
    expect(run.stderr).not.toContain("hunter2");
    expect(run.status).not.toBe(2);
  });

  it("refuses a long configuration, and never quotes a file that is not JSON", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-config-long-"));
    writeFileSync(join(folder, "long.json"), `{"rules": {}, "x": "${"y".repeat(70 * 1024)}"}`);
    writeFileSync(join(folder, "bad.json"), "SECRET=hunter2\n");
    writeFileSync(join(folder, "a.tavola.md"), "# Note\n");
    const long = runCheck("--config", join(folder, "long.json"), folder);
    expect(long.status).toBe(2);
    expect(long.stderr).toContain("at most 64 KiB");
    const bad = runCheck("--config", join(folder, "bad.json"), folder);
    expect(bad.status).toBe(2);
    expect(bad.stderr).not.toContain("hunter2");
  });
});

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
