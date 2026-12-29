/**
 * `locate`: findings to diagnostics with their full location, `url` and `fingerprint`
 * ([diagnostic §field rules](docs/spec/diagnostic.md)). One sweep over the text gives every
 * line and code point column, so many findings on one long line stay linear (S-009).
 */
import { hashSha256 } from "@tavola/assets";
import type { Diagnostic } from "@tavola/schemas";
import { encodeUtf8, type DiagnosticDraft } from "./context.ts";

const RULE_URL = "https://obsidian-owl.github.io/tavola/rules/";
const SNIPPET_LIMIT = 120;
const FINGERPRINT_LENGTH = 16;

interface Place {
  unit: number;
  line: number;
  column: number;
}

/** The place of each byte offset in `bytes`, from one sweep over the text. */
function findPlaces(text: string, unitBytes: Uint32Array, bytes: number[]): Map<number, Place> {
  const targets = [...new Set(bytes)].toSorted((left, right) => left - right);
  const places = new Map<number, Place>();
  let unit = 0;
  let line = 1;
  let column = 1;
  for (const target of targets) {
    while (unit < text.length && (unitBytes[unit] ?? 0) < target) {
      const char = text.charCodeAt(unit);
      const isLineEnd = char === 0x0a || (char === 0x0d && text.charCodeAt(unit + 1) !== 0x0a);
      if (isLineEnd) {
        line += 1;
        column = 1;
      } else if (char < 0xdc_00 || char > 0xdf_ff) {
        // A low surrogate ends the code point that its high surrogate began.
        column += 1;
      }
      unit += 1;
    }
    places.set(target, { unit, line, column });
  }
  return places;
}

/** The first line of the source text, cut to the snippet limit without splitting a code point. */
function findSnippet(text: string, start: number, end: number): string {
  let snippet = text.slice(start, Math.min(end, start + SNIPPET_LIMIT));
  const lineEnd = snippet.search(/[\r\n]/);
  if (lineEnd !== -1) snippet = snippet.slice(0, lineEnd);
  const last = snippet.charCodeAt(snippet.length - 1);
  return last >= 0xd8_00 && last <= 0xdb_ff ? snippet.slice(0, -1) : snippet;
}

/** The page of a rule on the rules site. */
export function toRuleUrl(rule: string): string {
  return `${RULE_URL}${rule}`;
}

function findFingerprint(rule: string, block: string, pointer: string, snippet: string): string {
  const input = encodeUtf8([rule, block, pointer, snippet].join("\n"));
  return hashSha256(input).slice(0, FINGERPRINT_LENGTH);
}

/** The diagnostics of `findings`, in the order of the findings. */
export function locate(
  text: string,
  unitBytes: Uint32Array,
  findings: readonly (DiagnosticDraft & { severity: Diagnostic["severity"] })[],
): Diagnostic[] {
  const places = findPlaces(
    text,
    unitBytes,
    findings.flatMap((finding) => [finding.start, finding.end]),
  );
  return findings.map((finding) => {
    const from = places.get(finding.start) ?? { unit: 0, line: 1, column: 1 };
    const to = places.get(finding.end) ?? from;
    const snippet = findSnippet(text, from.unit, to.unit);
    const location: Diagnostic["location"] = {
      byteStart: finding.start,
      byteEnd: finding.end,
      startLine: from.line,
      startColumn: from.column,
      endLine: to.line,
      endColumn: to.column,
    };
    if (finding.block !== undefined) location.block = finding.block;
    if (finding.pointer !== undefined) location.pointer = finding.pointer;
    location.snippet = snippet;
    const diagnostic: Diagnostic = {
      rule: finding.rule,
      severity: finding.severity,
      message: finding.message,
      location,
    };
    if (finding.help !== undefined) diagnostic.help = finding.help;
    diagnostic.url = toRuleUrl(finding.rule);
    diagnostic.fingerprint = findFingerprint(
      finding.rule,
      finding.block ?? "",
      finding.pointer ?? "",
      snippet,
    );
    return diagnostic;
  });
}
