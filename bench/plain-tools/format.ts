// S-002 and FR-005: does a formatter keep each id comment and the asset section, byte for byte?
// Throw-away harness for SL-06: this branch never merges.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import * as prettier from "prettier";

export interface SaveResult {
  keptComments: number;
  lostComments: string[];
  assetSectionKept: boolean | undefined;
  otherChangedLines: { before: string; after: string }[];
}

export async function formatWithPrettier(text: string): Promise<string> {
  return prettier.format(text, { parser: "markdown" });
}

export function formatWithMdformat(text: string): string {
  const python = join(import.meta.dirname, ".venv/bin/python");
  return execFileSync(python, ["-I", "-c", "import mdformat,sys;sys.stdout.write(mdformat.text(sys.stdin.read()))"], {
    input: text,
    encoding: "utf8",
  });
}

function findAssetSection(text: string): string | undefined {
  const start = text.lastIndexOf("<!-- tavola-assets");
  return start === -1 ? undefined : text.slice(start, text.indexOf("-->", start) + 3);
}

export function buildSaveResult(before: string, after: string): SaveResult {
  const comments = [...before.matchAll(/^(?:\s*|> )?#{1,6} .*?(<!-- id: [a-z0-9-]+ -->)$/gmu)].map((match) => match[1] ?? "");
  const lostComments = comments.filter((comment) => !after.includes(comment));
  const section = findAssetSection(before);
  const beforeLines = before.split("\n");
  const afterLines = new Set(after.split("\n"));
  const otherChangedLines = beforeLines
    .filter((line) => !afterLines.has(line))
    .map((line) => ({ before: line, after: findClosestLine(line, after.split("\n")) }));
  return {
    keptComments: comments.length - lostComments.length,
    lostComments,
    assetSectionKept: section === undefined ? undefined : after.includes(section),
    otherChangedLines,
  };
}

// The changed line in the output that shares the longest prefix with the input line.
function findClosestLine(line: string, candidates: string[]): string {
  let best = "";
  let bestLength = -1;
  for (const candidate of candidates) {
    let length = 0;
    while (length < line.length && line[length] === candidate[length]) length += 1;
    if (length > bestLength) {
      best = candidate;
      bestLength = length;
    }
  }
  return best;
}
