/**
 * Fold micromark events into mdast nodes. The handlers follow mdast-util-from-markdown and its
 * GFM parts, which the differential test of SL-09 checks (U50). Offsets are code units of the
 * decoded file text, so the byte map can turn each one into a point.
 */
import { decodeNamedCharacterReference } from "decode-named-character-reference";
import { parse, postprocess, preprocess } from "micromark";
import { gfm } from "micromark-extension-gfm";
import { decodeNumericCharacterReference } from "micromark-util-decode-numeric-character-reference";
import { decodeString } from "micromark-util-decode-string";
import { normalizeIdentifier } from "micromark-util-normalize-identifier";
import type { Event, Token } from "micromark-util-types";
import { buildReservedContainerSyntax } from "./container-construct.ts";
import { parseContainerFence } from "./parse-container-fence.ts";
import { prepareLists, type SpreadMap } from "./prepare-lists.ts";
import { type BuildNode, toText } from "./tree-node.ts";

/** The block and inline nesting limits of pins §10. */
export const DEPTH_LIMIT = 32;

// Every micromark container counts, so the limit bounds the depth of the whole tree.
const BLOCK_LEVELS = new Set([
  "blockQuote",
  "gfmFootnoteDefinition",
  "listOrdered",
  "listUnordered",
  "tavolaContainer",
]);
const INLINE_LEVELS = new Set([
  "emphasis",
  "image",
  "link",
  "literalAutolink",
  "strikethrough",
  "strong",
]);
const EOL_PARENTS = new Set(["emphasis", "fragment", "heading", "paragraph", "strong", "delete"]);

/** The link and footnote labels that a body defines, as micromark keeps them. */
export interface Definitions {
  defined: string[];
  footnotes: string[];
}

/** A depth limit that the body met: the code unit where it was first met. */
export interface DepthHit {
  kind: "block" | "inline";
  at: number;
}

type Handler = (builder: TreeBuilder, token: Token) => void;

function node(type: string, fields: Record<string, unknown> = {}): BuildNode {
  return { type, startUnit: 0, endUnit: 0, ...fields };
}

function parent(type: string, fields: Record<string, unknown> = {}): BuildNode {
  return node(type, { ...fields, children: [] });
}

/** An enter handler that opens a node, then runs `then`. */
function opener(create: (builder: TreeBuilder, token: Token) => BuildNode, then?: Handler) {
  return (builder: TreeBuilder, token: Token): void => {
    builder.open(create(builder, token), token);
    then?.(builder, token);
  };
}

/** An exit handler that runs `first`, then closes the node. */
function closer(first?: Handler) {
  return (builder: TreeBuilder, token: Token): void => {
    first?.(builder, token);
    builder.close(token);
  };
}

function buffer(builder: TreeBuilder): void {
  builder.stack.push(parent("fragment"));
}

/** A handler that stores the text of the buffer in `field` of the node. */
function store(field: string, clean: (text: string) => string = (text) => text): Handler {
  return (builder) => {
    const text = builder.resume();
    builder.current()[field] = clean(text);
  };
}

function enterData(builder: TreeBuilder, token: Token): void {
  const siblings = builder.current().children ?? [];
  let tail = siblings.at(-1);
  if (tail?.type !== "text" || builder.isSealed(tail)) {
    tail = node("text", { value: "", startUnit: builder.unit(token.start.offset) });
    siblings.push(tail);
  }
  builder.stack.push(tail);
}

function exitData(builder: TreeBuilder, token: Token): void {
  const tail = builder.stack.pop();
  if (tail === undefined) return;
  tail.value = `${String(tail.value)}${builder.serialize(token)}`;
  tail.endUnit = builder.unit(token.end.offset);
}

function exitLineEnding(builder: TreeBuilder, token: Token): void {
  const context = builder.current();
  if (builder.flags.atHardBreak) {
    const tail = context.children?.at(-1);
    if (tail) tail.endUnit = builder.unit(token.end.offset);
    builder.flags.atHardBreak = false;
    return;
  }
  if (!builder.flags.setextSlurp && EOL_PARENTS.has(context.type)) {
    enterData(builder, token);
    exitData(builder, token);
  }
}

/** Turn a closed link or image into a reference node when it has a label and no resource. */
function exitMedia(builder: TreeBuilder): void {
  const media = builder.current();
  if (builder.flags.inReference) {
    media.type += "Reference";
    media.referenceType = builder.flags.referenceType ?? "shortcut";
    delete media.url;
    delete media.title;
  } else {
    delete media.identifier;
    delete media.label;
  }
  builder.flags.referenceType = undefined;
}

