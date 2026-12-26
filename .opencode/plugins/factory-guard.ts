import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

/**
 * The factory edit guard for OpenCode (spec 003, FR-008). The permission hook blocks an edit to a
 * frozen scenario test, and the hook after a tool run gives the agent the name faults of the files
 * that the tool changed. Both run the factory CLI, as Claude Code and Codex do. A run that cannot
 * start, or that fails for any reason but a fault, lets the edit through: CI stays the authority.
 * OpenCode gives a plugin no logger, so a name check that did not run adds a warning to the result.
 */

const CLI = "tools/factory/src/cli.ts";
const EDIT_TOOLS = new Set(["edit", "write", "patch"]);

interface Location {
  readonly directory: string;
}

interface PermissionEvaluation {
  readonly action: string;
  readonly resources: readonly string[];
  effect: "allow" | "ask" | "deny";
  message?: string;
}

interface TextPart {
  readonly type: string;
  readonly text?: string;
}

interface ToolResult {
  readonly output?: string;
  readonly content?: readonly TextPart[];
}

interface ToolEnd {
  readonly tool: string;
  readonly status: string;
  readonly input: Readonly<Record<string, unknown>>;
  result?: ToolResult;
}

interface PluginContext {
  readonly location: Location;
  readonly permission: {
    hook(name: "evaluate", callback: (event: PermissionEvaluation) => void): Promise<unknown>;
  };
  readonly tool: {
    hook(name: "execute.after", callback: (event: ToolEnd) => void): Promise<unknown>;
  };
}

/**
 * The result of one factory command: its exit code and the reason on standard error. The code
 * `NOT_RUN` means that the command could not run, and `stderr` then holds the reason.
 */
interface FactoryRun {
  readonly code: number;
  readonly stderr: string;
}

const NOT_RUN = -1;

/** The root of the Git repository that holds `directory`, or undefined outside one. */
function findRoot(directory: string): string | undefined {
  const result = spawnSync("git", ["rev-parse", "--show-toplevel"], {
    cwd: directory,
    encoding: "utf8",
  });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

/**
 * Runs a factory command with the hook input on standard input. `directory` is the folder of the
 * session, which a relative path starts from.
 */
function runFactory(
  root: string,
  directory: string,
  args: readonly string[],
  hookInput: object,
): FactoryRun {
  const result = spawnSync("node", [CLI, ...args], {
    cwd: root,
    encoding: "utf8",
    input: JSON.stringify({ cwd: directory, tool_input: hookInput }),
    timeout: 30_000,
  });
  if (result.error !== undefined || (result.status !== 0 && result.status !== 2)) {
    const reason = `${CLI} ${args.join(" ")} did not run: ${result.error?.message ?? `exit ${result.status}`}`;
    console.warn(reason);
    return { code: NOT_RUN, stderr: reason };
  }
  return { code: result.status, stderr: result.stderr };
}

/** The hook input of a tool run: one path, or the body of a patch. */
function toHookInput(input: Readonly<Record<string, unknown>>): object | undefined {
  const path = input["path"];
  if (typeof path === "string") return { filePath: path };
  const patch = input["patchText"];
  return typeof patch === "string" ? { command: patch } : undefined;
}

export default {
  id: "tavola-factory-guard",
  async setup(ctx: PluginContext): Promise<void> {
    const root = findRoot(ctx.location.directory);
    if (root === undefined) return;

    await ctx.permission.hook("evaluate", (event) => {
      if (event.action !== "edit") return;
      const reasons: string[] = [];
      // A resource may be relative to the session folder or to the root, so check both paths.
      const paths = new Set(
        event.resources.flatMap((resource) => [
          resolve(ctx.location.directory, resource),
          resolve(root, resource),
        ]),
      );
      for (const filePath of paths) {
        const run = runFactory(root, ctx.location.directory, ["edit-guard"], { filePath });
        if (run.code === 2) reasons.push(run.stderr.trim());
      }
      if (reasons.length === 0) return;
      event.effect = "deny";
      event.message = reasons.join("\n");
    });

    await ctx.tool.hook("execute.after", (event) => {
      if (event.status !== "completed" || !EDIT_TOOLS.has(event.tool)) return;
      const hookInput = toHookInput(event.input);
      if (hookInput === undefined || event.result === undefined) return;
      const run = runFactory(root, ctx.location.directory, ["names", "--hook"], hookInput);
      if (run.code !== 2 && run.code !== NOT_RUN) return;
      const text =
        run.code === NOT_RUN
          ? `Warning, the name check did not run: ${run.stderr}`
          : run.stderr.trim();
      event.result = {
        output: `${event.result.output ?? ""}\n${text}`,
        content: (event.result.content ?? []).concat({ type: "text", text }),
      };
    });
  },
};
