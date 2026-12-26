// Prints the EXP-01 numbers that report.md needs (FR-009): each rate with its 95% Wilson
// interval and verdict, for each agent and for both together.
// Usage: node report.ts results.jsonl [fix-checks.json]
import { existsSync, readFileSync } from "node:fs";
import { TRAPS } from "./traps.ts";

interface Row {
  readonly agent: string;
  readonly cliVersion: string;
  readonly model?: string;
  readonly taskId: string;
  readonly kind: string;
  readonly attempt: number;
  readonly files: number;
  readonly retries: number;
  readonly startedAt: string;
  readonly valid: boolean;
  readonly validAfterRepair: boolean;
  readonly diagnostics?: { rule: string; severity: string }[];
  readonly traps?: string[];
  readonly markers?: { right: boolean; reason?: string; intended: { marker: string } }[];
  readonly rounds?: { round: number; errorCount: number }[];
}

export function wilson(count: number, total: number): { rate: number; low: number; high: number } {
  if (total === 0) {
    return { rate: 0, low: 0, high: 0 };
  }
  const z = 1.959964;
  const rate = count / total;
  const denominator = 1 + (z * z) / total;
  const centre = (rate + (z * z) / (2 * total)) / denominator;
  const margin = (z * Math.sqrt((rate * (1 - rate)) / total + (z * z) / (4 * total * total))) / denominator;
  return { rate, low: Math.max(0, centre - margin), high: Math.min(1, centre + margin) };
}

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

export function renderRate(label: string, count: number, total: number, target: number): string {
  const { rate, low, high } = wilson(count, total);
  const verdict = rate >= target ? "meets" : "misses";
  const flag = low < target && high >= target ? " (interval holds the target)" : "";
  return `| ${label} | ${count} of ${total} | ${percent(rate)} | ${percent(low)} to ${percent(high)} | ${percent(target)} | ${verdict}${flag} |`;
}

export function renderReport(rows: readonly Row[], fixChecks: readonly { source: string; wrong: boolean; ruleId: string; reason?: string }[]): string {
  const out: string[] = [];
  const groups: [string, readonly Row[]][] = [...new Set(rows.map((row) => row.agent))].map((agent) => [agent, rows.filter((row) => row.agent === agent)]);
  groups.push(["both", rows]);
  out.push("## Runs", "", "| Agent | CLI version | Model | Runs | Retries | First run | Last run |", "|---|---|---|---|---|---|---|");
  for (const [agent, list] of groups.slice(0, -1)) {
    const dates = list.map((row) => row.startedAt).sort();
    out.push(`| ${agent} | ${[...new Set(list.map((row) => row.cliVersion))].join(", ")} | ${[...new Set(list.map((row) => row.model ?? "unknown"))].join(", ")} | ${list.length} | ${list.reduce((total, row) => total + row.retries, 0)} | ${dates[0]?.slice(0, 10)} | ${dates.at(-1)?.slice(0, 10)} |`);
  }
  const table = ["| Group | Count | Rate | 95% interval | Target | Verdict |", "|---|---|---|---|---|---|"];
  out.push("", "## Before repair (S-001)", "", ...table);
  for (const [agent, list] of groups) {
    out.push(renderRate(agent, list.filter((row) => row.valid).length, list.length, 0.95));
  }
  out.push("", `Runs with no file or more than one file: ${rows.filter((row) => row.files !== 1).length}.`);
  out.push("", "## After repair (S-002)", "", ...table);
  for (const [agent, list] of groups) {
    out.push(renderRate(agent, list.filter((row) => row.validAfterRepair).length, list.length, 0.99));
  }
  out.push("", "| Group | Valid at draft | After `--fix` | After round 1 | After round 2 | After round 3 | Still invalid |", "|---|---|---|---|---|---|---|");
  for (const [agent, list] of groups) {
    const stage = (row: Row): string => {
      if (row.valid) {
        return "draft";
      }
      const rounds = row.rounds ?? [];
      const first = rounds.find((round) => round.errorCount === 0);
      return first === undefined ? "invalid" : `r${first.round}`;
    };
    const counts = ["draft", "r0", "r1", "r2", "r3", "invalid"].map((name) => list.filter((row) => stage(row) === name).length);
    out.push(`| ${agent} | ${counts.join(" | ")} |`);
  }
  const deckRows = rows.filter((row) => row.kind === "deck");
  out.push("", "## Markers (S-003)", "", ...table);
  for (const [agent, list] of groups) {
    const markers = list.filter((row) => row.kind === "deck").flatMap((row) => row.markers ?? []);
    out.push(renderRate(agent, markers.filter((marker) => marker.right).length, markers.length, 0.95));
  }
  const reasons = new Map<string, number>();
  for (const marker of deckRows.flatMap((row) => row.markers ?? []).filter((item) => !item.right)) {
    const key = `${marker.intended.marker}: ${marker.reason}`;
    reasons.set(key, (reasons.get(key) ?? 0) + 1);
  }
  out.push("", "| Wrong marker | Count |", "|---|---|", ...[...reasons].sort((left, right) => right[1] - left[1]).map(([key, count]) => `| ${key} | ${count} |`));
  out.push("", "## Fixes (S-004)", "");
  const wrong = fixChecks.filter((check) => check.wrong);
  out.push(`${fixChecks.length} machineApplicable fixes: ${fixChecks.filter((check) => check.source === "agent").length} from agent files, ${fixChecks.filter((check) => check.source === "seeded").length} seeded. Wrong: ${wrong.length}. Target: 0.`);
  const byRule = new Map<string, [number, number]>();
  for (const check of fixChecks) {
    const [total, bad] = byRule.get(check.ruleId) ?? [0, 0];
    byRule.set(check.ruleId, [total + 1, bad + (check.wrong ? 1 : 0)]);
  }
  out.push("", "| Rule | Fixes | Wrong |", "|---|---|---|", ...[...byRule].map(([rule, [total, bad]]) => `| \`${rule}\` | ${total} | ${bad} |`));
  out.push("", "## Syntax traps (S-005)", "", "Each count is the number of drafts with that trap.", "", `| Trap | ${groups.map(([agent]) => agent).join(" | ")} |`, `|---|${groups.map(() => "---").join("|")}|`);
  for (const trap of TRAPS) {
    out.push(`| ${trap} | ${groups.map(([, list]) => list.filter((row) => (row.traps ?? []).includes(trap)).length).join(" | ")} |`);
  }
  out.push("", "## Error rules in drafts", "", `| Rule | ${groups.map(([agent]) => agent).join(" | ")} |`, `|---|${groups.map(() => "---").join("|")}|`);
  const rules = [...new Set(rows.flatMap((row) => (row.diagnostics ?? []).filter((item) => item.severity === "error").map((item) => item.rule)))].sort();
  for (const rule of rules) {
    out.push(`| \`${rule}\` | ${groups.map(([, list]) => list.filter((row) => (row.diagnostics ?? []).some((item) => item.rule === rule && item.severity === "error")).length).join(" | ")} |`);
  }
  out.push("", "Each count in this table is the number of drafts with that rule.");
  return out.join("\n");
}

if (process.argv[1]?.endsWith("report.ts")) {
  const input = process.argv[2] ?? "results.jsonl";
  const fixFile = process.argv[3] ?? "fix-checks.json";
  const rows = readFileSync(input, "utf8").split("\n").filter((line) => line.trim() !== "").map((line) => JSON.parse(line) as Row);
  const fixChecks = existsSync(fixFile) ? JSON.parse(readFileSync(fixFile, "utf8")) : [];
  process.stdout.write(`${renderReport(rows, fixChecks)}\n`);
}