/** Read the opening fence of a container into its fields, and keep the end of each fence. */
function exitContainerFence(builder: TreeBuilder, token: Token): void {
  const container = builder.current();
  if (container.type !== "container") return;
  builder.fenceEnds.set(container, builder.unit(token.end.offset));
  if (container.name !== "") return;
  const fence = parseContainerFence(builder.serialize(token));
  if (fence === undefined) return;
  const { colons: _colons, ...fields } = fence;
  Object.assign(container, fields);
}

/** Close a container at the end of its last fence or its last child, without a line end (FR-012). */
function exitContainer(builder: TreeBuilder): void {
  const container = builder.current();
  builder.stack.pop();
  const lastChild = container.children?.at(-1)?.endUnit ?? 0;
  container.endUnit = Math.max(builder.fenceEnds.get(container) ?? 0, lastChild);
}

function exitLabelText(builder: TreeBuilder, token: Token): void {
  const text = builder.serialize(token);
  const media = builder.stack.at(-2);
  if (media === undefined) return;
  media.label = decodeString(text);
  media.identifier = normalizeIdentifier(text).toLowerCase();
}

function exitLabel(builder: TreeBuilder): void {
  const fragment = builder.current();
  const text = builder.resume();
  const media = builder.current();
  builder.flags.inReference = true;
  if (media.type === "link") media.children = fragment.children ?? [];
  else media.alt = text;
}

function exitReferenceString(builder: TreeBuilder, token: Token): void {
  const label = builder.resume();
  const media = builder.current();
  media.label = label;
  media.identifier = normalizeIdentifier(builder.serialize(token)).toLowerCase();
  builder.flags.referenceType = "full";
}

function exitDefinitionLabel(builder: TreeBuilder, token: Token): void {
  const label = builder.resume();
  const target = builder.current();
  target.label = label;
  target.identifier = normalizeIdentifier(builder.serialize(token)).toLowerCase();
}

function exitCharacterReferenceValue(builder: TreeBuilder, token: Token): void {
  const text = builder.serialize(token);
  const type = builder.flags.characterReferenceType;
  const decoded =
    type === undefined
      ? decodeNamedCharacterReference(text)
      : decodeNumericCharacterReference(text, type === "characterReferenceMarkerNumeric" ? 10 : 16);
  builder.flags.characterReferenceType = undefined;
  const tail = builder.current();
  tail.value = `${String(tail.value)}${decoded === false ? "" : decoded}`;
}

function exitCharacterReference(builder: TreeBuilder, token: Token): void {
  const tail = builder.stack.pop();
  if (tail) tail.endUnit = builder.unit(token.end.offset);
}

function exitAutolink(prefix: string): Handler {
  return (builder, token) => {
    exitData(builder, token);
    builder.current().url = `${prefix}${builder.serialize(token)}`;
  };
}

function exitCheck(builder: TreeBuilder, token: Token): void {
  const entry = builder.stack.at(-2);
  const type: string = token.type;
  if (entry?.type === "listItem") entry.checked = type === "taskListCheckValueChecked";
}

/** In a task list entry, drop the space after the check from the first paragraph. */
function exitParagraph(builder: TreeBuilder, token: Token): void {
  const paragraph = builder.current();
  const entry = builder.stack.at(-2);
  const head = paragraph.children?.[0];
  const isTaskParagraph =
    entry?.type === "listItem" &&
    typeof entry.checked === "boolean" &&
    entry.children?.find((child) => child.type === "paragraph") === paragraph;
  if (isTaskParagraph && head?.type === "text") {
    head.value = String(head.value).slice(1);
    if (head.value === "") paragraph.children?.shift();
    else {
      head.startUnit += 1;
      paragraph.startUnit = head.startUnit;
    }
  }
  builder.close(token);
}

function enterTable(builder: TreeBuilder, token: Token): void {
  const align: unknown = Reflect.get(token, "_align");
  const columns = Array.isArray(align) ? align : [];
  builder.open(
    parent("table", { align: columns.map((cell) => (cell === "none" ? null : cell)) }),
    token,
  );
  builder.flags.inTable = true;
}

function exitCodeText(builder: TreeBuilder, token: Token): void {
  let text = builder.resume();
  if (builder.flags.inTable)
    text = text.replaceAll(/\\([\\|])/g, (all, char) => (char === "|" ? char : all));
  builder.current().value = text;
  builder.close(token);
}

