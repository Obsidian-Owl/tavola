/**
 * The Schema stage rules (rules §schema rules): YAML parse errors, the YAML hazard warning, and the
 * schema checks of the front matter and of each block body.
 */
import { findSchemaMismatches, type SchemaMismatch, type SchemaName } from "@tavola/schemas";
import { findBlockSchema } from "../blocks/build-rich-block.ts";
import type { YamlNode } from "../yaml/index.ts";
import {
  type BlockText,
  type Context,
  type DiagnosticDraft,
  findYamlKey,
  findYamlNode,
  isId,
  joinPointer,
  placeIn,
  type YamlText,
} from "./context.ts";

/** The schema keywords that bound a text's length, which a hazard form can break on its own. */
const LENGTH_KEYWORDS = new Set(["minLength", "maxLength"]);

/** The forms of the hazard table of grammar §8. The word forms take the YAML 1.1 cases only. */
const HAZARDS = [
  /^(?:[yYnN]|[yY]es|YES|[nN]o|NO|[tT]rue|TRUE|[fF]alse|FALSE|[oO]n|ON|[oO]ff|OFF)$/,
  /^[-+]?0[0-9_]+$/,
  /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+(?:\.[0-9_]*)?$/,
  /^[-+]?0(?:x[0-9a-f_]+|o[0-7_]+|b[01_]+)$/i,
  /^[-+]?\.(?:inf|Inf|INF)$/,
  /^\.(?:nan|NaN|NAN)$/,
  /^(?:null|Null|NULL|~)$/,
  /^\+/,
  /^[-+]?[0-9_]*\.[0-9_]*0$/,
];

/**
 * The schema limits that equal a resource limit of pins §10, by keyword and pointer. They give
 * `limit.exceeded`, not `schema.value` (rules §one problem, one id).
 */
const PINS_LIMITS: readonly [string, RegExp][] = [
  ["maxItems", /^\/tiles$/],
  ["maxLength", /(?:^|\/)csv$/],
  ["maxProperties", /(?:^|\/)fields$/],
  ["maxProperties", /^\/sources$/],
  ["maximum", /^\/sources\/[^/]+\/(?:max-bytes|cache-minutes)$/],
];

function isPinsLimit(keyword: string, pointer: string): boolean {
  return PINS_LIMITS.some(([limit, at]) => limit === keyword && at.test(pointer));
}

/** The part of a typed value at a pointer. */
function findValue(value: unknown, pointer: string): unknown {
  let part = value;
  for (const raw of pointer.split("/").slice(1)) {
    const key = raw.replaceAll("~1", "/").replaceAll("~0", "~");
    if (typeof part !== "object" || part === null || !Object.hasOwn(part, key)) return undefined;
    part = Reflect.get(part, key);
  }
  return part;
}

/** Each YAML node of a root with its pointer, in document order. */
function* walk(node: YamlNode, pointer: string): Generator<[YamlNode, string]> {
  const stack: [YamlNode, string][] = [[node, pointer]];
  while (stack.length > 0) {
    const top = stack.pop();
    if (top === undefined) break;
    yield top;
    const [current, at] = top;
    if (current.kind === "mapping") {
      for (const entry of current.entries.toReversed()) {
        stack.push([entry.value, joinPointer(at, entry.keyString)]);
      }
    } else if (current.kind === "sequence") {
      for (let index = current.items.length - 1; index >= 0; index -= 1) {
        const child = current.items[index];
        if (child !== undefined) stack.push([child, `${at}/${index}`]);
      }
    }
  }
}

function blockOf(text: YamlText): string | undefined {
  const node = (text as Partial<BlockText>).node;
  return node !== undefined && isId(node.id) ? node.id : undefined;
}

function withBlock(finding: DiagnosticDraft, text: YamlText): DiagnosticDraft {
  const block = blockOf(text);
  if (block !== undefined) finding.block = block;
  return finding;
}

/** `syntax.yaml-implicit-type` for each plain scalar of a string field with a hazard form. */
export function reportImplicitTypes(context: Context): void {
  const texts: YamlText[] = [
    ...(context.frontMatter === undefined ? [] : [context.frontMatter]),
    ...context.blocks,
  ];
  for (const text of texts) {
    if (text.root === undefined || text.isJson) continue;
    for (const [node, pointer] of walk(text.root, "")) {
      if (node.kind !== "scalar" || node.style !== "plain") continue;
      if (text === context.frontMatter && pointer === "/tavola") continue;
      if (!HAZARDS.some((form) => form.test(node.source))) continue;
      if (typeof findValue(text.value, pointer) !== "string") continue;
      context.implicit.add(node);
      const [start, end] = placeIn(text, node);
      context.findings.push(
        withBlock(
          {
            rule: "syntax.yaml-implicit-type",
            start,
            end,
            message: `The unquoted value \`${node.source}\` can read as another type in other YAML tools.`,
            help: "Put the value in quotes.",
            pointer,
          },
          text,
        ),
      );
    }
  }
}

/** The parse error of one text, in the words of the message template. */
function reportParseError(context: Context, text: YamlText): void {
  const { error } = text;
  if (error === undefined) {
    if (text.root !== undefined && text.root.kind !== "mapping") {
      const [start, end] = placeIn(text, text.root);
      context.findings.push(
        withBlock(
          {
            rule: "schema.body-parse",
            start,
            end,
            message: "The text needs one mapping of keys and values at its top level.",
            help: "Write each value as a `key: value` line.",
          },
          text,
        ),
      );
    }
    return;
  }
  let message = error.message;
  const feature = /^Tavola YAML does not allow (.+)\.$/.exec(message)?.[1];
  const reason = /^The (YAML|JSON) does not parse: (.+)\.$/.exec(message);
  if (feature !== undefined) {
    message = `${feature.charAt(0).toUpperCase()}${feature.slice(1)} is not allowed in Tavola YAML.`;
  } else if (reason !== null) {
    message = `The ${reason[1]} is not valid, because ${reason[2]}.`;
  }
  const isExact = text.isExact;
  const finding: DiagnosticDraft = {
    rule: error.rule,
    start: isExact ? error.location.byteStart : text.start,
    end: isExact ? error.location.byteEnd : text.start,
    message,
  };
  if (error.help !== undefined) finding.help = error.help;
  context.findings.push(withBlock(finding, text));
}

