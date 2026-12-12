import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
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
    for (const f of features) {
      for (const t of f.tests) {
        if (!commit.files.includes(t.file)) continue;
        const tokens = byLayer.get(String(t.layer)) ?? new Set<string>();
        tokens.add(`${f.id}/${t.scenario}`);
        byLayer.set(String(t.layer), tokens);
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
        if (exitCode === 0)
          problems.push(
            `${short}: layer ${layer} tests passed before the code existed: ${command}`,
          );
      }
    } finally {
      git(root, ["worktree", "remove", "--force", dir]);
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { runs, problems };
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}
