import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readConfig } from "../src/check-config.ts";
import { UsageError } from "../src/usage-error.ts";

// These guards close the gap between the folder search's lstat and the open (SEC-01).
describe.skipIf(process.platform === "win32")("a configuration that the search found", () => {
  it("is refused when a link stands at its path", () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-config-swap-"));
    writeFileSync(join(top, "real.json"), '{"rules": {}}');
    symlinkSync(join(top, "real.json"), join(top, "tavola-check.json"));
    expect(readConfig(join(top, "real.json"), true)).toEqual({});
    expect(() => readConfig(join(top, "tavola-check.json"), true)).toThrow(UsageError);
  });

  it("is refused at once when a FIFO stands at its path", () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-config-fifo-"));
    const fifo = join(top, "tavola-check.json");
    execFileSync("mkfifo", [fifo]);
    const started = performance.now();
    expect(() => readConfig(fifo, true)).toThrow(UsageError);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
