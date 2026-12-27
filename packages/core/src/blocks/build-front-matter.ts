/** `buildFrontMatter`: the Tavola YAML values of a YAML front matter node, as its `fields`. */
import type { BuildNode } from "../parse/tree-node.ts";
import { type JsonValue, parseTavolaYaml } from "../yaml/index.ts";
import { toTypedValue } from "./type-by-schema.ts";

type Fields = { [key: string]: JsonValue };

/** Set `fields` when the value parses with a mapping root (FR-001), and return them. */
export function buildFrontMatter(node: BuildNode): Fields | undefined {
  if (node.format !== "yaml" || typeof node.value !== "string") return undefined;
  const { root } = parseTavolaYaml(node.value);
  if (root?.kind !== "mapping") return undefined;
  const fields = toTypedValue(root, "front-matter");
  if (typeof fields !== "object" || fields === null || Array.isArray(fields)) return undefined;
  node.fields = fields;
  return fields;
}
