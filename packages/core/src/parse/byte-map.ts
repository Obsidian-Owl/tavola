/** Points of the Tavola tree: from a UTF-16 code unit of the decoded text to bytes, lines and columns. */
import type { Point } from "@tavola/schemas";

/** The line rule of tavola-grammar §7: CRLF, LF or CR ends a line. */
function findLineStarts(text: string): number[] {
  const starts = [0];
  for (let unit = 0; unit < text.length; unit += 1) {
    const char = text[unit];
    if (char === "\n" || (char === "\r" && text[unit + 1] !== "\n")) starts.push(unit + 1);
  }
  return starts;
}

export class ByteMap {
  readonly text: string;
  readonly #unitBytes: Uint32Array;
  readonly #lineStarts: number[];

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
    const before = this.text.slice(this.#lineStarts[line] ?? 0, unit);
    const lowSurrogates = before.match(/[\uDC00-\uDFFF]/g)?.length ?? 0;
    return { line: line + 1, column: before.length - lowSurrogates + 1 };
  }
}
