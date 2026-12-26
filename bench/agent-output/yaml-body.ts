// Tavola YAML for the prototype checker: one document, no anchors, aliases, tags, merge keys
// or duplicate keys (format §5). A plain scalar in a string field keeps its source text, and a
// hazard form gives syntax.yaml-implicit-type (tavola-grammar §8).
import { isAlias, isMap, isPair, isScalar, isSeq, LineCounter, parseAllDocuments, type Node, type Pair, Scalar } from "yaml";

export const STRING_KEYS = new Set([
  "id", "title", "description", "source", "data", "x", "y", "series", "x-title", "y-title", "csv",
  "topics", "audience", "theme", "lang", "date", "updated", "name", "purpose", "url", "categories",
]);

const HAZARDS: readonly RegExp[] = [
  /^(?:y|Y|yes|Yes|YES|n|N|no|No|NO|on|On|ON|off|Off|OFF)$/,
  /^0[0-9]+$/,
  /^[0-9]+(?::[0-5]?[0-9])+(?:\.[0-9]*)?$/,
  /^0[xob][0-9a-fA-F]+$/,
  /^[-+]?\.(?:inf|Inf|INF|nan|NaN|NAN)$/,
  /^(?:null|Null|NULL|~)$/,
  /^\+/,
  /^-?[0-9]+\.[0-9]*0$/,
];

export interface YamlProblem {
  readonly rule: "schema.body-parse" | "syntax.yaml-feature" | "syntax.yaml-implicit-type";
  readonly message: string;
  readonly offset: number; // offset in the YAML text
  readonly length: number;
  readonly key?: string;
}

export interface YamlResult {
  readonly value?: Record<string, unknown>;
  readonly problems: YamlProblem[];
  readonly flowCollection: boolean; // a flow mapping or sequence is in the text (W21)
}

export function parseTavolaYaml(text: string): YamlResult {
  const problems: YamlProblem[] = [];
  const flowCollection = /(^|[:\-]\s+)[{[]/m.test(text);
  if (text.trimStart().startsWith("{")) {
    try {
      const value: unknown = JSON.parse(text);
      if (value === null || typeof value !== "object" || Array.isArray(value)) {
        return { problems: [{ rule: "schema.body-parse", message: "The body is not one JSON object.", offset: 0, length: 1 }], flowCollection };
      }
      return { value: value as Record<string, unknown>, problems, flowCollection };
    } catch (error) {
      return { problems: [{ rule: "schema.body-parse", message: `The body does not parse as JSON: ${(error as Error).message}`, offset: 0, length: 1 }], flowCollection };
    }
  }
  const lineCounter = new LineCounter();
  const documents = parseAllDocuments(text, { schema: "core", uniqueKeys: true, lineCounter, prettyErrors: false });
  const list = Array.isArray(documents) ? documents : [];
  if (list.length === 0) {
    return { problems: [{ rule: "schema.body-parse", message: "The body is empty.", offset: 0, length: 0 }], flowCollection };
  }
  if (list.length > 1) {
    const second = list[1].range[0];
    problems.push({ rule: "syntax.yaml-feature", message: "The body holds a second YAML document.", offset: second, length: 3 });
  }
  const document = list[0];
  if (document.directives?.docStart === true && /^\s*%/.test(text)) {
    problems.push({ rule: "syntax.yaml-feature", message: "The body holds a YAML directive.", offset: 0, length: 1 });
  }
  for (const error of document.errors) {
    const offset = error.pos[0];
    if (error.code === "DUPLICATE_KEY") {
      problems.push({ rule: "syntax.yaml-feature", message: "The body holds a duplicate key.", offset, length: error.pos[1] - offset });
    } else {
      problems.push({ rule: "schema.body-parse", message: `The body does not parse as YAML: ${error.message.split("\n")[0]}`, offset, length: error.pos[1] - offset });
    }
  }
  if (problems.some((problem) => problem.rule === "schema.body-parse")) {
    return { problems, flowCollection };
  }
  const root = document.contents;
  if (!isMap(root)) {
    problems.push({ rule: "schema.body-parse", message: "The body is not one YAML mapping.", offset: 0, length: 1 });
    return { problems, flowCollection };
  }
  const value = toValue(root, undefined, problems) as Record<string, unknown>;
  return { value, problems, flowCollection };
}

function feature(node: Node, problems: YamlProblem[]): void {
  const range = node.range ?? [0, 0, 0];
  if ("anchor" in node && typeof node.anchor === "string") {
    problems.push({ rule: "syntax.yaml-feature", message: "The body holds a YAML anchor.", offset: range[0], length: 1 });
  }
  if (node.tag !== undefined) {
    problems.push({ rule: "syntax.yaml-feature", message: "The body holds a YAML tag.", offset: range[0], length: 1 });
  }
}

function toValue(node: unknown, key: string | undefined, problems: YamlProblem[]): unknown {
  if (isAlias(node)) {
    problems.push({ rule: "syntax.yaml-feature", message: "The body holds a YAML alias.", offset: node.range?.[0] ?? 0, length: 1 });
    return undefined;
  }
  if (isMap(node)) {
    feature(node, problems);
    const result: Record<string, unknown> = {};
    for (const pair of node.items as Pair[]) {
      if (!isPair(pair)) {
        continue;
      }
      const keyNode = pair.key;
      if (!isScalar(keyNode)) {
        problems.push({ rule: "syntax.yaml-feature", message: "The body holds a complex key.", offset: (keyNode as Node | null)?.range?.[0] ?? 0, length: 1 });
        continue;
      }
      const name = String(keyNode.source ?? keyNode.value);
      if (name === "<<") {
        problems.push({ rule: "syntax.yaml-feature", message: "The body holds a merge key.", offset: keyNode.range?.[0] ?? 0, length: 2 });
        continue;
      }
      result[name] = toValue(pair.value, name, problems);
    }
    return result;
  }
  if (isSeq(node)) {
    feature(node, problems);
    return node.items.map((item) => toValue(item, key, problems));
  }
  if (isScalar(node)) {
    feature(node, problems);
    const scalar = node as Scalar;
    if (scalar.type === Scalar.PLAIN && key !== undefined && STRING_KEYS.has(key)) {
      const source = String(scalar.source ?? scalar.value ?? "");
      if (key !== "tavola" && HAZARDS.some((pattern) => pattern.test(source))) {
        const range = scalar.range ?? [0, 0, 0];
        problems.push({ rule: "syntax.yaml-implicit-type", message: `The unquoted value \`${source}\` of \`${key}\` can read as another type.`, offset: range[0], length: range[1] - range[0], key });
      }
      return source;
    }
    return scalar.value;
  }
  return node ?? null;
}
