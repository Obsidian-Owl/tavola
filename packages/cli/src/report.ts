/** The checked files of one `tavola check` run, and the counts that each format prints. */
import type { Diagnostic } from "@tavola/core";

export interface FileReport {
  /** The path as the caller gave it, or `-` for standard input. */
  uri: string;
  sha256: string;
  diagnostics: Diagnostic[];
}

export interface Summary {
  errors: number;
  warnings: number;
  notes: number;
  fixable: number;
}

export function summarise(files: readonly FileReport[]): Summary {
  const summary: Summary = { errors: 0, warnings: 0, notes: 0, fixable: 0 };
  for (const diagnostic of files.flatMap((file) => file.diagnostics)) {
    if (diagnostic.severity === "error") summary.errors += 1;
    else if (diagnostic.severity === "warning") summary.warnings += 1;
    else summary.notes += 1;
    if ((diagnostic.fixes ?? []).length > 0) summary.fixable += 1;
  }
  return summary;
}

function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? "" : "s"}`;
}

/** The summary line of the text and agent formats, such as `1 error, 1 warning.`. */
export function writeSummary(summary: Summary): string {
  const parts = [count(summary.errors, "error"), count(summary.warnings, "warning")];
  if (summary.notes > 0) parts.push(count(summary.notes, "note"));
  return `${parts.join(", ")}.`;
}
