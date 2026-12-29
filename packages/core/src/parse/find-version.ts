/** The version line of tavola-grammar §3, read from the raw front matter lines, and the mode. */
import { splitLines } from "./split-regions.ts";

export const VERSION_LINE: RegExp =
  /^tavola:[ ]+(?:"(?<double>(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))?)"|'(?<single>(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))?)'|(?<plain>(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))?))[ ]*$/;

/** The newest major version that this parser reads. */
export const SUPPORTED_MAJOR = 1;

export interface VersionLine {
  version: string;
  major: number;
  /** The code unit where the line starts. */
  start: number;
  end: number;
}

/** The first top-level line from `start` to `end` that matches `version-line`. `1` means `1.0`. */
export function findVersion(text: string, start: number, end: number): VersionLine | undefined {
  for (const line of splitLines(text, start, end)) {
    const match = VERSION_LINE.exec(text.slice(line.start, Math.min(line.end, end)));
    const raw = match?.groups?.double ?? match?.groups?.single ?? match?.groups?.plain;
    if (raw === undefined) continue;
    const version = raw.includes(".") ? raw : `${raw}.0`;
    return { version, major: Number.parseInt(raw, 10), start: line.start, end: line.end };
  }
  return undefined;
}
