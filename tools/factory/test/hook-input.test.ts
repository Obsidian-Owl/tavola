import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { findEditedPaths, parsePatchPaths } from "../src/hook-input.ts";

describe("hook input", () => {
  it("reads file_path and resolves it against the root", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: { file_path: "/repo/src/a.ts" },
    });
    assert.deepEqual(result, [{ path: "src/a.ts", deleted: false }]);
  });

  it("reads filePath in camel case", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: { filePath: "src/b.ts" },
    });
    assert.deepEqual(result, [{ path: "src/b.ts", deleted: false }]);
  });

  it("reads each file line of a patch, including moves and deletes", () => {
    const text = [
      "*** Begin Patch",
      "*** Update File: src/a.ts",
      "*** Delete File: src/b.ts",
      "*** Move to: src/c.ts",
      "*** End Patch",
    ].join("\n");
    const result = parsePatchPaths(text);
    assert.deepEqual(result, [
      { path: "src/a.ts", deleted: false },
      { path: "src/b.ts", deleted: true },
      { path: "src/c.ts", deleted: false },
    ]);
  });

  it("reads filePath when file_path is empty", () => {
    const result = findEditedPaths("/repo", {
      tool_input: { file_path: "", filePath: "src/b.ts" },
    });
    assert.deepEqual(result, [{ path: "src/b.ts", deleted: false }]);
  });

  it("drops a path outside the root", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: { file_path: "/etc/passwd" },
    });
    assert.deepEqual(result, []);
  });

  it("drops an empty or missing input", () => {
    const root = "/repo";
    assert.deepEqual(findEditedPaths(root, {}), []);
    assert.deepEqual(findEditedPaths(root, undefined), []);
    assert.deepEqual(findEditedPaths(root, null), []);
  });

  it("reads a patch from command", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: {
        command: "*** Update File: src/x.ts\n*** Delete File: src/y.ts",
      },
    });
    assert.deepEqual(result, [
      { path: "src/x.ts", deleted: false },
      { path: "src/y.ts", deleted: true },
    ]);
  });

  it("ignores a command with no file line", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: { command: "git status" },
    });
    assert.deepEqual(result, []);
  });

  it("does not throw on bad JSON-shaped input", () => {
    const root = "/repo";
    assert.doesNotThrow(() => findEditedPaths(root, "not an object"));
  });

  it("joins the root with an absolute path in a patch", () => {
    const root = "/repo";
    const result = findEditedPaths(root, {
      tool_input: { command: "*** Add File: /repo/src/z.ts" },
    });
    assert.deepEqual(result, [{ path: "src/z.ts", deleted: false }]);
  });

  it("matches a path that reaches the root through a symbolic link", () => {
    const real = realpathSync(mkdtempSync(join(tmpdir(), "hook-input-")));
    mkdirSync(join(real, "src"));
    const link = `${real}-link`;
    symlinkSync(real, link);
    const result = findEditedPaths(real, { tool_input: { file_path: join(link, "src/new.ts") } });
    assert.deepEqual(result, [{ path: "src/new.ts", deleted: false }]);
  });

  it("resolves a relative path against the cwd of the input, or else the root (R1-SEC-01)", () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "hook-input-")));
    mkdirSync(join(root, "tools"));
    const command = "*** Update File: ../conformance/t.ts\n*** Add File: new.ts";
    assert.deepEqual(findEditedPaths(root, { cwd: join(root, "tools"), tool_input: { command } }), [
      { path: "conformance/t.ts", deleted: false },
      { path: "tools/new.ts", deleted: false },
    ]);
    assert.deepEqual(findEditedPaths(root, { tool_input: { file_path: "./src/a.ts" } }), [
      { path: "src/a.ts", deleted: false },
    ]);
  });

  it("normalises each relative path, so that one file gives one entry (R1-SEC-01)", () => {
    const command = [
      "*** Update File: ./conformance/t.ts",
      "*** Update File: a/../conformance/t.ts",
      "*** Update File: conformance//t.ts",
      "*** Update File: ../outside.ts",
    ].join("\n");
    assert.deepEqual(findEditedPaths("/repo", { tool_input: { command } }), [
      { path: "conformance/t.ts", deleted: false },
    ]);
  });

  it("reads a file line with padding before its marker, as Codex does (R1-SEC-03)", () => {
    const text = "*** Begin Patch\n  *** Update File: src/a.ts\n\t*** Delete File: src/b.ts";
    assert.deepEqual(parsePatchPaths(text), [
      { path: "src/a.ts", deleted: false },
      { path: "src/b.ts", deleted: true },
    ]);
  });

  it("reads the patch of a heredoc that runs through the shell tool", () => {
    const command =
      "apply_patch <<'PATCH'\n*** Begin Patch\n*** Update File: src/h.ts\n*** End Patch\nPATCH";
    const result = findEditedPaths("/repo", { tool_input: { command } });
    assert.deepEqual(result, [{ path: "src/h.ts", deleted: false }]);
  });
  it("reads the Path of an Antigravity tool call, relative to its cwd", () => {
    const result = findEditedPaths("/repo", {
      cwd: "/repo/tools",
      toolCall: { name: "edit_file", args: { Path: "factory/a.ts" } },
    });
    assert.deepEqual(result, [{ path: "tools/factory/a.ts", deleted: false }]);
  });

  it("finds no path in an Antigravity tool call with no Path", () => {
    const result = findEditedPaths("/repo", {
      toolCall: { name: "run_command", args: { CommandLine: "ls" } },
    });
    assert.deepEqual(result, []);
  });
});
