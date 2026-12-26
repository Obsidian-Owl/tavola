// Parse step of the EXP-01 prototype checker (FR-001). It extends the EXP-06 prototype:
// it splits the front matter, then parses the body with micromark and GFM through mdast,
// so each node keeps its offsets. Offsets are UTF-16 string offsets into the whole file.
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import type { Root } from "mdast";

export interface FrontMatter {
  readonly text: string; // the YAML text between the two fence lines
  readonly start: number; // offset of the first YAML line
  readonly end: number; // offset just after the closing line
}

export interface ParsedFile {
  readonly text: string;
  readonly frontMatter?: FrontMatter;
  readonly bodyStart: number;
  readonly tree: Root;
}

export function splitFrontMatter(text: string): { frontMatter?: FrontMatter; bodyStart: number } {
  const offset = text.startsWith("\uFEFF") ? 1 : 0;
  const firstLine = /^---[ \t]*\r?\n/.exec(text.slice(offset));
  if (firstLine === null) {
    return { bodyStart: 0 };
  }
  const yamlStart = offset + firstLine[0].length;
  const closing = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/gm;
  closing.lastIndex = yamlStart;
  const match = closing.exec(text);
  if (match === null) {
    return { bodyStart: 0 };
  }
  return {
    frontMatter: { text: text.slice(yamlStart, match.index), start: yamlStart, end: match.index + match[0].length },
    bodyStart: match.index + match[0].length,
  };
}

export function parseFile(text: string): ParsedFile {
  const { frontMatter, bodyStart } = splitFrontMatter(text);
  // Parse the whole file, with the front matter blanked to spaces, so that offsets match the file.
  const masked = frontMatter === undefined ? text : text.slice(0, bodyStart).replace(/[^\n]/g, " ") + text.slice(bodyStart);
  const tree = fromMarkdown(masked, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  return { text, frontMatter, bodyStart, tree };
}
