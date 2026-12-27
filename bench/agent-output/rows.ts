// Reads a results file. A later row for the same run replaces an earlier one.
import { existsSync, readFileSync } from "node:fs";

export const RATE_LIMIT = /rate.?limit|usage limit|too many requests|\b429\b|quota|limit reached|hit your .{0,20}limit|try again (?:later|in)/i;

interface RunRow {
  readonly agent: string;
  readonly taskId: string;
  readonly attempt: number;
  readonly agentOk?: boolean;
  readonly files?: number;
  readonly agentText?: string;
}

// A run that a usage limit stopped before any file was written measures nothing, so it runs again.
export function stoppedByLimit(row: RunRow): boolean {
  return row.agentOk === false && row.files === 0 && RATE_LIMIT.test(row.agentText ?? "");
}

export function readRows<T extends RunRow>(file: string): T[] {
  if (!existsSync(file)) {
    return [];
  }
  const byKey = new Map<string, T>();
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (line.trim() !== "") {
      const row = JSON.parse(line) as T;
      byKey.set(`${row.agent}/${row.taskId}/${row.attempt}`, row);
    }
  }
  return [...byKey.values()];
}