function setDepth(builder: TreeBuilder, token: Token): void {
  const heading = builder.current();
  if (heading.depth === 0) heading.depth = builder.serialize(token).length;
}

const ENTER: Record<string, Handler> = {
  autolink: opener(() => parent("link", { title: null, url: "" })),
  autolinkProtocol: enterData,
  autolinkEmail: enterData,
  atxHeading: opener(() => parent("heading", { depth: 0 })),
  blockQuote: opener(() => parent("blockquote")),
  characterEscape: enterData,
  characterReference: enterData,
  codeFenced: opener(() => node("code", { lang: null, meta: null, value: "" })),
  codeFencedFenceInfo: buffer,
  codeFencedFenceMeta: buffer,
  codeIndented: opener(() => node("code", { lang: null, meta: null, value: "" }), buffer),
  codeText: opener(() => node("inlineCode", { value: "" }), buffer),
  codeTextData: enterData,
  ["data"]: enterData,
  codeFlowValue: enterData,
  definition: opener(() =>
    node("definition", { identifier: "", label: null, title: null, url: "" }),
  ),
  definitionDestinationString: buffer,
  definitionLabelString: buffer,
  definitionTitleString: buffer,
  emphasis: opener(() => parent("emphasis")),
  hardBreakEscape: opener(() => node("break")),
  hardBreakTrailing: opener(() => node("break")),
  htmlFlow: opener(() => node("html", { value: "" }), buffer),
  tavolaContainer: opener(() => parent("container", { name: "", attributes: {} })),
  htmlFlowData: enterData,
  htmlText: opener(() => node("html", { value: "" }), buffer),
  htmlTextData: enterData,
  image: opener(() => node("image", { title: null, url: "", alt: null })),
  label: buffer,
  link: opener(() => parent("link", { title: null, url: "" })),
  listItem: opener((builder, token) =>
    parent("listItem", { spread: builder.spreads.get(token) ?? false, checked: null }),
  ),
  listItemValue: (builder, token) => {
    if (!builder.flags.expectingFirstValue) return;
    const list = builder.stack.at(-2);
    if (list) list.start = Number.parseInt(builder.serialize(token), 10);
    builder.flags.expectingFirstValue = false;
  },
  listOrdered: opener(
    (builder, token) =>
      parent("list", { ordered: true, start: null, spread: builder.spreads.get(token) ?? false }),
    (builder) => {
      builder.flags.expectingFirstValue = true;
    },
  ),
  listUnordered: opener((builder, token) =>
    parent("list", { ordered: false, start: null, spread: builder.spreads.get(token) ?? false }),
  ),
  paragraph: opener(() => parent("paragraph")),
  reference: (builder) => {
    builder.flags.referenceType = "collapsed";
  },
  referenceString: buffer,
  resourceDestinationString: buffer,
  resourceTitleString: buffer,
  setextHeading: opener(() => parent("heading", { depth: 0 })),
  strong: opener(() => parent("strong")),
  thematicBreak: opener(() => node("thematicBreak")),
  gfmFootnoteCallString: buffer,
  gfmFootnoteCall: opener(() => node("footnoteReference", { identifier: "", label: "" })),
  gfmFootnoteDefinitionLabelString: buffer,
  gfmFootnoteDefinition: opener(() => parent("footnoteDefinition", { identifier: "", label: "" })),
  strikethrough: opener(() => parent("delete")),
  table: enterTable,
  tableData: opener(() => parent("tableCell")),
  tableHeader: opener(() => parent("tableCell")),
  tableRow: opener(() => parent("tableRow")),
  literalAutolink: opener(() => parent("link", { title: null, url: "" })),
  literalAutolinkEmail: enterData,
  literalAutolinkHttp: enterData,
  literalAutolinkWww: enterData,
};

