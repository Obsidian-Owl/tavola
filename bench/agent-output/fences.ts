// Fence repair checks of validator §6, at document level only (the prototype does not look
// inside block quotes or list items). Each finding is a diagnostic with its fix.
import { parse as parseYaml } from "yaml";
import type { Diagnostic } from "./check.ts";

interface FenceLine {
  readonly index: number; // line number from 0
  readonly start: number; // offset of the line
  readonly end: number; // offset after the line text, before the line ending
  readonly char: "`" | "~";
  readonly length: number;
  readonly info: string;
  readonly indent: number;
}

interface Line {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

const FENCE = /^( {0,3})(`{3,}|~{3,})(.*)$/;
const YAML_BODY_NAMES = new Set(["chart", "dataset"]);
const WRAPPER_INFO = new Set(["", "markdown", "md", "tavola"]);

export function splitLines(text: string, from: number): Line[] {
  const lines: Line[] = [];
  let start = from;
  while (start <= text.length) {
    let end = text.indexOf("\n", start);
    if (end === -1) {
      end = text.length;
    }
    const lineEnd = end > start && text[end - 1] === "\r" ? end - 1 : end;
    lines.push({ text: text.slice(start, lineEnd), start, end: lineEnd });
    if (end === text.length) {
      break;
    }
    start = end + 1;
  }
  return lines;
}

function readFence(line: Line, index: number): FenceLine | undefined {
  const match = FENCE.exec(line.text);
  if (match === null) {
    return undefined;
  }
  const char = match[2][0] as "`" | "~";
  const info = match[3].trim();
  if (char === "`" && info.includes("`")) {
    return undefined;
  }
  return { index, start: line.start, end: line.end, char, length: match[2].length, info, indent: match[1].length };
}

function nameOf(fence: FenceLine): string {
  return fence.info.split(/\s+/)[0] ?? "";
}

function closes(open: FenceLine, line: FenceLine): boolean {
  return line.info === "" && line.char === open.char && line.length >= open.length;
}

export function checkFences(text: string, bodyStart: number): Diagnostic[] {
  const lines = splitLines(text, bodyStart);
  const diagnostics: Diagnostic[] = [];
  const wrapper = checkWrapper(text, lines);
  if (wrapper !== undefined) {
    return [wrapper];
  }
  interface Open {
    readonly fence: FenceLine;
    inner: FenceLine[];
  }
  const stack: Open[] = [];
  let markdownClosedAtTop = false;
  for (let index = 0; index < lines.length; index += 1) {
    const fence = readFence(lines[index], index);
    if (fence === undefined) {
      continue;
    }
    const top = stack.at(-1);
    if (top !== undefined && YAML_BODY_NAMES.has(nameOf(top.fence))) {
      if (closes(top.fence, fence)) {
        stack.pop();
        continue;
      }
      if (fence.info !== "" || fence.length >= 3) {
        // Step 3: a rich block with a YAML body holds a fence line, so the agent forgot to close it.
        diagnostics.push(unclosedRichBlock(text, lines, top.fence, fence));
        stack.pop();
        index -= 1; // read this fence line again, now outside the block
        continue;
      }
    }
    if (top !== undefined && fence.info === "" && closes(top.fence, fence)) {
      const closed = stack.pop() as Open;
      const collision = closed.inner.filter((inner) => inner.char === closed.fence.char && inner.length >= closed.fence.length);
      if (collision.length > 0) {
        diagnostics.push(lengthCollision(text, closed.fence, fence, closed.inner));
      }
      if (stack.length === 0 && ["markdown", "md"].includes(nameOf(closed.fence))) {
        markdownClosedAtTop = true;
      }
      for (const open of stack) {
        open.inner.push(closed.fence, fence, ...closed.inner);
      }
      continue;
    }
    if (top !== undefined && top.fence.info !== "" && !["markdown", "md", "tavola", "text"].includes(nameOf(top.fence))) {
      // Inside a code block of another language, a fence line that does not close it is code.
      continue;
    }
    stack.push({ fence, inner: [] });
  }
  if (stack.length > 0) {
    const last = stack[stack.length - 1].fence;
    const lastLine = lastNonBlank(lines);
    if (stack.length === 1 && last.info === "" && last.index === lastLine && markdownClosedAtTop) {
      diagnostics.push({
        rule: "fence.premature-close",
        severity: "error",
        message: "A stray closing fence follows a Markdown example that closed early.",
        start: last.start,
        end: last.end,
        fixes: [],
      });
    } else {
      const open = stack[0].fence;
      // Close the inner fences first: a closer for the outer fence alone would close an inner fence instead.
      const closer = [...stack].reverse().map((item) => item.fence.char.repeat(item.fence.length)).join("\n");
      const needsNewline = !text.endsWith("\n");
      diagnostics.push({
        rule: "fence.unclosed",
        severity: "error",
        message: `The \`${nameOf(open) || "bare"}\` fence on line ${lineOf(text, open.start)} has no closing fence.`,
        start: open.start,
        end: open.end,
        fixes: [
          {
            applicability: "machineApplicable",
            description: "Close the open fences at the end of the file.",
            edits: [{ start: text.length, end: text.length, newText: `${needsNewline ? "\n" : ""}${closer}\n` }],
          },
        ],
      });
    }
  }
  return diagnostics;
}

function lineOf(text: string, offset: number): number {
  return text.slice(0, offset).split("\n").length;
}

function lastNonBlank(lines: Line[]): number {
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (lines[index].text.trim() !== "") {
      return index;
    }
  }
  return -1;
}

