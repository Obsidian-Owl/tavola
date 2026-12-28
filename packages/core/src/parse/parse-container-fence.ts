/**
 * The fence lines of reserved containers, by the grammar of tavola-grammar §6. Each pattern is
 * linear: no two branches of a repeat can match the same text, and no two runs of spaces touch.
 */

/** The fields of a `container` node that its opening line gives. */
export interface ContainerFence {
  colons: number;
  name: string;
  label?: string;
  id?: string;
  attributes: Record<string, string>;
}

const WORD = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*";
const LABEL = String.raw`\[((?:[\x20-\x5a\x5e-\x7e\u{80}-\u{10ffff}]|\\[\x21-\x7e])*)\]`;
const QUOTED = String.raw`"((?:[\x20\x21\x23-\x5b\x5d-\x7e\u{80}-\u{10ffff}]|\\")*)"`;
const ATTRIBUTE = `(?:#${WORD}|\\.${WORD}|${WORD}=(?:[a-z0-9._-]+|${QUOTED}))`;
const OPEN = new RegExp(
  String.raw`^ {0,3}(:{3,})[ \t]*(${WORD})(?:${LABEL})?(?:\{[ \t]*(?:(${ATTRIBUTE}(?:[ \t]+${ATTRIBUTE})*)[ \t]*)?\})?[ \t]*$`,
  "u",
);
/**
 * One attribute, read in turn from the attribute list that OPEN accepted. The sticky flag starts
 * each match where the last one ended, so a failed match never rescans the list.
 */
const NEXT_ATTRIBUTE = new RegExp(
  String.raw`[ \t]*(?:#(${WORD})|\.(${WORD})|(${WORD})=(?:([a-z0-9._-]+)|${QUOTED}))`,
  "guy",
);
const CLOSE = /^ {0,3}(:{3,})[ \t]*$/;

/** Words that YAML reads as a boolean or null, which an id must not be (grammar §5). */
const RESERVED_IDS = new Set(["y", "n", "yes", "no", "on", "off", "true", "false", "null"]);
const NAME_LIMIT = 32;
const ID_LIMIT = 64;

function unescape(text: string): string {
  return text.replaceAll(/\\([\x21-\x7e])/g, "$1");
}

function isId(word: string): boolean {
  return word.length <= ID_LIMIT && !RESERVED_IDS.has(word);
}

/** The id and attributes of an attribute list, or undefined when a word is over its limit. */
function parseAttributes(list: string): Pick<ContainerFence, "id" | "attributes"> | undefined {
  const attributes = new Map<string, string>();
  let id: string | undefined;
  for (const match of list.matchAll(NEXT_ATTRIBUTE)) {
    const [, hashId, className, key, plain, quoted] = match;
    if (hashId !== undefined) {
      if (!isId(hashId)) return undefined;
      id = hashId;
    } else if (className !== undefined) {
      // A class parses but has no effect (grammar §6).
      if (className.length > NAME_LIMIT) return undefined;
    } else if (key !== undefined) {
      if (key.length > NAME_LIMIT) return undefined;
      attributes.set(key, plain ?? (quoted ?? "").replaceAll('\\"', '"'));
    }
  }
  return { ...(id === undefined ? {} : { id }), attributes: Object.fromEntries(attributes) };
}

/** The fields of a `container-open` line, without its line end, or undefined for any other line. */
export function parseContainerFence(line: string): ContainerFence | undefined {
  const match = OPEN.exec(line);
  if (match === null) return undefined;
  const [, colons = "", name = "", label, list] = match;
  if (name.length > NAME_LIMIT) return undefined;
  const rest = parseAttributes(list ?? "");
  if (rest === undefined) return undefined;
  return {
    colons: colons.length,
    name,
    ...(label === undefined ? {} : { label: unescape(label) }),
    ...rest,
  };
}

/** The colon count of a `container-close` line, without its line end, or undefined. */
export function findCloseColons(line: string): number | undefined {
  return CLOSE.exec(line)?.[1]?.length;
}