const EXIT: Record<string, Handler> = {
  atxHeading: closer(),
  atxHeadingSequence: setDepth,
  autolink: closer(),
  autolinkEmail: exitAutolink("mailto:"),
  autolinkProtocol: exitAutolink(""),
  blockQuote: closer(),
  characterEscapeValue: exitData,
  characterReferenceMarkerHexadecimal: (builder, token) => {
    builder.flags.characterReferenceType = token.type;
  },
  characterReferenceMarkerNumeric: (builder, token) => {
    builder.flags.characterReferenceType = token.type;
  },
  characterReferenceValue: exitCharacterReferenceValue,
  characterReference: exitCharacterReference,
  codeFenced: closer((builder) => {
    const code = builder.resume();
    builder.current().value = code.replaceAll(/^(\r?\n|\r)|(\r?\n|\r)$/g, "");
    builder.flags.flowCodeInside = false;
  }),
  codeFencedFence: (builder) => {
    if (builder.flags.flowCodeInside) return;
    buffer(builder);
    builder.flags.flowCodeInside = true;
  },
  codeFencedFenceInfo: store("lang"),
  codeFencedFenceMeta: store("meta"),
  codeFlowValue: exitData,
  codeIndented: closer(store("value", (text) => text.replace(/(\r?\n|\r)$/g, ""))),
  codeText: exitCodeText,
  codeTextData: exitData,
  ["data"]: exitData,
  definition: closer(),
  definitionDestinationString: store("url"),
  definitionLabelString: exitDefinitionLabel,
  definitionTitleString: store("title"),
  emphasis: closer(),
  hardBreakEscape: closer((builder) => {
    builder.flags.atHardBreak = true;
  }),
  hardBreakTrailing: closer((builder) => {
    builder.flags.atHardBreak = true;
  }),
  htmlFlow: closer(store("value")),
  tavolaContainer: exitContainer,
  tavolaContainerFence: exitContainerFence,
  htmlFlowData: exitData,
  htmlText: closer(store("value")),
  htmlTextData: exitData,
  image: closer(exitMedia),
  label: exitLabel,
  labelText: exitLabelText,
  lineEnding: exitLineEnding,
  link: closer(exitMedia),
  listItem: closer(),
  listOrdered: closer(),
  listUnordered: closer(),
  paragraph: exitParagraph,
  referenceString: exitReferenceString,
  resourceDestinationString: store("url"),
  resourceTitleString: store("title"),
  resource: (builder) => {
    builder.flags.inReference = false;
  },
  setextHeading: closer((builder) => {
    builder.flags.setextSlurp = false;
  }),
  setextHeadingLineSequence: (builder, token) => {
    builder.current().depth = builder.serialize(token).codePointAt(0) === 61 ? 1 : 2;
  },
  setextHeadingText: (builder) => {
    builder.flags.setextSlurp = true;
  },
  strong: closer(),
  thematicBreak: closer(),
  gfmFootnoteCallString: exitDefinitionLabel,
  gfmFootnoteCall: closer(),
  gfmFootnoteDefinitionLabelString: exitDefinitionLabel,
  gfmFootnoteDefinition: closer(),
  strikethrough: closer(),
  table: closer((builder) => {
    builder.flags.inTable = false;
  }),
  tableData: closer(),
  tableHeader: closer(),
  tableRow: closer(),
  taskListCheckValueChecked: exitCheck,
  taskListCheckValueUnchecked: exitCheck,
  literalAutolink: closer(),
  literalAutolinkEmail: exitAutolink("mailto:"),
  literalAutolinkHttp: exitAutolink(""),
  literalAutolinkWww: exitAutolink("http://"),
};

interface Flags {
  atHardBreak?: boolean;
  setextSlurp?: boolean;
  inReference?: boolean;
  referenceType?: string | undefined;
  characterReferenceType?: string | undefined;
  expectingFirstValue?: boolean;
  flowCodeInside?: boolean;
  inTable?: boolean;
}

/** The fold state: the open nodes, the open tokens and the flags of the handlers. */
class TreeBuilder {
  readonly stack: BuildNode[];
  readonly flags: Flags = {};
  readonly spreads: SpreadMap = new Map();
  /** The end of the last fence line of each container. */
  readonly fenceEnds = new WeakMap<BuildNode, number>();
  readonly #base: number;
  readonly #sealed = new WeakSet<BuildNode>();
  #context: Event[2] | undefined;

  constructor(root: BuildNode, base: number) {
    this.stack = [root];
    this.#base = base;
  }

  /** The file code unit of a body offset. */
  unit(offset: number): number {
    return this.#base + offset;
  }

  current(): BuildNode {
    return this.stack.at(-1) ?? node("fragment");
  }

  serialize(token: Token): string {
    return this.#context?.sliceSerialize(token) ?? "";
  }

  /** Add `child` to the open node and open it. */
  open(child: BuildNode, token: Token): void {
    this.current().children?.push(child);
    this.stack.push(child);
    child.startUnit = this.unit(token.start.offset);
  }