/** The name of the property that a pointer ends at. */
function lastPart(pointer: string): string {
  return (pointer.split("/").at(-1) ?? "").replaceAll("~1", "/").replaceAll("~0", "~");
}

/** True when the id or meta rules report this place, by the one problem, one id table. */
function isOtherRule(context: Context, text: YamlText, mismatch: SchemaMismatch): boolean {
  const { keyword, pointer, property } = mismatch;
  // The id rules check block ids only. The schema checks the front matter `id`, which may be a URI.
  if (text === context.frontMatter) {
    return pointer === "/tavola" || (keyword === "required" && pointer === "");
  }
  if (pointer === "/id" || pointer.startsWith("/id/")) return true;
  return keyword === "required" && pointer === "" && property === "id";
}

/** `schema.required` at the mapping, or `schema.unknown-property` at the key. */
function toPropertyFinding(
  text: YamlText,
  mismatch: SchemaMismatch,
  what: string,
): DiagnosticDraft {
  const { keyword, pointer, property = "" } = mismatch;
  const at = joinPointer(pointer, property);
  if (keyword === "required") {
    const [start, end] = placeIn(text, findYamlNode(text.root, pointer));
    return {
      rule: "schema.required",
      start,
      end,
      message: `${what} has no \`${property}\` property.`,
      help: `Add \`${property}\`, which the schema needs.`,
      pointer: at,
    };
  }
  const [start, end] = placeIn(text, findYamlKey(text.root, at));
  return {
    rule: "schema.unknown-property",
    start,
    end,
    message: `The property \`${property}\` is not allowed in ${what.toLowerCase()}.`,
    help: "Remove it, or move it under `hints`.",
    pointer: at,
  };
}

/** One schema mismatch as a finding, or undefined when another rule reports it. */
function toFinding(
  context: Context,
  text: YamlText,
  mismatch: SchemaMismatch,
  what: string,
): DiagnosticDraft | undefined {
  const { keyword, pointer } = mismatch;
  if (isOtherRule(context, text, mismatch)) return undefined;
  if (keyword === "required" || keyword === "additionalProperties") {
    return toPropertyFinding(text, mismatch, what);
  }
  const node = findYamlNode(text.root, pointer);
  // A hazard form stands for the pattern rule of its key, but not for a length limit.
  if (node !== undefined && context.implicit.has(node) && !LENGTH_KEYWORDS.has(keyword)) {
    return undefined;
  }
  const [start, end] = placeIn(text, node);
  const name = lastPart(pointer);
  if (keyword === "enum" || keyword === "const") {
    const shown = node?.kind === "scalar" ? node.source : "";
    return {
      rule: "schema.enum",
      start,
      end,
      message: `The value \`${shown}\` is not allowed for \`${name}\`.`,
      help: "Use one of the values that the schema lists.",
      pointer,
    };
  }
  if (isPinsLimit(keyword, pointer)) {
    return {
      rule: "limit.exceeded",
      start,
      end,
      message: `The value of \`${name}\` is over its limit in pins.`,
      help: "Make the value smaller, or split the content.",
      pointer,
    };
  }
  return {
    rule: "schema.value",
    start,
    end,
    message: `The value of \`${name}\` is not valid for its schema.`,
    help: "Correct its type, form or range.",
    pointer,
  };
}

function reportText(context: Context, text: YamlText, schema: SchemaName, what: string): void {
  if (text.root?.kind !== "mapping") return;
  const seen = new Set<string>();
  for (const mismatch of findSchemaMismatches(schema, text.value)) {
    const finding = toFinding(context, text, mismatch, what);
    if (finding === undefined) continue;
    const key = `${finding.rule} ${finding.pointer ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    context.findings.push(withBlock(finding, text));
  }
}

/** The rules of the Schema stage, after the hazard pass. */
export function reportSchemas(context: Context): void {
  if (context.frontMatter !== undefined) {
    reportParseError(context, context.frontMatter);
    reportText(context, context.frontMatter, "front-matter", "The front matter");
  }
  for (const block of context.blocks) {
    reportParseError(context, block);
    const name = typeof block.node.name === "string" ? block.node.name : "";
    const schema = findBlockSchema(name);
    if (schema !== undefined && block.node.kind === "mapping") {
      reportText(context, block, schema, `The \`${name}\` block`);
    } else {
      reportCommonFields(context, block, `The \`${name}\` block`);
    }
  }
}

/** The keys that mean the same in every rich block, and are strings (R-SYN-410). */
const COMMON_TEXT_KEYS = ["title", "description"];

/**
 * A payload header or an extension block has no schema here, so only its common keys are
 * checked (packaging §6.2). Its `id` has the rules of the ID pass.
 */
function reportCommonFields(context: Context, block: BlockText, what: string): void {
  const { root, value } = block;
  if (root?.kind !== "mapping" || typeof value !== "object" || value === null) return;
  for (const key of COMMON_TEXT_KEYS) {
    if (!Object.hasOwn(value, key) || typeof Reflect.get(value, key) === "string") continue;
    const finding = toFinding(context, block, { keyword: "type", pointer: `/${key}` }, what);
    if (finding !== undefined) context.findings.push(withBlock(finding, block));
  }
}
