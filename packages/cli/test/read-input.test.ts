import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { FILE_LIMIT } from "@tavola/core";
import { describe, expect, it } from "vitest";
import { listFiles } from "../src/check.ts";
import { InputReader, readInput } from "../src/read-input.ts";
import { UsageError } from "../src/usage-error.ts";

describe("InputReader", () => {
  it("keeps one byte past the file limit, and hashes every byte", () => {
    const reader = new InputReader();
    const chunk = new Uint8Array(1024 * 1024).fill(0x61);
    const whole = createHash("sha256");
    const total = FILE_LIMIT + 2 * chunk.length;
    for (let read = 0; read < total; read += chunk.length) {
      reader.add(chunk);
      whole.update(chunk);
    }
    const { bytes, sha256 } = reader.finish();
    expect(bytes.length).toBe(FILE_LIMIT + 1);
    expect(sha256).toBe(whole.digest("hex"));
  });
});

describe("the folder walk", () => {
  it("skips a linked file and a linked folder, and keeps the plain files", () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-walk-"));
    const root = join(top, "in");
    const outside = join(top, "outside");
    mkdirSync(join(root, "sub"), { recursive: true });
    mkdirSync(outside);
    writeFileSync(join(outside, "secret.tavola.md"), "secret\n");
    writeFileSync(join(root, "sub", "plain.tavola.md"), "plain\n");
    symlinkSync(outside, join(root, "linkdir"), "dir");
    symlinkSync(join(outside, "secret.tavola.md"), join(root, "linkfile.tavola.md"));
    expect(listFiles(root)).toEqual({
      files: [join(root, "sub", "plain.tavola.md")],
      isWalked: true,
    });
  });

  it.skipIf(process.platform === "win32")("refuses a walked file that became a link", async () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-swap-"));
    writeFileSync(join(top, "target.tavola.md"), "target\n");
    symlinkSync(join(top, "target.tavola.md"), join(top, "swapped.tavola.md"));
    const swapped = join(top, "swapped.tavola.md");
    await expect(readInput(swapped, Readable.from([]), true)).rejects.toThrow("cannot read");
    await expect(readInput(swapped, Readable.from([]), false)).resolves.toMatchObject({
      bytes: new TextEncoder().encode("target\n"),
    });
  });

  it.skipIf(process.platform === "win32")("refuses a FIFO at once, rather than wait", async () => {
    const top = mkdtempSync(join(tmpdir(), "tavola-fifo-"));
    const fifo = join(top, "fifo.tavola.md");
    execFileSync("mkfifo", [fifo]);
    await expect(readInput(fifo, Readable.from([]), true)).rejects.toThrow("cannot read");
  });

  // Root reads every folder, so the denied folder needs another user.
  it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
    "gives an input error for a folder it cannot read",
    () => {
      const top = mkdtempSync(join(tmpdir(), "tavola-denied-"));
      mkdirSync(join(top, "shut"));
      chmodSync(join(top, "shut"), 0o000);
      try {
        expect(() => listFiles(top)).toThrow(UsageError);
      } finally {
        chmodSync(join(top, "shut"), 0o755);
      }
    },
  );
});
