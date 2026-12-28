/**
 * `findExplicitId`: the explicit id of one heading, from its id comment or its legacy ending
 * (SL-59 FR-001 to FR-003). It changes nothing: `buildHeadingIds` removes what it finds.
 */
import type { BuildNode } from "../parse/tree-node.ts";

export interface ExplicitId {
  id: string;
  source: "explicit" | "legacy";
  /** The legacy ending, with the spaces before it, as the last text holds it. */
  ending?: string;
}

/** The `id` rule of grammar §5: a `word` of 1 to 64 characters that is not a YAML word. */
const ID_LIMIT = 64;
const WORD = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const YAML_WORDS = new Set(["y", "n", "yes", "no", "on", "off", "true", "false", "null"]);
/** The value of a `heading-id` comment: the text between `<!--` and `-->`. */
const ID_COMMENT = /^[ \t]*id:[ \t]*([^ \t]+)[ \t]*$/;
/** A `legacy-id` at the end of a source slice: whitespace, then `{#`, the id and `}`. */
const LEGACY_ID = /[ \t]\{#([^ \t{}]*)\}$/;
/** The longest legacy ending, without the spaces before it. */
const LEGACY_LIMIT = ID_LIMIT + 4;
/** An ATX heading starts with up to three spaces and one to six `#`, then a space, a line end or the end. */
const ATX_START = /^ {0,3}#{1,6}(?:[ \t\r\n]|$)/;
const ATX_PREFIX_LIMIT = 10;

function isId(value: string): boolean {
  return value.length <= ID_LIMIT && WORD.test(value) && !YAML_WORDS.has(value);
}

/** The id of an id comment that ends the heading (FR-001). */
function findCommentId(last: BuildNode): ExplicitId | undefined {
  const id = ID_COMMENT.exec(String(last.value))?.[1];
  return id !== undefined && isId(id) ? { id, source: "explicit" } : undefined;
}

/**
 * The id of a legacy ending of the last text (FR-002). The grammar reads the source, so a
 * character reference or an escape never forms the ending. Each regex reads a bounded slice.
 */
function findLegacyId(last: BuildNode, text: string): ExplicitId | undefined {
  if (typeof last.value !== "string") return undefined;
  const tailStart = Math.max(last.startUnit, last.endUnit - LEGACY_LIMIT);
  const match = LEGACY_ID.exec(text.slice(tailStart, last.endUnit));
  const id = match?.[1];
  if (match === null || id === undefined || !isId(id)) return undefined;
  let spacesStart = tailStart + match.index;
  while (
    spacesStart > last.startUnit &&
    (text[spacesStart - 1] === " " || text[spacesStart - 1] === "\t")
  ) {
    spacesStart -= 1;
  }
  const ending = text.slice(spacesStart, tailStart + match.index) + match[0];
  return last.value.endsWith(ending) ? { id, source: "legacy", ending } : undefined;
}

/** The explicit id of an ATX heading, or undefined. `text` is the decoded file text. */
export function findExplicitId(heading: BuildNode, text: string): ExplicitId | undefined {
  const prefixEnd = Math.min(heading.endUnit, heading.startUnit + ATX_PREFIX_LIMIT);
  if (!ATX_START.test(text.slice(heading.startUnit, prefixEnd))) return undefined;
  const last = heading.children?.at(-1);
  if (last?.type === "comment") return findCommentId(last);
  return last?.type === "text" ? findLegacyId(last, text) : undefined;
}
