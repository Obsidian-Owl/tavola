import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Fixture, spec, testMap } from "../fixture.ts";
import { field, isRecord } from "../../src/json.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const CLI = join(REPO_ROOT, "tools/factory/src/cli.ts");
const HOOKS_FILE = join(REPO_ROOT, ".agents/hooks.json");
const BOOTSTRAP = join(REPO_ROOT, ".agents/bootstrap-cloud.sh");
const FEATURE = "features/001-deck-view";
const FROZEN_TEST = "conformance/t.test.ts";

/** A fixture whose red commit froze the scenario test `t.test.ts` of its feature. */
function fixtureWithFrozenTest(): Fixture {
  const fixture = new Fixture({ [`${FEATURE}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("checkout", "-q", "-b", "work");
  return fixture
    .write({
      [`${FEATURE}/test-map.json`]: testMap([{ scenario: "S-001", layer: 3, file: FROZEN_TEST }]),
      [FROZEN_TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** The `PreToolUse` input of an Antigravity file tool, with the fields of its hooks docs. */
function antigravityInput(root: string, tool: string, path: string): string {
  return JSON.stringify({
    conversationId: "ec33ebf9-0cba-4100-8142-c61503f6c587",
    hookEventName: "PreToolUse",
    cwd: root,
    workspacePaths: [root],
    stepIdx: 4,
    toolCall: { id: "toolu_01", name: tool, args: { Path: path, Content: "x" } },
  });
}

/** The decision and reason that a hook printed on standard output, as text. */
function decisionOf(stdout: string): { decision: unknown; reason: string } {
  const text = stdout.trim();
  const output: unknown = text.length === 0 ? {} : JSON.parse(text);
  const reason = field(output, "reason");
  return { decision: field(output, "decision"), reason: typeof reason === "string" ? reason : "" };
}

/** The `PreToolUse` command of `.agents/hooks.json` whose matcher matches the tool. */
function preToolCommand(tool: string): string {
  const hooks: unknown = JSON.parse(readFileSync(HOOKS_FILE, "utf8"));
  const groups = isRecord(hooks) ? Object.values(hooks) : [];
  for (const group of groups) {
    const entries = field(group, "PreToolUse");
    for (const entry of Array.isArray(entries) ? entries : []) {
      const matcher = field(entry, "matcher");
      const handlers = field(entry, "hooks");
      const command = field(Array.isArray(handlers) ? handlers[0] : undefined, "command");
      if (
        typeof matcher === "string" &&
        new RegExp(matcher).test(tool) &&
        typeof command === "string"
      ) {
        return command;
      }
    }
  }
  throw new Error(`no PreToolUse hook in .agents/hooks.json matches ${tool}`);
}

/** A temporary folder that holds only a link to `git`, for a `PATH` with no `node`. */
function folderWithOnlyGit(): string {
  const folder = mkdtempSync(join(tmpdir(), "only-git-"));
  const gitPath = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  symlinkSync(gitPath, join(folder, "git"));
  return folder;
}

/** The tools that the bootstrap runs before it extracts the archive, apart from `curl`. */
const BOOTSTRAP_TOOLS = ["uname", "mktemp", "rm", "sha256sum", "tar", "mkdir", "install"];

/**
 * A temporary folder with a stub `curl` that writes bytes that are not the `mise` archive, and
 * links to the other tools of the bootstrap. A `PATH` of only this folder holds no `mise`, even
 * on a host with `mise` in a system folder.
 */
function folderWithStubCurl(): string {
  const folder = mkdtempSync(join(tmpdir(), "stub-curl-"));
  const stub = join(folder, "curl");
  writeFileSync(
    stub,
    [
      "#!/bin/sh",
      'while [ "$#" -gt 0 ]; do',
      '  if [ "$1" = "-o" ]; then printf "not mise" > "$2"; shift; fi',
      "  shift",
      "done",
      "",
    ].join("\n"),
  );
  chmodSync(stub, 0o755);
  for (const tool of BOOTSTRAP_TOOLS) {
    const found = spawnSync("/bin/sh", ["-c", `command -v ${tool}`], { encoding: "utf8" });
    const toolPath = found.stdout.trim();
    if (toolPath.length > 0) symlinkSync(toolPath, join(folder, tool));
  }
  return folder;
}

describe("edit guard in Antigravity", () => {
  it("006/S-001 an Antigravity edit_file of a frozen scenario test gets a deny decision", () => {
    const fixture = fixtureWithFrozenTest();
    const run = spawnSync(process.execPath, [CLI, "edit-guard", "--base", "main", "--json"], {
      cwd: fixture.root,
      encoding: "utf8",
      input: antigravityInput(fixture.root, "edit_file", FROZEN_TEST),
    });
    assert.equal(run.status, 0, run.stderr);
    const result = decisionOf(run.stdout);
    assert.equal(result.decision, "deny", `standard output: ${run.stdout}`);
    assert.match(
      result.reason,
      /conformance\/t\.test\.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(result.reason, /\/speckit-specify/);
  });

  it("006/S-002 the Antigravity hook denies a write_file when the guard cannot run", () => {
    const fixture = fixtureWithFrozenTest();
    const home = mkdtempSync(join(tmpdir(), "home-"));
    const run = spawnSync("/bin/sh", ["-c", preToolCommand("write_file")], {
      cwd: fixture.root,
      encoding: "utf8",
      env: { HOME: home, PATH: folderWithOnlyGit() },
      input: antigravityInput(fixture.root, "write_file", FROZEN_TEST),
    });
    assert.equal(run.status, 0, run.stderr);
    const result = decisionOf(run.stdout);
    assert.equal(result.decision, "deny", `standard output: ${run.stdout}`);
    assert.match(result.reason, /could not run/);
  });
});

describe("cloud bootstrap for Antigravity remote agents", () => {
  it("006/S-003 the bootstrap refuses a mise archive whose SHA-256 differs from the pin", () => {
    const home = mkdtempSync(join(tmpdir(), "home-"));
    const work = mkdtempSync(join(tmpdir(), "work-"));
    mkdirSync(join(home, ".local/bin"), { recursive: true });
    assert.ok(existsSync(BOOTSTRAP), ".agents/bootstrap-cloud.sh does not exist");
    const run = spawnSync("/bin/sh", [BOOTSTRAP], {
      cwd: work,
      encoding: "utf8",
      env: { HOME: home, PATH: folderWithStubCurl() },
    });
    assert.notEqual(run.status, 0, run.stdout);
    assert.match(run.stderr, /FAILED|did not match/i);
    assert.equal(existsSync(join(home, ".local/bin/mise")), false);
  });
});
