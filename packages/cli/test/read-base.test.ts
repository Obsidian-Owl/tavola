import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it } from "vitest";
import { readBase } from "../src/read-base.ts";

function git(folder: string, ...args: string[]): string {
  return execFileSync("git", ["-C", folder, ...args], { encoding: "utf8" }).trim();
}

describe("readBase", () => {
  it("reads a file at a revision", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-base-"));
    git(folder, "init", "-q");
    writeFileSync(join(folder, "a.tavola.md"), "# Base\n");
    git(folder, "add", "a.tavola.md");
    git(folder, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base");
    writeFileSync(join(folder, "a.tavola.md"), "# Head\n");
    expect(new TextDecoder().decode(readBase(join(folder, "a.tavola.md"), "HEAD"))).toBe(
      "# Base\n",
    );
  });

  it("starts no transport for a missing object of a hostile promisor remote", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-promisor-"));
    const marker = join(folder, "..", `${folder.split(/[\\/]/).at(-1)}-ran`);
    git(folder, "init", "-q");
    writeFileSync(join(folder, "a.tavola.md"), "# Base\n");
    git(folder, "add", "a.tavola.md");
    git(folder, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base");
    const blob = git(folder, "rev-parse", "HEAD:a.tavola.md");
    rmSync(join(folder, ".git", "objects", blob.slice(0, 2), blob.slice(2)));
    git(folder, "config", "core.repositoryformatversion", "1");
    git(folder, "config", "extensions.partialClone", "origin");
    git(folder, "config", "remote.origin.promisor", "true");
    git(folder, "config", "remote.origin.url", "ssh://127.0.0.1/r");
    git(folder, "config", "core.sshCommand", `touch '${marker}'; false`);
    git(folder, "config", "protocol.ssh.allow", "always");
    expect(readBase(join(folder, "a.tavola.md"), "HEAD")).toBeUndefined();
    expect(existsSync(marker)).toBe(false);
  });

  it("refuses a bare repository that the tree holds", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-bare-"));
    const work = join(folder, "work");
    const bare = join(folder, "bare.git");
    git(folder, "init", "-q", work);
    writeFileSync(join(work, "a.tavola.md"), "# Base\n");
    git(work, "add", "a.tavola.md");
    git(work, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base");
    execFileSync("git", ["clone", "-q", "--bare", work, bare]);
    expect(() => readBase(join(bare, "a.tavola.md"), "HEAD")).toThrow("not a Git revision");
  });

  it.skipIf(process.platform === "win32")("never runs a git from a relative PATH entry", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-path-"));
    const marker = join(folder, "ran");
    git(folder, "init", "-q");
    writeFileSync(join(folder, "a.tavola.md"), "# Base\n");
    git(folder, "add", "a.tavola.md");
    git(folder, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base");
    writeFileSync(join(folder, "git"), `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
    chmodSync(join(folder, "git"), 0o755);
    const { PATH: path = "" } = process.env;
    const startFolder = process.cwd();
    process.env.PATH = `.${delimiter}${path}`;
    process.chdir(folder);
    try {
      expect(readBase(join(folder, "a.tavola.md"), "HEAD")).toBeDefined();
    } finally {
      process.chdir(startFolder);
      process.env.PATH = path;
    }
    expect(existsSync(marker)).toBe(false);
  });
});
