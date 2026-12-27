/** The Parse stage diagnostics that `parse` gives, with their locations. */
import type { Diagnostic } from "@tavola/schemas";
import type { ByteMap } from "./byte-map.ts";

export type ParseRule =
  | "syntax.encoding"
  | "syntax.bom"
  | "meta.version-unsupported"
  | "limit.exceeded"
  | "fence.info-params"
  | "asset.invalid"
  | "asset.mismatch";

const SEVERITIES: Record<ParseRule, Diagnostic["severity"]> = {
  "syntax.encoding": "error",
  "syntax.bom": "note",
  "meta.version-unsupported": "error",
  "limit.exceeded": "error",
  "fence.info-params": "warning",
  "asset.invalid": "error",
  "asset.mismatch": "error",
};

/** A diagnostic for the code units from `start` to `end` of the decoded text. */
export function report(
  map: ByteMap,
  rule: ParseRule,
  message: string,
  start: number,
  end: number,
): Diagnostic {
  const from = map.lineAndCodePointColumn(start);
  const to = map.lineAndCodePointColumn(end);
  return {
    rule,
    severity: SEVERITIES[rule],
    message,
    location: {
      byteStart: map.byteAt(start),
      byteEnd: map.byteAt(end),
      startLine: from.line,
      startColumn: from.column,
      endLine: to.line,
      endColumn: to.column,
    },
  };
}
