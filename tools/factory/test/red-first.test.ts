import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { BASE_CONFIG, Fixture, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";
// A stand-in test runner: the scenario passes only when the implementation file exists.
// Like a real runner, it names each failed test.
const RUNNER = [
  'import { existsSync } from "node:fs";',
  'if (existsSync("packages/view/deck.js")) process.exit(0);',
  "console.log(`x ${process.argv[2]} a: element not found`);",
  "process.exit(1);",
].join("\n");
// A runner that fails before any test runs, as a syntax error does.
const BROKEN = 'console.error("SyntaxError: Unexpected token");\nprocess.exit(1);\n';
// A runner that a signal stops.
const KILLED = 'process.kill(process.pid, "SIGKILL");\n';

function repoWithRunner(config: object = BASE_CONFIG, runner = RUNNER): Fixture {
  const fixture = new Fixture(
    { [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"), "run-tests.mjs": runner },
    config,
  );
  fixture.git("checkout", "-q", "-b", "work");
  return fixture;
}

const redFiles = {
  [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
  [TEST]: 'test("001/S-001 a", () => {});\n',
};

describe("red-first", () => {
  it("passes when the tests fail at the red commit and the code comes later", () => {
    const fixture = repoWithRunner()
      .write(redFiles)
      .commit("test\n\nFactory-Step: red")
      .write({ "packages/view/deck.js": "" })
      .commit("feat");
    mkdirSync(join(fixture.root, "node_modules"));
    const result = run(["red-first", "--base", "main"], fixture.root);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /layer 5: exit 1: node run-tests.mjs '001\/S-001'/);
  });

  it("fails when the tests already pass at the red commit", () => {
    const fixture = repoWithRunner()
      .write({ "packages/view/deck.js": "" })
      .commit("code first")
      .write(redFiles)
      .commit("test\n\nFactory-Step: red");
    const result = run(["red-first", "--base", "main"], fixture.root);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /tests passed before the code existed/);
  });

  it("fails a red run whose output does not name the scenario, such as a syntax error", () => {
    const fixture = repoWithRunner(BASE_CONFIG, BROKEN)
      .write(redFiles)
      .commit("test\n\nFactory-Step: red");
    const result = run(["red-first", "--base", "main"], fixture.root);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /layer 5 output does not name 001\/S-001/);
  });

  it("fails a red run that a signal stopped", () => {
    const fixture = repoWithRunner(BASE_CONFIG, KILLED)
      .write(redFiles)
      .commit("test\n\nFactory-Step: red");
    const result = run(["red-first", "--base", "main"], fixture.root);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /layer 5 was stopped by SIGKILL/);
  });

  it("fails a red commit with no mapped test, and a layer with no command", () => {
    const noMap = repoWithRunner()
      .write({ [TEST]: "x\n" })
      .commit("test\n\nFactory-Step: red");
    assert.match(
      run(["red-first", "--base", "main"], noMap.root).stderr,
      /adds no test that a test map names/,
    );
    const noCommand = repoWithRunner({ ...BASE_CONFIG, layerCommands: {} })
      .write(redFiles)
      .commit("test\n\nFactory-Step: red");
    assert.match(
      run(["red-first", "--base", "main"], noCommand.root).stderr,
      /no command for layer 5/,
    );
  });

  it("needs --base", () => {
    const result = run(["red-first"], new Fixture().root);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /red-first needs --base REF/);
  });
});
