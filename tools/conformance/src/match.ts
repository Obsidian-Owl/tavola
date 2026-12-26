/** Match an adapter response against a case: the tree as a subset, the diagnostics as a full list. */
import { type ConformanceCase, type ExpectedDiagnostic, isRecord } from "./case.ts";

function toText(value: unknown): string {
  return value === undefined ? "missing" : JSON.stringify(value);
}

/** Each member of `expected` that is not in `actual` with the same value. Arrays match item by item. */
function findSubsetDifferences(expected: unknown, actual: unknown, path: string): string[] {
  if (isRecord(expected)) {
    if (!isRecord(actual)) return [`${path}: expected an object, got ${toText(actual)}`];
    return Object.entries(expected).flatMap(([key, value]) =>
      findSubsetDifferences(value, actual[key], `${path}.${key}`),
    );
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) {
      return [`${path}: expected ${expected.length} items, got ${toText(actual)}`];
    }
    return expected.flatMap((value, index) =>
      findSubsetDifferences(value, actual[index], `${path}[${index}]`),
    );
  }
  return expected === actual
    ? []
    : [`${path}: expected ${toText(expected)}, got ${toText(actual)}`];
}

/** The four members that the harness matches. */
function getMatchedMembers(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const location = isRecord(value.location) ? value.location : {};
  return {
    rule: value.rule,
    severity: value.severity,
    location: { startLine: location.startLine, startColumn: location.startColumn },
  };
}

/** Each difference of the full diagnostic list, on the four matched members of each side. */
function findDiagnosticDifferences(expected: ExpectedDiagnostic[], actual: unknown[]): string[] {
  const count = Math.max(expected.length, actual.length);
  return [...Array.from({ length: count }).keys()].flatMap((index) => {
    const path = `diagnostics[${index}]`;
    if (index >= expected.length)
      return [`${path}: unexpected ${toText(getMatchedMembers(actual[index]))}`];
    if (index >= actual.length)
      return [`${path}: missing ${toText(getMatchedMembers(expected[index]))}`];
    return findSubsetDifferences(
      getMatchedMembers(expected[index]),
      getMatchedMembers(actual[index]),
      path,
    );
  });
}

/** Each member of the response that does not match the case. An empty list is a pass. */
export function matchCase(
  expected: ConformanceCase,
  tree: Record<string, unknown>,
  diagnostics: unknown[],
): string[] {
  return [
    ...findSubsetDifferences(expected.tree, tree, "tree"),
    ...findDiagnosticDifferences(expected.diagnostics, diagnostics),
  ];
}
