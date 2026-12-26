import { readFileSync } from "node:fs";
import { join } from "node:path";
import { field, isRecord } from "../src/json.ts";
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
