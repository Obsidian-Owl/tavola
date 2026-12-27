import type { Diagnostic } from "@tavola/schemas";
import type { ParseState, YamlStop } from "./parse-state.ts";
import type { YamlTextStart } from "./types.ts";

/** The line and the code point column of an index, from 1, for a text that starts at `startLine`. */
function findLineColumn(
  text: string,
  index: number,
  startLine: number,
): { line: number; column: number } {
  let line = startLine;
  let lineStart = 0;
  for (let i = 0; i < index; i += 1) {
    const char = text.charAt(i);
    // CRLF is one line end, so its CR does not count.
    if (char === "\n" || (char === "\r" && text.charAt(i + 1) !== "\n")) {
      line += 1;
      lineStart = i + 1;
    }
  }
  let column = 1;
  for (let i = lineStart; i < index; i += 1) {
    const unit = text.charCodeAt(i);
    // A low surrogate ends the code point that its high surrogate began.
    if (unit < 0xdc_00 || unit > 0xdf_ff) column += 1;
  }
  return { line, column };
}

/** The diagnostic of the stop that ended a parse. The text start moves its location. */
export function buildYamlDiagnostic(
  state: ParseState,
  start: YamlTextStart,
  stop: YamlStop,
): Diagnostic {
  const from = findLineColumn(state.text, stop.index, start.line);
  const to = findLineColumn(state.text, stop.end, start.line);
  return {
    rule: stop.rule,
    severity: "error",
    message: stop.message,
    help: stop.help,
    location: {
      ...state.span(stop.index, stop.end),
      startLine: from.line,
      startColumn: from.column,
      endLine: to.line,
      endColumn: to.column,
      pointer: stop.pointer,
    },
  };
}
