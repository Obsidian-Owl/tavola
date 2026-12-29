/** The checked files of one `tavola check` run, and the counts that each format prints. */
import type { Diagnostic } from "@tavola/core";

export interface FileReport {
  /** The path as the caller gave it, or `-` for standard input. */
  uri: string;
  sha256: string;
  diagnostics: Diagnostic[];
}

/**
 * Controls, format characters such as bidi controls, line separators, surrogates, private use,
 * unassigned and default ignorable code points, and the blank braille cell (SEC-01). The user
 * docs of SL-71 use the same class.
 */
const HIDDEN =
  /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}\p{Co}\p{Cn}\p{Default_Ignorable_Code_Point}\u2800]/gu;

/** The `[` of the legacy `##[command]` form, which the Actions runner finds anywhere in a line. */
const LEGACY_COMMAND = /##\[/g;

/**
 * File text for a terminal or a log: each hidden code point shows as a marker such as
 * `⟦U+001B⟧`, so a file cannot write escapes, new lines or workflow commands into a report.
 * The `[` of each `##[` shows as a marker too, for the legacy command form.
 */
export function toShownText(text: string): string {
  return text
    .replaceAll(HIDDEN, (char) => {
      const code = (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
      return `⟦U+${code}⟧`;
    })
    .replaceAll(LEGACY_COMMAND, "##⟦U+005B⟧");
}

/**
 * A file path for the start of a report line. The Actions runner trims leading white space and
 * then reads `::` as a workflow command. So a path that starts with white space or `:` gets `./`
 * first (SEC-01).
 */
export function toShownPath(uri: string): string {
  const shown = toShownText(uri);
  return /^[\s\u0085:]/u.test(shown) ? `./${shown}` : shown;
}

/**
 * JSON text for standard output. A `##[` can stand only in a string, so `\u005b` there keeps the
 * value and stops the legacy command form.
 */
export function toShownJson(json: string): string {
  return json.replaceAll(LEGACY_COMMAND, "##\\u005b");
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
