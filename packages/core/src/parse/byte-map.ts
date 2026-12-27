/** Points of the Tavola tree: from a UTF-16 code unit of the decoded text to bytes, lines and columns. */
import type { Point } from "@tavola/schemas";

/** True when code unit `unit` ends a line by the rule of tavola-grammar §7: CRLF, LF or CR. */
function endsLine(text: string, unit: number): boolean {
  const char = text[unit];
  return char === "\n" || (char === "\r" && text[unit + 1] !== "\n");
}

/** The first code unit of each line. It counts the lines first, so one typed array holds them (SEC-17). */
function findLineStarts(text: string): Uint32Array {
  let count = 1;
  for (let unit = 0; unit < text.length; unit += 1) if (endsLine(text, unit)) count += 1;
  const starts = new Uint32Array(count);
  let next = 1;
  for (let unit = 0; unit < text.length; unit += 1) {
    if (endsLine(text, unit)) {
      starts[next] = unit + 1;
      next += 1;
    }
  }
  return starts;
}

export class ByteMap {
  readonly text: string;
  readonly #unitBytes: Uint32Array;
  readonly #lineStarts: Uint32Array;

  constructor(text: string, unitBytes: Uint32Array) {
    this.text = text;
    this.#unitBytes = unitBytes;
    this.#lineStarts = findLineStarts(text);
  }

  /** The 0-based line that holds code unit `unit`. */
  #findLine(unit: number): number {
    let low = 0;
    let high = this.#lineStarts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((this.#lineStarts[middle] ?? 0) <= unit) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  /** The byte offset of code unit `unit`. */
  byteAt(unit: number): number {
    return this.#unitBytes[unit] ?? 0;
  }

  /** The tree point of code unit `unit`: the column counts bytes from the line start. */
  pointAt(unit: number): Point {
    const line = this.#findLine(unit);
    const offset = this.byteAt(unit);
    return {
      line: line + 1,
      column: offset - this.byteAt(this.#lineStarts[line] ?? 0) + 1,
      offset,
    };
  }

  /** The 1-based line and the column in code points of code unit `unit`, for a diagnostic. */
  lineAndCodePointColumn(unit: number): { line: number; column: number } {
    const line = this.#findLine(unit);
    const start = this.#lineStarts[line] ?? 0;
    let lowSurrogates = 0;
    for (let at = start; at < unit; at += 1) {
      const code = this.text.charCodeAt(at);
      if (code >= 0xdc00 && code <= 0xdfff) lowSurrogates += 1;
    }
    return { line: line + 1, column: unit - start - lowSurrogates + 1 };
  }
}
