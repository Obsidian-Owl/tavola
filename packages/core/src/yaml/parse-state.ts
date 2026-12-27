import type { ScalarStyle, YamlComment, YamlScalar, YamlSpan, YamlTextStart } from "./types.ts";

/** The YAML limits of pins §10. */
const DEPTH_LIMIT = 32;
const NODE_LIMIT = 10_000;

export type StopRule = "syntax.yaml-feature" | "limit.exceeded" | "schema.body-parse";

/** The first error of a parse. The entry catches it, so the parser never throws to its caller. */
export class YamlStop extends Error {
  readonly rule: StopRule;
  readonly index: number;
  readonly end: number;
  readonly pointer: string;
  readonly help: string;

  constructor(
    rule: StopRule,
    span: { index: number; end: number },
    words: { message: string; help: string },
    pointer: string,
  ) {
    super(words.message);
    this.rule = rule;
    this.index = span.index;
    this.end = span.end;
    this.help = words.help;
    this.pointer = pointer;
  }
}

/** The JSON Pointer of a path of keys and indexes (RFC 6901). */
function toJsonPointer(path: readonly string[]): string {
  return path.map((part) => `/${part.replaceAll("~", "~0").replaceAll("/", "~1")}`).join("");
}

/** UTF-8 byte offsets of each UTF-16 index of a text, made once. */
function buildByteOffsets(text: string): Uint32Array {
  const offsets = new Uint32Array(text.length + 1);
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charCodeAt(i);
    let size = 3;
    if (unit < 0x80) size = 1;
    else if (unit < 0x8_00) size = 2;
    else if (unit >= 0xdc_00 && unit <= 0xdf_ff && i > 0 && isHighSurrogate(text.charCodeAt(i - 1)))
      size = 1;
    offsets[i + 1] = (offsets[i] ?? 0) + size;
  }
  return offsets;
}

function isHighSurrogate(unit: number): boolean {
  return unit >= 0xd8_00 && unit <= 0xdb_ff;
}

/** The start of the line that holds an index. A line ends at LF, CR or CRLF (grammar §7). */
export function findLineStart(text: string, index: number): number {
  const before = Math.max(text.lastIndexOf("\n", index - 1), text.lastIndexOf("\r", index - 1));
  return before + 1;
}

export function isLineEnd(char: string): boolean {
  return char === "\n" || char === "\r" || char === "";
}

export function isBlank(char: string): boolean {
  return char === " " || char === "\t";
}

/** A space, a tab, a line end or the end of the text: what may follow a `:`, `-` or `?` indicator. */
export function isSeparator(char: string): boolean {
  return isBlank(char) || isLineEnd(char);
}

/**
 * The cursor and the counters of one parse. Both the block parser and the flow parser use it, so
 * the depth and node limits count every node once.
 */
export class ParseState {
  readonly text: string;
  readonly json: boolean;
  readonly comments: YamlComment[] = [];
  readonly path: string[] = [];
  /** The end of the text that the parser reads: the first document marker, or the text length. */
  limit: number;
  index = 0;
  private depth = 0;
  private nodeCount = 0;
  private readonly offsets: Uint32Array;
  private readonly startByte: number;

  constructor(text: string, start: YamlTextStart, json: boolean) {
    this.text = text;
    this.json = json;
    this.limit = text.length;
    this.offsets = buildByteOffsets(text);
    this.startByte = start.byte;
  }

  charAt(index: number): string {
    return index < this.limit ? this.text.charAt(index) : "";
  }

  current(): string {
    return this.charAt(this.index);
  }

  span(start: number, end: number): YamlSpan {
    return {
      byteStart: this.startByte + (this.offsets[start] ?? 0),
      byteEnd: this.startByte + (this.offsets[end] ?? 0),
    };
  }

  /** Count one node. Past the node limit, stop. */
  countNode(start: number): void {
    this.nodeCount += 1;
    if (this.nodeCount > NODE_LIMIT) {
      throw this.stop("limit.exceeded", start, "The YAML has more than 10,000 nodes.", LIMIT_HELP);
    }
  }

