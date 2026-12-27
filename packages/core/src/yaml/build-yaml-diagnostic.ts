import type { Diagnostic } from "@tavola/schemas";
import type { ParseState, YamlStop } from "./parse-state.ts";
import type { YamlTextStart } from "./types.ts";

/** The line and the code point column of an index, from 1, for a text that starts at `startLine`. */
function findLineColumn(
  state: ParseState,
  index: number,
  startLine: number,
): { line: number; column: number } {
  const lineIndex = state.lineOf(index);
  let column = 1;
  for (let i = state.lineStarts[lineIndex] ?? 0; i < index; i += 1) {
    const unit = state.text.charCodeAt(i);
    // A low surrogate ends the code point that its high surrogate began.
    if (unit < 0xdc_00 || unit > 0xdf_ff) column += 1;
  }
  return { line: startLine + lineIndex, column };
}

/** The diagnostic of the stop that ended a parse. The text start moves its location. */
export function buildYamlDiagnostic(
  state: ParseState,
  start: YamlTextStart,
  stop: YamlStop,
): Diagnostic {
  const from = findLineColumn(state, stop.index, start.line);
  const to = findLineColumn(state, stop.end, start.line);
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