function checkWrapper(text: string, lines: Line[]): Diagnostic | undefined {
  const first = lines.findIndex((line) => line.text.trim() !== "");
  const last = lastNonBlank(lines);
  if (first === -1 || first === last) {
    return undefined;
  }
  const open = readFence(lines[first], first);
  const close = readFence(lines[last], last);
  if (open === undefined || close === undefined || !WRAPPER_INFO.has(nameOf(open)) || !closes(open, close)) {
    return undefined;
  }
  const inner = lines.slice(first + 1, last);
  const firstInner = inner.find((line) => line.text.trim() !== "");
  if (firstInner === undefined) {
    return undefined;
  }
  const startsWithFrontMatter = /^---\s*$/.test(firstInner.text);
  const startsWithHeading = /^#{1,6}\s/.test(firstInner.text);
  const outside = lines.slice(0, first).concat(lines.slice(last + 1)).some((line) => line.text.trim() !== "");
  if (!startsWithFrontMatter && !(startsWithHeading && !outside)) {
    return undefined;
  }
  const deleteLine = (line: Line) => ({ start: line.start, end: Math.min(line.end + 1, text.length), newText: "" });
  return {
    rule: "fence.document-wrapper",
    severity: "error",
    message: "One fence wraps the whole file, so the file is one code block.",
    start: open.start,
    end: open.end,
    fixes: [
      {
        applicability: startsWithFrontMatter && !outside ? "machineApplicable" : "maybeIncorrect",
        description: "Delete the two wrapper fence lines.",
        edits: [deleteLine(lines[first]), deleteLine(lines[last])],
      },
    ],
  };
}

function unclosedRichBlock(text: string, lines: Line[], open: FenceLine, inside: FenceLine): Diagnostic {
  // Find the latest blank line before the fence line where the body still parses as a mapping.
  let insertAt = lines[inside.index].start;
  for (let index = inside.index - 1; index > open.index; index -= 1) {
    if (lines[index].text.trim() !== "") {
      continue;
    }
    const body = text.slice(lines[open.index + 1]?.start ?? open.end, lines[index].start);
    try {
      const value = parseYaml(body);
      if (value !== null && typeof value === "object" && !Array.isArray(value)) {
        insertAt = lines[index].start;
        break;
      }
    } catch {
      // Not a mapping at this blank line: try an earlier one.
    }
  }
  return {
    rule: "fence.unclosed",
    severity: "error",
    message: `The \`${nameOf(open)}\` block on line ${lineOf(text, open.start)} holds a fence line, so it has no closing fence.`,
    start: open.start,
    end: open.end,
    fixes: [
      {
        applicability: "maybeIncorrect",
        description: "Close the block before the fence line.",
        edits: [{ start: insertAt, end: insertAt, newText: `${open.char.repeat(open.length)}\n` }],
      },
    ],
  };
}

function lengthCollision(text: string, open: FenceLine, close: FenceLine, inner: FenceLine[]): Diagnostic {
  const longest = Math.max(...inner.filter((line) => line.char === open.char).map((line) => line.length));
  const fence = open.char.repeat(longest + 1);
  const prefix = (line: FenceLine) => text.slice(line.start, line.start + line.indent);
  return {
    rule: "fence.length-collision",
    severity: "error",
    message: `The \`${nameOf(open)}\` fence on line ${lineOf(text, open.start)} holds a fence line as long as its own.`,
    start: open.start,
    end: open.end,
    fixes: [
      {
        applicability: "machineApplicable",
        description: "Make the outer fences one longer than the longest inner fence.",
        edits: [
          { start: open.start, end: open.end, newText: `${prefix(open)}${fence}${open.info === "" ? "" : open.info}` },
          { start: close.start, end: close.end, newText: `${prefix(close)}${fence}` },
        ],
      },
    ],
  };
}
