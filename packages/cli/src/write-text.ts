/** The `text` format of `tavola check`: one `file:line:column: severity rule message` line each. */
import { type FileReport, summarise, writeSummary } from "./report.ts";

export function writeText(files: readonly FileReport[]): string {
  const lines: string[] = [];
  for (const file of files) {
    for (const { location, severity, rule, message } of file.diagnostics) {
      lines.push(
        `${file.uri}:${location.startLine}:${location.startColumn}: ${severity} ${rule} ${message}`,
      );
    }
  }
  lines.push(writeSummary(summarise(files)));
  return `${lines.join("\n")}\n`;
}
