/** The `text` format of `tavola check`: one `file:line:column: severity rule message` line each. */
import { type FileReport, summarise, toShownPath, toShownText, writeSummary } from "./report.ts";

export function writeText(files: readonly FileReport[]): string {
  const lines: string[] = [];
  for (const file of files) {
    for (const { location, severity, rule, message } of file.diagnostics) {
      const place = `${toShownPath(file.uri)}:${location.startLine}:${location.startColumn}`;
      lines.push(`${place}: ${severity} ${rule} ${toShownText(message)}`);
    }
  }
  lines.push(writeSummary(summarise(files)));
  return `${lines.join("\n")}\n`;
}
