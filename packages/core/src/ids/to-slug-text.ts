/**
 * `toSlugText`: the text of a heading as GitHub reads it (SL-59 spec §3). The research of feature
 * 024 shows each row with a GitHub probe.
 */
import type { BuildNode } from "../parse/tree-node.ts";

/** The tag names of the GFM tag filter, which GitHub shows as text. */
const FILTERED_TAGS = new Set([
  "title",
  "textarea",
  "style",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "script",
  "plaintext",
]);
const TAG_NAME = /^<\/?([A-Za-z][A-Za-z0-9-]*)/;
const SILENT = new Set(["image", "imageReference", "break", "comment"]);

/** The text of inline `html`: a filtered tag stays, and all other HTML adds nothing. */
function toHtmlText(value: string): string {
  const name = TAG_NAME.exec(value)?.[1]?.toLowerCase();
  return name !== undefined && FILTERED_TAGS.has(name) ? value : "";
}

/**
 * The slug text of a heading. `footnotes` gives the GitHub number of each footnote label, in the
 * order of its first reference.
 */
export function toSlugText(heading: BuildNode, footnotes: ReadonlyMap<string, number>): string {
  let text = "";
  const stack = (heading.children ?? []).toReversed();
  for (let node = stack.pop(); node !== undefined; node = stack.pop()) {
    if (SILENT.has(node.type)) continue;
    if (node.type === "html") text += toHtmlText(String(node.value));
    else if (node.type === "footnoteReference") {
      text += String(footnotes.get(String(node.identifier)) ?? "");
    } else if (typeof node.value === "string") text += node.value;
    else for (const child of (node.children ?? []).toReversed()) stack.push(child);
  }
  return text;
}
