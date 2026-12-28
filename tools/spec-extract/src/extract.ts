/** Find the `example` fences of the specification and build a conformance case from each (conformance §1). */
import { CASE_ID, CLASSES, isRecord, REQUIREMENT } from "../../conformance/src/case.ts";

export interface SpecExample {
  /** The spec file path, relative to the root, such as `docs/spec/examples/body.md`. */
  source: string;
  /** The line of the opening fence, from 1. */
  line: number;
  id: string;
  requirement: string;
  classes: string[];
  fileName: string;
  text: string;
  tree: Record<string, unknown>;
  diagnostics: unknown[];
}

export interface ExampleProblem {
  source: string;
  line: number;
  message: string;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const MEMBER_KEYS = new Set(["id", "requirement", "classes", "file"]);
const TAB_MARKER = "→";

interface OpenFence {
  marker: string;
  line: number;
  isExample: boolean;
  members: string;
  body: string[];
}

/** The fence that a line opens, or `undefined`. A backtick fence has no backtick in its info string. */
function findOpenFence(line: string, index: number): OpenFence | undefined {
  const match = FENCE.exec(line);
  if (match === null) return undefined;
  const marker = match[1] ?? "";
  const rest = (match[2] ?? "").trim();
  if (marker.startsWith("`") && rest.includes("`")) return undefined;
  const word = rest.split(/\s+/)[0] ?? "";
  return {
    marker,
    line: index + 1,
    isExample: word === "example",
    members: rest.slice(word.length),
    body: [],
  };
}

function isClosingFence(line: string, open: OpenFence): boolean {
  const match = FENCE.exec(line);
  const marker = match?.[1] ?? "";
  return (
    marker[0] === open.marker[0] &&
    marker.length >= open.marker.length &&
    (match?.[2] ?? "").trim() === ""
  );
}

/** The `key=value` members after `example` in the info string, or a problem message. */
function parseMembers(text: string): Map<string, string> | string {
  const members = new Map<string, string>();
  for (const token of text.split(/\s+/).filter((part) => part !== "")) {
    const equals = token.indexOf("=");
    const key = equals === -1 ? token : token.slice(0, equals);
    if (equals === -1 || !MEMBER_KEYS.has(key)) return `unknown info member ${key}`;
    if (members.has(key)) return `info member ${key} repeats`;
    members.set(key, token.slice(equals + 1));
  }
  const id = members.get("id") ?? "";
  if (!CASE_ID.test(id)) return "id= must hold lowercase letters, digits and hyphens";
  if (!REQUIREMENT.test(members.get("requirement") ?? "")) {
    return "requirement= must be R-<AREA>-<NNN>";
  }
  if (!(members.get("classes") ?? "parser").split(",").every((name) => CLASSES.includes(name))) {
    return "classes= must be a comma list of class names";
  }
  return members;
}

/** The input, tree and diagnostics sections of an example body, or a problem message. */
function parseSections(
  body: readonly string[],
): { text: string; tree: Record<string, unknown>; diagnostics: unknown[] } | string {
  const sections: string[][] = [[]];
  for (const line of body) {
    if (line === ".") sections.push([]);
    else sections.at(-1)?.push(line);
  }
  if (sections.length !== 3) return "an example needs three sections split by '.' lines";
  const [input = [], treeLines = [], diagnosticLines = []] = sections;
  let tree: unknown;
  let diagnostics: unknown;
  try {
    tree = JSON.parse(treeLines.join("\n"));
    diagnostics = JSON.parse(diagnosticLines.join("\n"));
  } catch {
    return "the tree or the diagnostics section is not valid JSON";
  }
  if (!isRecord(tree)) return "the tree section must be a JSON object";
  if (!Array.isArray(diagnostics)) return "the diagnostics section must be a JSON array";
  const text = input.map((line) => `${line.replaceAll(TAB_MARKER, "\t")}\n`).join("");
  return { text, tree, diagnostics };
}

/** One example from its fence, or a problem message. */
function buildExample(source: string, fence: OpenFence): SpecExample | string {
  const members = parseMembers(fence.members);
  if (typeof members === "string") return members;
  const sections = parseSections(fence.body);
  if (typeof sections === "string") return sections;
  return {
    source,
    line: fence.line,
    id: members.get("id") ?? "",
    requirement: members.get("requirement") ?? "",
    classes: (members.get("classes") ?? "parser").split(","),
    fileName: members.get("file") ?? "case.tavola.md",
    ...sections,
  };
}

/** The examples of one spec file. A fence inside another fence is text, so a `text` fence can show the form. */
export function findExamples(
  source: string,
  text: string,
): { examples: SpecExample[]; problems: ExampleProblem[] } {
  const examples: SpecExample[] = [];
  const problems: ExampleProblem[] = [];
  let open: OpenFence | undefined;
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (open === undefined) {
      open = findOpenFence(line, index);
    } else if (!isClosingFence(line, open)) {
      open.body.push(line);
    } else {
      const example = open.isExample ? buildExample(source, open) : undefined;
      if (typeof example === "string") problems.push({ source, line: open.line, message: example });
      else if (example !== undefined) examples.push(example);
      open = undefined;
    }
  }
  if (open?.isExample === true) {
    problems.push({ source, line: open.line, message: "the example fence is not closed" });
  }
  return { examples, problems };
}

/** The conformance case of one example, with the `source` member that marks it as a written case. */
export function buildExampleCase(example: SpecExample): Record<string, unknown> {
  return {
    id: example.id,
    requirement: example.requirement,
    classes: example.classes,
    since: "1.0",
    source: example.source,
    input: { text: example.text, fileName: example.fileName },
    expect: { treeMatch: "subset", tree: example.tree, diagnostics: example.diagnostics },
  };
}
