/** The `json` and `jsonl` formats of `tavola check` (diagnostic §JSON output). */
import { type FileReport, summarise, toShownJson } from "./report.ts";

export function writeJson(files: readonly FileReport[]): string {
  const report = {
    format: "tavola-diagnostics",
    version: "1.0",
    files: files.map(({ uri, sha256, diagnostics }) => ({ uri, sha256, diagnostics })),
    summary: summarise(files),
  };
  return `${toShownJson(JSON.stringify(report, undefined, 2))}\n`;
}

/** One diagnostic on each line, with the file in `location.uri`. */
export function writeJsonLines(files: readonly FileReport[]): string {
  const lines = files.flatMap((file) =>
    file.diagnostics.map((diagnostic) =>
      JSON.stringify({ ...diagnostic, location: { uri: file.uri, ...diagnostic.location } }),
    ),
  );
  return lines.length === 0 ? "" : `${toShownJson(lines.join("\n"))}\n`;
}
