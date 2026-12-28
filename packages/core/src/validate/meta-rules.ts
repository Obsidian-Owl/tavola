/** The Structure stage rules of the `meta` category (rules §meta rules). */
import { SCHEMA_DOCUMENTS } from "@tavola/schemas";
import { VERSION_LINE } from "../parse/find-version.ts";
import { splitLines } from "../parse/split-regions.ts";
import type { YamlMapping } from "../yaml/index.ts";
import {
  type Context,
  type DiagnosticDraft,
  type FrontMatterText,
  joinPointer,
} from "./context.ts";

const REQUIRED_FIELDS = ["tavola", "title", "description", "date"];
const DESCRIBING_FIELDS = ["topics", "audience"];
const VERSION_KEY = /^tavola:/;
const VERSION_VALUE = /^tavola:[ \t]*/;

/** The keys that a schema object names under `properties`. */
function findPropertyNames(schema: unknown): Set<string> {
  const properties =
    typeof schema === "object" && schema !== null ? Reflect.get(schema, "properties") : undefined;
  return new Set(
    typeof properties === "object" && properties !== null ? Object.keys(properties) : [],
  );
}

const FRONT_MATTER_SCHEMA = SCHEMA_DOCUMENTS["front-matter"];
const TOP_KEYS = findPropertyNames(FRONT_MATTER_SCHEMA);
const DECK_KEYS = findPropertyNames(
  Reflect.get(Object(Reflect.get(Object(FRONT_MATTER_SCHEMA), "properties")), "deck"),
);

/** A finding for the whole file or front matter, at line 1, column 1 (R-VAL-005). */
function atFileStart(
  context: Context,
  rule: string,
  message: string,
  help: string,
): DiagnosticDraft {
  const lineEnd = context.text.search(/[\r\n]|$/);
  return { rule, start: 0, end: context.unitBytes[lineEnd] ?? 0, message, help };
}

function byteOf(context: Context, unit: number): number {
  return context.unitBytes[unit] ?? 0;
}

/**
 * `meta.version-line` for each top-level `tavola:` line after the first, or a first one in a
 * wrong form. It returns the number of those lines: a quoted `"tavola"` key is no version line.
 */
function reportVersionLines(context: Context, text: FrontMatterText): number {
  let count = 0;
  for (const line of splitLines(context.text, text.valueStart, text.valueEnd)) {
    const content = context.text.slice(line.start, Math.min(line.end, text.valueEnd));
    if (!VERSION_KEY.test(content)) continue;
    count += 1;
    const lineStart = byteOf(context, line.start);
    const lineEnd = byteOf(context, Math.min(line.end, text.valueEnd));
    if (count > 1) {
      context.findings.push({
        rule: "meta.version-line",
        start: lineStart,
        end: lineEnd,
        message: "The `tavola` line appears twice in the front matter.",
        help: "Delete the second `tavola` line.",
      });
    } else if (!VERSION_LINE.test(content)) {
      const valueStart = line.start + (VERSION_VALUE.exec(content)?.[0].length ?? 0);
      context.findings.push({
        rule: "meta.version-line",
        start: byteOf(context, valueStart),
        end: lineEnd,
        message: "The version on the `tavola` line is not valid.",
        help: 'Write the version as two numbers in quotes, such as `"1.0"`.',
      });
    }
  }
  return count;
}

/** `meta.unknown-key` for each key that the front matter schema does not define. */
function reportKeys(context: Context, root: YamlMapping, known: Set<string>, under: string): void {
  for (const entry of root.entries) {
    const name = entry.keyString;
    if (known.has(name) || name.startsWith("x-")) continue;
    context.findings.push({
      rule: "meta.unknown-key",
      start: entry.key.byteStart,
      end: entry.key.byteEnd,
      message: `The front matter key \`${under}${name}\` is not part of the specification.`,
      help: "Remove the key, or start its name with `x-`.",
      pointer: joinPointer(under === "" ? "" : "/deck", name),
    });
  }
}

/** `meta.field-required` for each required field that a Tavola file lacks. */
function reportRequired(
  context: Context,
  root: YamlMapping | undefined,
  where: string,
  hasVersionLine = false,
): void {
  const keys = new Set(root?.entries.map((entry) => entry.keyString));
  // Only a raw `tavola:` line declares the version (grammar §3), not a quoted key.
  if (hasVersionLine) keys.add("tavola");
  else keys.delete("tavola");
  for (const field of REQUIRED_FIELDS.filter((name) => !keys.has(name))) {
    context.findings.push(
      atFileStart(
        context,
        "meta.field-required",
        `${where} has no \`${field}\` field.`,
        `Add a \`${field}\` line to the front matter.`,
      ),
    );
  }
}

/** `meta.self-describing` and `meta.unknown-key`, for front matter that parses. */
function reportFields(context: Context, root: YamlMapping): void {
  const keys = new Set(root.entries.map((entry) => entry.keyString));
  const absent = DESCRIBING_FIELDS.filter((name) => !keys.has(name)).map((name) => `\`${name}\``);
  if (absent.length > 0) {
    context.findings.push(
      atFileStart(
        context,
        "meta.self-describing",
        `The front matter has no ${absent.join(" or ")}, so agents cannot tell what the file is for.`,
        `Add ${absent.join(" and ")} to the front matter.`,
      ),
    );
  }
  reportKeys(context, root, TOP_KEYS, "");
  const deck = root.entries.find((entry) => entry.keyString === "deck")?.value;
  if (deck?.kind === "mapping") reportKeys(context, deck, DECK_KEYS, "deck.");
}

/** The `meta` rules of the Structure stage. */
export function reportMeta(context: Context): void {
  const text = context.frontMatter;
  const hasFrontMatter = context.tree.children.some((node) => node.type === "frontmatter");
  if (!hasFrontMatter && !context.isTavola) {
    context.findings.push(
      atFileStart(
        context,
        "meta.front-matter-missing",
        "The file has no front matter, so search tools cannot filter it.",
        "Add front matter with a `title`, `description`, `topics` and `audience`.",
      ),
    );
  }
  const versionLines = text === undefined ? 0 : reportVersionLines(context, text);
  const root = text?.root?.kind === "mapping" ? text.root : undefined;
  // No front matter, or one that is not YAML, such as opaque TOML (R-SYN-306): no field reads.
  if (context.isTavola && text === undefined) reportRequired(context, undefined, "The file");
  if (root === undefined) return;
  if (context.isTavola) reportRequired(context, root, "The front matter", versionLines > 0);
  reportFields(context, root);
}