  /** Enter a mapping or a sequence. Past the depth limit, stop. */
  enterCollection(start: number): void {
    this.depth += 1;
    if (this.depth > DEPTH_LIMIT) {
      throw this.stop(
        "limit.exceeded",
        start,
        "The YAML is nested deeper than 32 levels.",
        LIMIT_HELP,
      );
    }
    this.countNode(start);
  }

  leaveCollection(): void {
    this.depth -= 1;
  }

  makeScalar(
    style: ScalarStyle,
    start: number,
    end: number,
    value: YamlScalar["value"],
  ): YamlScalar {
    return {
      kind: "scalar",
      style,
      source: this.text.slice(start, end),
      value,
      ...this.span(start, end),
    };
  }

  stop(
    rule: StopRule,
    index: number,
    message: string,
    help: string,
    end: number = index + 1,
  ): YamlStop {
    const span = { index, end: Math.min(end, this.text.length) };
    return new YamlStop(rule, span, { message, help }, toJsonPointer(this.path));
  }

  /** A `syntax.yaml-feature` stop for a feature outside Tavola YAML. */
  stopFeature(feature: string, index: number, end: number = index + 1): YamlStop {
    return this.stop(
      "syntax.yaml-feature",
      index,
      `Tavola YAML does not allow ${feature}.`,
      `Remove ${feature}, and write the value out in full.`,
      end,
    );
  }

  /** A `schema.body-parse` stop for text that is not valid YAML or JSON. */
  stopParse(reason: string, index: number): YamlStop {
    return this.stop(
      "schema.body-parse",
      index,
      `The ${this.json ? "JSON" : "YAML"} does not parse: ${reason}.`,
      "Correct the text at this place.",
    );
  }

  /** Skip spaces and tabs on the current line. */
  skipBlanks(): void {
    while (isBlank(this.current())) this.index += 1;
  }

  /** Read a comment from a `#` to the line end. */
  readComment(): void {
    const start = this.index;
    while (!isLineEnd(this.current())) this.index += 1;
    this.comments.push({
      text: this.text.slice(start + 1, this.index),
      ...this.span(start, this.index),
    });
  }

  /** Move past one line break, if the cursor is at one. */
  skipLineBreak(): void {
    if (this.current() === "\r") this.index += 1;
    if (this.current() === "\n") this.index += 1;
  }

  /** The rest of a line after a node: blanks, an optional comment, then the line end. */
  finishLine(): void {
    const before = this.index;
    this.skipBlanks();
    if (this.current() === "#" && (this.index > before || isSeparator(this.charAt(before - 1)))) {
      this.readComment();
    }
    if (!isLineEnd(this.current()))
      throw this.stopParse("unexpected text after a value", this.index);
    this.skipLineBreak();
  }

  /**
   * Skip blank lines and comment lines, from a line start. The cursor stops at the first content
   * character, or at the limit. A tab in the indentation of a content line stops the parse.
   */
  skipEmptyLines(): void {
    while (this.index < this.limit) {
      const lineStart = this.index;
      while (this.current() === " ") this.index += 1;
      const indentEnd = this.index;
      this.skipBlanks();
      const char = this.current();
      if (char === "#") this.readComment();
      else if (!isLineEnd(char)) {
        if (this.index > indentEnd) throw this.stopParse("a tab in the indentation", indentEnd);
        return;
      }
      if (this.index >= this.limit) return;
      this.skipLineBreak();
      if (this.index === lineStart) return;
    }
  }

  /** The column of an index, in UTF-16 units from 0. Block indentation uses spaces only. */
  columnOf(index: number): number {
    return index - findLineStart(this.text, index);
  }

  /** The count of spaces at the start of the line that holds an index. A tab is not indentation. */
  indentOf(index: number): number {
    const lineStart = findLineStart(this.text, index);
    let end = lineStart;
    while (this.text.charAt(end) === " ") end += 1;
    return end - lineStart;
  }
}

const LIMIT_HELP = "Split the content into smaller blocks.";
