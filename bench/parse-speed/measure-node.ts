// Node.js measures of EXP-06: core parse (FR-004) and the LSP edit (FR-005).
import { parse } from "./parse.ts";
import { measureCall } from "./samples.ts";
import type { TestFile } from "./test-files.ts";

export function measureParse(file: TestFile): number[] {
  return measureCall(() => parse(file.content));
}

// Top-level blocks split at blank lines outside fences: the prototype of the LSP re-check (C08).
export function findBlockStarts(text: string): number[] {
  const starts = [0];
  let fence: string | undefined;
  let offset = 0;
  let previousBlank = false;
  for (const line of text.split("\n")) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence === undefined && marker !== undefined) {
      fence = marker;
    } else if (fence !== undefined && marker !== undefined && marker[0] === fence[0] && marker.length >= fence.length) {
      fence = undefined;
    }
    const blank = line.trim() === "";
    if (fence === undefined && previousBlank && !blank && !line.startsWith(" ")) {
      starts.push(offset);
    }
    previousBlank = blank && fence === undefined;
    offset += line.length + 1;
  }
  return starts;
}

// After a one-line edit in the middle block: find the blocks again, then re-parse the changed block.
export function measureEdit(file: TestFile): number[] {
  const encoder = new TextEncoder();
  const original = new TextDecoder().decode(file.content);
  // The edit goes at the start of the first prose line after the middle, so it never breaks a fence.
  const middle = Math.floor(original.length / 2);
  const proseLine = /\n[A-Za-z]/g;
  proseLine.lastIndex = middle;
  const lineStart = (proseLine.exec(original)?.index ?? original.lastIndexOf("\n", middle)) + 1;
  let round = 0;
  return measureCall(() => {
    round += 1;
    const edited = `${original.slice(0, lineStart)}edit${round} ${original.slice(lineStart)}`;
    const starts = findBlockStarts(edited);
    let index = starts.findLastIndex((start) => start <= lineStart);
    if (index < 0) index = 0;
    const end = starts[index + 1] ?? edited.length;
    return parse(encoder.encode(edited.slice(starts[index], end)));
  });
}
