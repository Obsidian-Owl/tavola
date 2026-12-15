import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture } from "./fixture.ts";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const GOOD_BODY = [
  "## Summary",
  "- **Risk class:** low",
  "## What changed",
  "```mermaid",
  "flowchart LR",
  "```",
  "## Evidence",
  "## Architecture",
  "## Security",
  "## Next step",
].join("\n");

describe("factory CLI", () => {
  it("prints usage with no command, and rejects an unknown command", () => {
    const root = new Fixture().root;
    assert.equal(run([], root).code, 2);
    assert.equal(run(["--help", "check"], root).code, 0);
    assert.match(run(["nope"], root).stderr, /unknown command "nope"/);
  });

  it("runs a command with no installed packages, as the review jobs do", () => {
    const fixture = new Fixture({ "good.md": GOOD_BODY });
    const noPackages = [
      'import { registerHooks } from "node:module";',
      "registerHooks({ resolve(specifier, context, next) {",
      '  if (!specifier.startsWith(".") && !specifier.startsWith("node:") && !specifier.startsWith("file:"))',
      "    throw new Error(`package ${specifier} is not installed`);",
      "  return next(specifier, context);",
      "} });",
    ].join("\n");
    const result = spawnSync(
      process.execPath,
      [
        "--import",
        `data:text/javascript,${encodeURIComponent(noPackages)}`,
        CLI,
        "pr-body",
        "--file",
        "good.md",
      ],
      { cwd: fixture.root, encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
  });

  it("checks a pull request body", () => {
    const fixture = new Fixture({ "good.md": GOOD_BODY, "bad.md": "## Summary\n" });
    assert.equal(run(["pr-body", "--file", "good.md"], fixture.root).code, 0);
    const bad = run(["pr-body", "--file", "bad.md"], fixture.root);
    assert.match(bad.stderr, /no "## Evidence" heading/);
    assert.match(bad.stderr, /no "## Architecture" heading/);
    assert.match(bad.stderr, /no "## Security" heading/);
    assert.match(bad.stderr, /no "\*\*Risk class:\*\*/);
    assert.match(bad.stderr, /no Mermaid diagram/);
    assert.match(run(["pr-body"], fixture.root).stderr, /needs --file/);
    assert.match(
      run(["pr-body", "--file", "none.md"], fixture.root).stderr,
      /none.md does not exist/,
    );
  });

  it("rejects a config with missing fields", () => {
    const fixture = new Fixture({}, { featuresDir: "features" });
    assert.throws(() => run(["check"], fixture.root), /missing or wrong fields/);
  });

  it("runs as a program and sets the exit code", () => {
    const fixture = new Fixture();
    const result = spawnSync(process.execPath, [CLI, "codeowners"], {
      cwd: fixture.root,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /@owner/);
    const failed = spawnSync(process.execPath, [CLI, "check"], {
      cwd: fixture.root,
      encoding: "utf8",
    });
    assert.equal(failed.status, 1);
  });
});
