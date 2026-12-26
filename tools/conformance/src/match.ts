/** Match an adapter response against a case: the tree as a subset, the diagnostics as a full list. */
import { type ConformanceCase, type ExpectedDiagnostic, isRecord } from "./case.ts";

function toText(value: unknown): string {
  return value === undefined ? "missing" : JSON.stringify(value);
}

function findSubsetDifferences(
  expected: unknown,
  actual: unknown,
  path: string,
  differences: string[],
): void {
  if (isRecord(expected)) {
    if (!isRecord(actual)) {
      differences.push(`${path}: expected an object, got ${toText(actual)}`);
      return;
    }
    for (const [key, value] of Object.entries(expected)) {
      findSubsetDifferences(value, actual[key], `${path}.${key}`, differences);
    }
  } else if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) {
      differences.push(`${path}: expected ${expected.length} items, got ${toText(actual)}`);
      return;
    }
    for (const [index, value] of expected.entries()) {
      findSubsetDifferences(value, actual[index], `${path}[${index}]`, differences);
    }
  } else if (expected !== actual) {
    differences.push(`${path}: expected ${toText(expected)}, got ${toText(actual)}`);
  }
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

function findDiagnosticDifferences(
  expected: ExpectedDiagnostic[],
  actual: unknown,
  differences: string[],
): void {
  if (!Array.isArray(actual)) {
    differences.push(`diagnostics: expected a list, got ${toText(actual)}`);
    return;
  }
  for (let index = 0; index < Math.max(expected.length, actual.length); index += 1) {
    const path = `diagnostics[${index}]`;
    if (index >= expected.length) {
      differences.push(`${path}: unexpected ${toText(getMatchedMembers(actual[index]))}`);
    } else if (index >= actual.length) {
      differences.push(`${path}: missing ${toText(expected[index])}`);
    } else {
      findSubsetDifferences(
        getMatchedMembers(expected[index]),
        getMatchedMembers(actual[index]),
        path,
        differences,
      );
    }
  }
}

/** Each member of the response that does not match the case. An empty list is a pass. */
export function matchCase(
  expected: ConformanceCase,
  tree: unknown,
  diagnostics: unknown,
): string[] {
  const differences: string[] = [];
  findSubsetDifferences(expected.tree, tree, "tree", differences);
  findDiagnosticDifferences(expected.diagnostics, diagnostics, differences);
  return differences;
}