  close(token: Token): void {
    const closed = this.stack.pop();
    if (closed) closed.endUnit = this.unit(token.end.offset);
  }

  /** The text of the buffer on top of the stack, which this call closes. */
  resume(): string {
    const fragment = this.stack.pop();
    return fragment ? toText(fragment) : "";
  }

  /** Mark a text node that the depth limit made, so that no data joins it. */
  seal(text: BuildNode): void {
    this.#sealed.add(text);
  }

  isSealed(text: BuildNode): boolean {
    return this.#sealed.has(text);
  }

  run(kind: "enter" | "exit", token: Token, context: Event[2]): void {
    this.#context = context;
    (kind === "enter" ? ENTER : EXIT)[token.type]?.(this, token);
  }
}

/** The source text of a token that the depth limit cuts, as one sealed text node. */
function cutToken(builder: TreeBuilder, token: Token, text: string, block: boolean): void {
  const start = builder.unit(token.start.offset);
  const end = builder.unit(token.end.offset);
  const cut = node("text", { value: text.slice(start, end), startUnit: start, endUnit: end });
  builder.seal(cut);
  builder
    .current()
    .children?.push(
      block ? { ...parent("paragraph", { startUnit: start, endUnit: end }), children: [cut] } : cut,
    );
}

function levelOf(token: Token): DepthHit["kind"] | undefined {
  if (BLOCK_LEVELS.has(token.type)) return "block";
  return INLINE_LEVELS.has(token.type) ? "inline" : undefined;
}

/** The events with each token past a depth limit emptied, the cut tokens and the limits met. */
interface CutEvents {
  events: Event[];
  cuts: Map<Token, DepthHit["kind"]>;
  hits: DepthHit[];
}

/**
 * One linear pass that cuts each token deeper than the limit to its enter and exit events. It runs
 * before the list pass, so the list pass never sees more than the limit of nested lists (SEC-17).
 */
export function cutDeep(raw: Event[], base: number): CutEvents {
  const out: CutEvents = { events: [], cuts: new Map(), hits: [] };
  const depth = { block: 0, inline: 0 };
  let skipUntil: Token | undefined;
  for (const event of raw) {
    const [kind, token] = event;
    if (skipUntil !== undefined) {
      if (kind === "exit" && token === skipUntil) {
        skipUntil = undefined;
        out.events.push(event);
      }
      continue;
    }
    out.events.push(event);
    const level = levelOf(token);
    if (level === undefined) continue;
    depth[level] += kind === "enter" ? 1 : -1;
    if (kind === "exit" || depth[level] <= DEPTH_LIMIT) continue;
    depth[level] -= 1;
    out.cuts.set(token, level);
    if (!out.hits.some((hit) => hit.kind === level)) {
      out.hits.push({ kind: level, at: base + token.start.offset });
    }
    skipUntil = token;
  }
  return out;
}

/**
 * The children of the body from `start` to `end` of `text`, and the depth limits that it met.
 * Content deeper than the limit stays as its source text (FR-010).
 */
/** The GFM extensions, made once: they hold no state. */
const GFM = gfm();

export function buildBody(
  text: string,
  start: number,
  end: number,
  known: Definitions = { defined: [], footnotes: [] },
): { children: BuildNode[]; hits: DepthHit[]; known: Definitions } {
  // An empty first chunk stops micromark from dropping a U+FEFF at the body start, which would
  // shift every body offset. Only the file BOM at byte 0 is outside the body.
  const pre = preprocess();
  const body = text.slice(start, end);
  const chunks = [...pre("", undefined, false), ...pre(body, undefined, true)];
  const parser = parse({ extensions: [GFM, buildReservedContainerSyntax(body, DEPTH_LIMIT)] });
  // A part read again shares the label lists of the whole body, without a copy.
  parser.defined = known.defined;
  parser.gfmFootnotes = known.footnotes;
  const raw = postprocess(parser.document().write(chunks));
  const { events, cuts, hits } = cutDeep(raw, start);
  const root = parent("root");
  const builder = new TreeBuilder(root, start);
  for (const [kind, token, context] of prepareLists(events, builder.spreads)) {
    const cut = cuts.get(token);
    if (cut === undefined) builder.run(kind, token, context);
    else if (kind === "enter") cutToken(builder, token, text, cut === "block");
  }
  const found = { defined: parser.defined, footnotes: parser.gfmFootnotes ?? [] };
  return { children: root.children ?? [], hits, known: found };
}
