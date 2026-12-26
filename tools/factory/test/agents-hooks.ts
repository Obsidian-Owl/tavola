import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { field, isRecord } from "../src/json.ts";
import { Fixture, spec, testMap } from "./fixture.ts";
import { REPO_ROOT } from "./scenarios/names-fixture.ts";

/** One `PreToolUse` entry of `.agents/hooks.json`: its matcher and the command of its handler. */
export interface PreToolUseEntry {
  readonly matcher: string;
  readonly command: string;
}

/** Reads each `PreToolUse` entry of the real `.agents/hooks.json`. */
export function readPreToolUseEntries(): PreToolUseEntry[] {
  const hooks: unknown = JSON.parse(readFileSync(join(REPO_ROOT, ".agents/hooks.json"), "utf8"));
  const groups = isRecord(hooks) ? Object.values(hooks) : [];
  return groups.flatMap((group) => {
    const entries = field(group, "PreToolUse");
    return (Array.isArray(entries) ? entries : []).flatMap((entry) => {
      const matcher = field(entry, "matcher");
      const handlers = field(entry, "hooks");
      const command = field(Array.isArray(handlers) ? handlers[0] : undefined, "command");
      return typeof matcher === "string" && typeof command === "string"
        ? [{ matcher, command }]
        : [];
    });
  });
}

/** The `PreToolUse` command of `.agents/hooks.json` whose matcher matches the tool. */
export function findPreToolUseCommand(tool: string): string {
  const entry = readPreToolUseEntries().find((each) => new RegExp(each.matcher).test(tool));
  if (entry === undefined)
    throw new Error(`no PreToolUse hook in .agents/hooks.json matches ${tool}`);
  return entry.command;
}

/** The feature and the frozen scenario test of the Antigravity fixtures. */
const FEATURE = "features/001-deck-view";
export const FROZEN_TEST = "conformance/t.test.ts";

/** How to build a fixture: with a `cli-tools` link to the real `tools/`, and with `origin/main`. */
export interface FixtureOptions {
  readonly linkCli?: boolean;
  readonly withBase?: boolean;
}

/** A fixture whose red commit froze the scenario test `t.test.ts` of its feature. */
export function fixtureWithFrozenTest(options: FixtureOptions = {}): Fixture {
  const fixture = new Fixture({ [`${FEATURE}/spec.md`]: spec(["S-001"], "draft") });
  if (options.linkCli === true)
    symlinkSync(join(REPO_ROOT, "tools"), join(fixture.root, "cli-tools"));
  if (options.withBase === true) fixture.git("update-ref", "refs/remotes/origin/main", "main");
  fixture.git("checkout", "-q", "-b", "work");
  return fixture
    .write({
      [`${FEATURE}/test-map.json`]: testMap([{ scenario: "S-001", layer: 3, file: FROZEN_TEST }]),
      [FROZEN_TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}
