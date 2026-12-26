// `--fix` and the fix check of FR-008. `applyFixes` applies the machineApplicable fixes, at
// most 10 passes (pins §10). `checkFix` applies one fix alone and says whether it is wrong.
import { type CheckOptions, checkFile, countErrors, type Diagnostic, type Edit, type Fix } from "./check.ts";

export function applyEdits(text: string, edits: readonly Edit[]): string {
  const sorted = [...edits].sort((left, right) => right.start - left.start);
  let result = text;
  for (const edit of sorted) {
    result = result.slice(0, edit.start) + edit.newText + result.slice(edit.end);
  }
  return result;
}

function overlaps(left: readonly Edit[], right: readonly Edit[]): boolean {
  return left.some((one) => right.some((two) => one.start < two.end + 1 && two.start < one.end + 1));
}

export function machineFix(diagnostic: Diagnostic): Fix | undefined {
  return diagnostic.fixes.find((fix) => fix.applicability === "machineApplicable");
}

export function applyFixes(text: string, options: CheckOptions = {}): { text: string; passes: number; applied: Diagnostic[] } {
  let current = text;
  const applied: Diagnostic[] = [];
  for (let pass = 1; pass <= 10; pass += 1) {
    const diagnostics = checkFile(current, options);
    const chosen: Edit[][] = [];
    for (const diagnostic of diagnostics) {
      const fix = machineFix(diagnostic);
      if (fix !== undefined && !chosen.some((edits) => overlaps(edits, fix.edits))) {
        chosen.push([...fix.edits]);
        applied.push(diagnostic);
      }
    }
    if (chosen.length === 0) {
      return { text: current, passes: pass - 1, applied };
    }
    current = applyEdits(current, chosen.flat());
  }
  return { text: current, passes: 10, applied };
}

// The words of a file without fence lines and ids, so a fix may change only those.
export function contentWords(text: string): string {
  return text
    .split("\n")
    .filter((line) => !/^\s{0,3}(`{3,}|~{3,})/.test(line) && !/^\s*id:\s/.test(line) && !/^---\s*$/.test(line))
    .join("\n")
    .replace(/<!--\s*id:[^>]*-->/g, "")
    .replace(/\{#[^}\s]*\}/g, "")
    .split(/\s+/)
    .filter((word) => word !== "")
    .join(" ");
}

export type FixVerdict = { wrong: false } | { wrong: true; reason: "stays" | "new-error" | "text-changed" };

function countByRule(diagnostics: readonly Diagnostic[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const diagnostic of diagnostics) {
    counts.set(diagnostic.rule, (counts.get(diagnostic.rule) ?? 0) + 1);
  }
  return counts;
}

function isGuarded(diagnostic: Diagnostic): boolean {
  return diagnostic.rule.startsWith("fence.");
}

// The line ranges of the fixed text that hold an edit.
function editedLineRanges(fixed: string, edits: readonly Edit[]): [number, number][] {
  const sorted = [...edits].sort((left, right) => left.start - right.start);
  let shift = 0;
  return sorted.map((edit) => {
    const start = edit.start + shift;
    const end = start + edit.newText.length;
    shift += edit.newText.length - (edit.end - edit.start);
    const lineStart = fixed.lastIndexOf("\n", start - 1) + 1;
    const next = fixed.indexOf("\n", end);
    return [lineStart, next === -1 ? fixed.length : next];
  });
}

export function checkFix(text: string, diagnostic: Diagnostic, options: CheckOptions = {}): FixVerdict {
  const fix = machineFix(diagnostic);
  if (fix === undefined) {
    throw new Error(`The diagnostic ${diagnostic.rule} has no machineApplicable fix.`);
  }
  const before = checkFile(text, options);
  const fixed = applyEdits(text, fix.edits);
  const after = checkFile(fixed, options);
  const beforeCounts = countByRule(before);
  const afterCounts = countByRule(after);
  if ((afterCounts.get(diagnostic.rule) ?? 0) >= (beforeCounts.get(diagnostic.rule) ?? 0)) {
    return { wrong: true, reason: "stays" };
  }
  // A new error counts when it is a fence error, or when it stands on an edited line.
  // Errors that a fence fault hid, in blocks that the fix makes visible, do not count.
  const beforeErrors = countByRule(before.filter((item) => item.severity === "error" && isGuarded(item)));
  for (const [rule, count] of countByRule(after.filter((item) => item.severity === "error" && isGuarded(item)))) {
    if (rule !== diagnostic.rule && count > (beforeErrors.get(rule) ?? 0)) {
      return { wrong: true, reason: "new-error" };
    }
  }
  const editedLines = editedLineRanges(fixed, fix.edits);
  const onEditedLine = after.filter((item) => item.severity === "error" && editedLines.some(([start, end]) => item.start >= start && item.start <= end));
  if (onEditedLine.some((item) => !before.some((old) => old.rule === item.rule && old.message === item.message))) {
    return { wrong: true, reason: "new-error" };
  }
  if (contentWords(fixed) !== contentWords(text)) {
    return { wrong: true, reason: "text-changed" };
  }
  return { wrong: false };
}
