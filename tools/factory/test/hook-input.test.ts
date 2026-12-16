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

  it("drops paths outside the root and repeats", () => {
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

  it("reads the patch of a heredoc that runs through the shell tool", () => {
    const command =
      "apply_patch <<'PATCH'\n*** Begin Patch\n*** Update File: src/h.ts\n*** End Patch\nPATCH";
    const result = findEditedPaths("/repo", { tool_input: { command } });
    assert.deepEqual(result, [{ path: "src/h.ts", deleted: false }]);
  });
});
