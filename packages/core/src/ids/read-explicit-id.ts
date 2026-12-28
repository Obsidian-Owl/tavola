/**
 * `readExplicitId`: the explicit id of one heading, from its id comment or its legacy ending
 * (SL-59 FR-001 to FR-003). It removes what it reads from the heading.
 */
import type { BuildNode } from "../parse/tree-node.ts";

export interface ExplicitId {
  id: string;
  source: "explicit" | "legacy";
  /** The legacy ending that left the text. GitHub reads it, so the slug text keeps it. */
  ending?: string;
}

/** The `id` rule of grammar §5: a `word` of 1 to 64 characters that is not a YAML word. */
const ID_LIMIT = 64;
const WORD = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const YAML_WORDS = new Set(["y", "n", "yes", "no", "on", "off", "true", "false", "null"]);
/** The value of a `heading-id` comment: the text between `<!--` and `-->`. */
const ID_COMMENT = /^[ \t]*id:[ \t]*([^ \t]*)[ \t]*$/;
/** A `legacy-id` ending of the last text: whitespace, then `{#`, the id and `}`. */
const LEGACY_ID = /[ \t]\{#([^ \t{}]*)\}$/;
/** An ATX heading starts with up to three spaces and one to six `#`, then a space or the end. */
const ATX_START = /^ {0,3}#{1,6}(?:[ \t]|$)/;

function isId(value: string): boolean {
  return value.length <= ID_LIMIT && WORD.test(value) && !YAML_WORDS.has(value);
}

/** The id of an id comment that ends the heading, which then leaves the children (FR-001). */
function readIdComment(children: BuildNode[]): ExplicitId | undefined {
  const id = ID_COMMENT.exec(String(children.at(-1)?.value))?.[1];
  if (id === undefined || !isId(id)) return undefined;
  children.pop();
  return { id, source: "explicit" };
}

/** The id of a legacy ending of the last text, which then leaves the text (FR-002). */
function readLegacyId(children: BuildNode[]): ExplicitId | undefined {
  const last = children.at(-1);
  if (last === undefined || typeof last.value !== "string") return undefined;
  const id = LEGACY_ID.exec(last.value.slice(-(ID_LIMIT + 4)))?.[1];
  if (id === undefined || !isId(id)) return undefined;
  const kept = last.value.slice(0, last.value.lastIndexOf("{#")).replace(/[ \t]+$/, "");
  const ending = last.value.slice(kept.length);
  last.endUnit -= ending.length;
  last.value = kept;
  if (kept === "") children.pop();
  return { id, source: "legacy", ending };
}

/** The explicit id of an ATX heading, or undefined. `text` is the decoded file text. */
export function readExplicitId(heading: BuildNode, text: string): ExplicitId | undefined {
  const lineEnd = text.indexOf("\n", heading.startUnit);
  const line = text.slice(heading.startUnit, lineEnd === -1 ? heading.endUnit : lineEnd);
  const children = heading.children ?? [];
  if (!ATX_START.test(line)) return undefined;
  const type = children.at(-1)?.type;
  if (type === "comment") return readIdComment(children);
  return type === "text" ? readLegacyId(children) : undefined;
}
