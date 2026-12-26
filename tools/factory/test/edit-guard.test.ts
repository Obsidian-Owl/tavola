import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";

function repoWithRed(): Fixture {
  const fixture = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("checkout", "-q", "-b", "work");
  return fixture
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** Runs the edit guard as the Claude Code PreToolUse hook runs it: JSON on standard input. */
const guard = (fixture: Fixture, file: string) =>
  run(["edit-guard", "--base", "main"], fixture.root, {
    stdin: JSON.stringify({
      tool_name: "Edit",
      tool_input: { file_path: join(fixture.root, file) },
    }),
  });

describe("edit guard hook", () => {
  it("blocks an edit to a scenario test after its red commit", () => {
    const result = guard(repoWithRed(), TEST);
    assert.equal(result.code, 2);
    assert.match(
      result.stderr,
      /conformance\/browser\/deck.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(result.stderr, /\/speckit-specify/);
  });

  it("blocks an edit to the test map after the red commit", () => {
    assert.equal(guard(repoWithRed(), `${FEATURE_DIR}/test-map.json`).code, 2);
  });

  it("allows the edit once the spec changes after the red commit", () => {
    const fixture = repoWithRed().write({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(guard(fixture, TEST).code, 0);
  });

  it("allows an edit to a scenario test before any red commit", () => {
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: "",
    });
    fixture.git("checkout", "-q", "-b", "work");
    assert.equal(guard(fixture, TEST).code, 0);
  });

  it("allows an edit to any other file, and ignores input with no file path", () => {
    const fixture = repoWithRed();
    assert.equal(guard(fixture, "packages/view/src/deck.ts").code, 0);
    assert.equal(run(["edit-guard"], fixture.root, { stdin: "{}" }).code, 0);
  });

  it("allows a patch that changes no frozen file", () => {
    const fixture = repoWithRed();
    const command = "*** Begin Patch\n*** Update File: packages/view/src/deck.ts\n*** End Patch";
    const result = run(["edit-guard", "--base", "main"], fixture.root, {
      stdin: JSON.stringify({ tool_name: "apply_patch", tool_input: { command } }),
    });
    assert.equal(result.code, 0);
  });

  it("blocks a patch that moves a frozen test, and names the old path", () => {
    const fixture = repoWithRed();
    const command = `*** Update File: ${TEST}\n*** Move to: conformance/browser/moved.ts`;
    const result = run(["edit-guard", "--base", "main"], fixture.root, {
      stdin: JSON.stringify({ tool_name: "apply_patch", tool_input: { command } }),
    });
    assert.equal(result.code, 2);
    assert.match(result.stderr, /conformance\/browser\/deck.ts is a scenario test/);
  });

  it("blocks a relative patch path from a session in a subfolder of the root (R1-SEC-01)", () => {
    const fixture = repoWithRed();
    const command = "*** Begin Patch\n*** Update File: ./deck.ts\n*** End Patch";
    const result = run(["edit-guard", "--base", "main"], fixture.root, {
      stdin: JSON.stringify({
        cwd: join(fixture.root, "conformance/browser"),
        tool_name: "apply_patch",
        tool_input: { command },
      }),
    });
    assert.equal(result.code, 2);
    assert.match(result.stderr, /conformance\/browser\/deck.ts is a scenario test/);
  });

  it("allows an edit when the input is not valid JSON", () => {
    const result = run(["edit-guard"], repoWithRed().root, { stdin: "not json" });
    assert.equal(result.code, 0);
  });

  it("blocks a patch that Codex sends through the shell tool as a heredoc", () => {
    const fixture = repoWithRed();
    const command = `apply_patch <<'PATCH'\n*** Begin Patch\n*** Update File: ${TEST}\n*** End Patch\nPATCH`;
    const result = run(["edit-guard", "--base", "main"], fixture.root, {
      stdin: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    });
    assert.equal(result.code, 2);
    assert.match(result.stderr, /conformance\/browser\/deck.ts is a scenario test/);
  });

  it("allows an ordinary shell command that names a frozen test", () => {
    const fixture = repoWithRed();
    const result = run(["edit-guard", "--base", "main"], fixture.root, {
      stdin: JSON.stringify({ tool_name: "Bash", tool_input: { command: `cat ${TEST}` } }),
    });
    assert.equal(result.code, 0);
  });
});

/** Runs the edit guard as the Antigravity hook runs it: with `--json`. */
const antigravity = (fixture: Fixture, stdin: string) =>
  run(["edit-guard", "--base", "main", "--json"], fixture.root, { stdin });

describe("edit guard with --json, for Antigravity", () => {
  it("prints {} and exits 0 for an edit to a file that is not frozen", () => {
    const fixture = repoWithRed();
    const stdin = JSON.stringify({
      cwd: fixture.root,
      toolCall: { name: "write_file", args: { Path: "packages/view/src/deck.ts" } },
    });
    const result = antigravity(fixture, stdin);
    assert.equal(result.code, 0);
    assert.equal(result.stdout, "{}\n");
  });

  it("prints {} and exits 0 for bad JSON", () => {
    const result = antigravity(repoWithRed(), "not json");
    assert.equal(result.code, 0);
    assert.equal(result.stdout, "{}\n");
  });
});
