import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { constants, tmpdir } from "node:os";
import { join } from "node:path";
import type { FactoryConfig } from "./config.ts";
import type { Feature } from "./features.ts";
import { commits, git } from "./git.ts";
import { isRedCommit } from "./guard.ts";

interface RedRun {
  readonly commit: string;
  readonly layer: string;
  readonly command: string;
  readonly exitCode: number;
}

export interface RedFirstResult {
  readonly runs: readonly RedRun[];
  readonly problems: readonly string[];
}

/** Runs the scenario tests of each red commit at that commit, and expects them to fail. */
export function checkRedFirst(
  root: string,
  config: FactoryConfig,
  features: readonly Feature[],
  base: string,
): RedFirstResult {
  const runs: RedRun[] = [];
  const problems: string[] = [];
  for (const commit of commits(root, base).filter(isRedCommit)) {
    const short = commit.sha.slice(0, 8);
    const byLayer = new Map<string, Set<string>>();
    for (const feature of features) {
      for (const ref of feature.tests) {
        if (!commit.files.includes(ref.file)) continue;
        const tokens = byLayer.get(String(ref.layer)) ?? new Set<string>();
        tokens.add(`${feature.id}/${ref.scenario}`);
        byLayer.set(String(ref.layer), tokens);
      }
    }
    if (byLayer.size === 0) {
      problems.push(`${short}: red commit adds no test that a test map names`);
      continue;
    }
    const dir = mkdtempSync(join(tmpdir(), "factory-red-"));
    try {
      git(root, ["worktree", "add", "--detach", dir, commit.sha]);
      if (existsSync(join(root, "node_modules")))
        symlinkSync(join(root, "node_modules"), join(dir, "node_modules"));
      for (const [layer, tokens] of byLayer) {
        const template = config.layerCommands[layer];
        if (template === undefined) {
          problems.push(`${short}: no command for layer ${layer} in layerCommands`);
          continue;
        }
        const command = template.replaceAll("{grep}", shellQuote([...tokens].toSorted().join("|")));
        const result = spawnSync("sh", ["-c", command], { cwd: dir, encoding: "utf8" });
        const exitCode = result.status ?? 1;
        runs.push({ commit: short, layer, command, exitCode });
        problems.push(...redProblems(`${short}: layer ${layer}`, result, tokens, command));
      }
    } finally {
      git(root, ["worktree", "remove", "--force", dir]);
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { runs, problems };
}

/**
 * A red run counts only when the scenario tests themselves fail. A run that a signal stops,
 * or that fails before it reports each scenario test (a syntax error, a bad import, no
 * matching test), proves nothing. The runner must name each scenario token in its output.
 */
function redProblems(
  where: string,
  result: { status: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string },
  tokens: ReadonlySet<string>,
  command: string,
): string[] {
  const signal = result.signal ?? signalOfShellExit(result.status);
  if (signal !== undefined) return [`${where} was stopped by ${signal}: ${command}`];
  if (result.status === 0) return [`${where} tests passed before the code existed: ${command}`];
  const output = `${result.stdout}\n${result.stderr}`;
  return [...tokens]
    .filter((token) => !output.includes(token))
    .map(
      (token) =>
        `${where} output does not name ${token}, so it may have failed before the test ran: ${command}`,
    );
}

/** A shell reports a child that a signal stopped with the exit code 128 plus the signal number. */
function signalOfShellExit(status: number | null): string | undefined {
  if (status === null || status <= 128) return undefined;
  return Object.entries(constants.signals).find(
    ([, signalNumber]) => signalNumber === status - 128,
  )?.[0];
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}
