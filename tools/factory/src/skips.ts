import { findFiles, readText } from "./files.ts";

const SKIP =
  /\b(?:test|it|describe)\s*\.\s*(?:skip|only|fixme|todo)\b|\b(?:xit|xdescribe|xtest|fit|fdescribe)\s*\(/;

/** Finds skipped, focused or "fixme" tests. Each one fails CI (factory overview §5, rule 4). */
export function findSkips(root: string, testGlobs: readonly string[]): string[] {
  const problems: string[] = [];
  for (const file of findFiles(root, testGlobs)) {
    const lines = (readText(root, file) ?? "").split("\n");
    lines.forEach((line, i) => {
      if (SKIP.test(line))
        problems.push(`${file}:${i + 1}: skipped or focused test: ${line.trim()}`);
    });
  }
  return problems;
}
