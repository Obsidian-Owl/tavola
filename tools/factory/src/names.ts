import { existsSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { parseSync } from "oxc-parser";
import type { FactoryConfig, NameCase } from "./config.ts";
import { matchesAny, readText } from "./files.ts";
import { git } from "./git.ts";
import { field, isRecord, keysOf } from "./json.ts";
import { codeWords, type Lexicon, splitWords } from "./lexicon.ts";

/** One name fault (data model: NameProblem). `line` is 0 when the fault has no line. */
export interface NameProblem {
  readonly file: string;
  readonly line: number;
  /** The names section that the fault breaks, such as `names §5.1`. */
  readonly rule: string;
  readonly name: string;
  readonly fix: string;
}

/** One declared symbol that a term search lists. */
export interface SymbolRow {
  readonly kind: string;
  readonly name: string;
  readonly file: string;
  readonly line: number;
}

/** The old faults that the ratchet allows (data model: RatchetBaseline). */
export type RatchetBaseline = readonly Pick<NameProblem, "rule" | "file" | "name">[];

export const BASELINE_PATH = "tools/factory/names-baseline.json";

type CodeCase = "camelCase" | "PascalCase" | "UPPER_SNAKE";

/** A declared name in TypeScript code, with the case that its kind needs. */
interface Declaration {
  readonly kind: string;
  readonly name: string;
  readonly line: number;
  readonly cases: readonly CodeCase[];
  readonly isFunction: boolean;
}

/**
 * The repository files that the name checks read: each tracked or new file that Git does not
 * ignore and that `names.exclude` does not match.
 */
export function listFiles(root: string, config: FactoryConfig): string[] {
  return git(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"])
    .split("\0")
    .filter((file) => file.length > 0 && existsSync(join(root, file)))
    .filter((file) => !matchesAny(file, config.names.exclude))
    .toSorted();
}

/**
 * Checks the names of `files`, or of every file that the config does not exclude: the
 * TypeScript names (names §2 to §5.1), the paths (§5.3) and the schema keys (§5.2).
 */
export function checkNames(
  root: string,
  config: FactoryConfig,
  lexicon: Lexicon,
  files: readonly string[] = listFiles(root, config),
): NameProblem[] {
  const problems: NameProblem[] = [];
  const broken = new Set<string>();
  for (const file of files.filter(isSourceFile)) {
    const declarations = declarationsOf(file, readText(root, file) ?? "");
    if (declarations === undefined) broken.add(file);
    for (const declaration of declarations ?? []) {
      problems.push(...checkDeclaration(file, declaration, lexicon));
    }
  }
  problems.push(
    ...checkPaths(
      files.filter((file) => !broken.has(file)),
      config,
      lexicon,
    ),
  );
  for (const schema of files.filter((file) => SCHEMA_PATH.test(file))) {
    const nameCase = config.names.schemaCases[schema];
    if (nameCase === undefined) {
      const fix = "a schema with no case. Add it to names.schemaCases in factory.config.json.";
      problems.push({ file: schema, line: 1, rule: "names §5.2", name: schema, fix });
      continue;
    }
    problems.push(...checkSchema(schema, readText(root, schema) ?? "{}", nameCase, config));
  }
  return problems;
}

/** The schemas of the formats (FR-005). */
const SCHEMA_PATH = /^(docs\/spec\/)?schemas\/[^/]+\.schema\.json$/;

/** Each symbol whose words hold the words of `term`, such as `parseDocument` for `document`. */
export function findSymbols(root: string, config: FactoryConfig, term: string): SymbolRow[] {
  const wanted = splitWords(term).join(" ");
  return listFiles(root, config)
    .filter(isSourceFile)
    .flatMap((file) =>
      (declarationsOf(file, readText(root, file) ?? "", true) ?? [])
        .filter((symbol) => ` ${splitWords(symbol.name).join(" ")} `.includes(` ${wanted} `))
        .map((symbol) => ({ kind: symbol.kind, name: symbol.name, file, line: symbol.line })),
    );
}

/** One fault as one output line: `FILE:LINE RULE NAME: FIX` (contract §2). */
export function renderProblem(problem: NameProblem): string {
  return `${problem.file}:${problem.line} ${problem.rule} ${problem.name}: ${problem.fix}`;
}

/** The ratchet result: the new faults of each rule above the baseline, and advice for each rule below it. */
export function checkRatchet(
  problems: readonly NameProblem[],
  baseline: RatchetBaseline,
): { readonly failures: NameProblem[]; readonly advice: string[] } {
  const failures: NameProblem[] = [];
  const advice: string[] = [];
  const rules = new Set([...problems, ...baseline].map((problem) => problem.rule));
  for (const rule of [...rules].toSorted()) {
    const now = problems.filter((problem) => problem.rule === rule);
    const before = baseline.filter((problem) => problem.rule === rule).length;
    if (now.length > before) {
      failures.push(...withoutBaseline(now, baseline));
    } else if (now.length < before) {
      advice.push(
        `${rule}: ${now.length} faults, and the baseline holds ${before}. Run factory:names --write to lower the baseline to ${now.length}, and commit it.`,
      );
    }
  }
  return { failures, advice };
}

/** Reads the baseline. A missing baseline holds no faults. */
export function loadBaseline(root: string): RatchetBaseline {
  const text = readText(root, BASELINE_PATH);
  if (text === undefined) return [];
  const raw: unknown = JSON.parse(text);
  if (!Array.isArray(raw)) throw new Error(`${BASELINE_PATH}: not a JSON array`);
  return raw.map((entry: unknown) => ({
    rule: String(field(entry, "rule")),
    file: String(field(entry, "file")),
    name: String(field(entry, "name")),
  }));
}

/** Writes the faults as the new baseline, sorted, with no lines, so an edit above a fault changes nothing. */
export function writeBaseline(root: string, problems: readonly NameProblem[]): void {
  const entries = problems
    .map((problem) => ({ rule: problem.rule, file: problem.file, name: problem.name }))
    .toSorted((first, second) => keyOf(first).localeCompare(keyOf(second)));
  writeFileSync(join(root, BASELINE_PATH), `${JSON.stringify(entries, null, 2)}\n`);
}

/** The faults that the baseline does not hold. */
export function withoutBaseline(
  problems: readonly NameProblem[],
  baseline: RatchetBaseline,
): NameProblem[] {
  const left = new Map<string, number>();
  for (const entry of baseline) left.set(keyOf(entry), (left.get(keyOf(entry)) ?? 0) + 1);
  return problems.filter((problem) => {
    const count = left.get(keyOf(problem)) ?? 0;
    left.set(keyOf(problem), count - 1);
    return count <= 0;
  });
}

/**
 * Checks each name of the Names table of a plan (plan §5). Each word needs a glossary row. The
 * first word of a function name is a verb, and names §3 leaves the verbs open.
 */
export function checkPlanNames(root: string, lexicon: Lexicon, plan: string): NameProblem[] {
  const text = readText(root, plan);
  if (text === undefined) throw new Error(`${plan} does not exist`);
  const lines = text.split("\n");
  const header = lines.findIndex((line) => line.startsWith("| New public name |"));
  if (header === -1) throw new Error(`${plan} has no Names table "| New public name |"`);
  const problems: NameProblem[] = [];
  for (let index = header + 2; lines[index]?.startsWith("|") === true; index += 1) {
    const cell = (lines[index] ?? "").split("|")[1] ?? "";
    for (const name of codeWords(cell)) {
      const fix = planWordFault(name, lexicon);
      if (fix !== undefined)
        problems.push({ file: plan, line: index + 1, rule: "names §2", name, fix });
    }
  }
  return problems;
}

/** A synonym in any word, or a word with no glossary row. The verb table is open (names §3). */
function planWordFault(name: string, lexicon: Lexicon): string | undefined {
  const words = splitWords(name);
  const synonym = words.find((word) => lexicon.synonyms.has(word));
  if (synonym !== undefined) {
    return `"${synonym}" is a synonym. Use the glossary term "${lexicon.synonyms.get(synonym)}".`;
  }
  const nouns = /^[a-z]+[A-Z]/.test(name) ? words.slice(1) : words;
  const unknown = nouns.find((word) => !isKnownWord(word, lexicon));
  if (unknown === undefined) return undefined;
  return `"${unknown}" has no glossary row. Add the row before the code uses the word.`;
}

function isKnownWord(word: string, lexicon: Lexicon): boolean {
  const singular = word.endsWith("s") ? word.slice(0, -1) : word;
  return [word, singular].some(
    (form) =>
      /^\d+$/.test(form) ||
      lexicon.terms.has(form) ||
      lexicon.verbs.has(form) ||
      lexicon.shortForms.has(form) ||
      lexicon.shortNames.has(form),
  );
}

function keyOf(problem: Pick<NameProblem, "rule" | "file" | "name">): string {
  return `${problem.rule}\u0000${problem.file}\u0000${problem.name}`;
}

function isSourceFile(file: string): boolean {
  return file.endsWith(".ts") && !file.endsWith(".d.ts");
}

// ---- TypeScript names -------------------------------------------------------------------------

type AstNode = Record<string, unknown>;

/**
 * The declared names of a source file, or `undefined` when it does not parse. With
 * `symbolsOnly`, only module and class members.
 */
function declarationsOf(
  file: string,
  text: string,
  symbolsOnly = false,
): Declaration[] | undefined {
  const result = parseSource(file, text);
  const program: unknown = result.program;
  if (!isRecord(program) || result.errors.length > 0) return undefined;
  const lineStarts = [0, ...[...text.matchAll(/\n/g)].map((match) => match.index + 1)];
  const lineOf = (node: AstNode): number => {
    const offset = Number(node["start"]);
    return lineStarts.findLastIndex((lineStart) => lineStart <= offset) + 1;
  };
  const found: Declaration[] = [];
  const add = (id: unknown, kind: string, cases: readonly CodeCase[], symbol: boolean): void => {
    const name = field(id, "name");
    if (!isRecord(id) || id["type"] !== "Identifier" || typeof name !== "string") return;
    if (/^_*$/.test(name) || (symbolsOnly && !symbol)) return;
    const isFunction = kind === "function" || kind === "method";
    found.push({ kind, name, line: lineOf(id), cases, isFunction });
  };
  walk(program, [], (node, parents) => {
    for (const [id, kind, cases, symbol] of namesOf(node, parents)) add(id, kind, cases, symbol);
  });
  return found;
}

type ParseSource = typeof parseSync;
let parser: ParseSource | undefined;

/**
 * Parses with `oxc-parser`, loaded on first use. The review jobs run the CLI with no installed
 * packages, and no command that they run parses code.
 */
function parseSource(file: string, text: string): ReturnType<ParseSource> {
  if (parser === undefined) {
    const loaded = field(createRequire(import.meta.url)("oxc-parser"), "parseSync");
    if (!isParser(loaded)) throw new Error("oxc-parser has no parseSync function");
    parser = loaded;
  }
  return parser(file, text);
}

function isParser(value: unknown): value is ParseSource {
  return typeof value === "function";
}

type NameEntry = readonly [unknown, string, readonly CodeCase[], boolean];

const TYPE_KINDS: Readonly<Record<string, string>> = {
  ClassDeclaration: "class",
  TSInterfaceDeclaration: "interface",
  TSTypeAliasDeclaration: "type",
  TSEnumDeclaration: "enum",
};

const FUNCTION_TYPES: ReadonlySet<string> = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSMethodSignature",
  "TSDeclareFunction",
]);

/** The names that one node declares, each with its kind, its cases and whether it is a symbol. */
function namesOf(node: AstNode, parents: readonly AstNode[]): NameEntry[] {
  const type = String(node["type"]);
  const typeKind = TYPE_KINDS[type];
  if (typeKind !== undefined) return [[node["id"], typeKind, ["PascalCase"], true]];
  if (type === "TSTypeParameter") return [[node["name"], "type parameter", ["PascalCase"], false]];
  if (type === "MethodDefinition") {
    return node["kind"] === "constructor" ? [] : [[node["key"], "method", ["camelCase"], true]];
  }
  if (type === "PropertyDefinition" || type === "TSPropertySignature") {
    return node["computed"] === true ? [] : [[node["key"], "property", ["camelCase"], false]];
  }
  if (type === "VariableDeclarator") return variableNames(node, parents);
  return FUNCTION_TYPES.has(type) ? functionNames(node, type) : [];
}

/** The name of a function or method signature, and the names of its parameters. */
function functionNames(node: AstNode, type: string): NameEntry[] {
  const entries: NameEntry[] = [];
  if (type === "TSMethodSignature") entries.push([node["key"], "method", ["camelCase"], true]);
  if (type === "FunctionDeclaration" || type === "TSDeclareFunction") {
    entries.push([node["id"], "function", ["camelCase"], true]);
  }
  for (const id of asArray(node["params"]).flatMap(bindingsOf)) {
    entries.push([id, "parameter", ["camelCase"], false]);
  }
  return entries;
}

function variableNames(node: AstNode, parents: readonly AstNode[]): NameEntry[] {
  const id = node["id"];
  const value = node["init"];
  const valueType = field(value, "type");
  if (field(id, "type") !== "Identifier") {
    return bindingsOf(id).map((binding) => [binding, "variable", ["camelCase"], false] as const);
  }
  const moduleLevel = isModuleLevel(parents);
  const moduleConstant = moduleLevel && parents.at(-1)?.["kind"] === "const";
  if (valueType === "ArrowFunctionExpression" || valueType === "FunctionExpression") {
    return [[id, "function", ["camelCase"], moduleLevel]];
  }
  if (!moduleConstant) return [[id, "variable", ["camelCase"], moduleLevel]];
  const cases: CodeCase[] = isLiteral(value) ? ["UPPER_SNAKE"] : ["UPPER_SNAKE", "camelCase"];
  return [[id, "constant", cases, true]];
}

/** The identifiers that a binding pattern declares, such as `a` and `c` in `{ a, b: c }`. */
function bindingsOf(pattern: unknown): unknown[] {
  if (!isRecord(pattern)) return [];
  switch (pattern["type"]) {
    case "Identifier":
      return [pattern];
    case "AssignmentPattern":
      return bindingsOf(pattern["left"]);
    case "RestElement":
      return bindingsOf(pattern["argument"]);
    case "TSParameterProperty":
      return bindingsOf(pattern["parameter"]);
    case "ObjectPattern":
      return asArray(pattern["properties"]).flatMap((property) =>
        bindingsOf(field(property, "type") === "Property" ? field(property, "value") : property),
      );
    case "ArrayPattern":
      return asArray(pattern["elements"]).flatMap(bindingsOf);
    default:
      return [];
  }
}

/** A variable statement at the top of the module, exported or not. */
function isModuleLevel(parents: readonly AstNode[]): boolean {
  const [declaration, outer, top] = parents.toReversed();
  if (declaration?.["type"] !== "VariableDeclaration") return false;
  if (outer?.["type"] === "Program") return true;
  return outer?.["type"] === "ExportNamedDeclaration" && top?.["type"] === "Program";
}

/** An `as const` assertion: research calls its value a module constant. */
function isConstAssertion(node: AstNode): boolean {
  const type = node["typeAnnotation"];
  return (
    field(type, "type") === "TSTypeReference" && field(field(type, "typeName"), "name") === "const"
  );
}

function isLiteral(node: unknown): boolean {
  if (!isRecord(node)) return false;
  switch (node["type"]) {
    case "Literal":
      return node["regex"] === undefined && node["value"] !== null;
    case "TemplateLiteral":
      return asArray(node["expressions"]).length === 0;
    case "TSAsExpression":
      return isConstAssertion(node) || isLiteral(node["expression"]);
    case "ParenthesizedExpression":
      return isLiteral(node["expression"]);
    case "UnaryExpression":
      return isLiteral(node["argument"]);
    default:
      return false;
  }
}

/** Calls `visit` for each AST node, with its parents, outermost first. */
function walk(
  node: AstNode,
  parents: readonly AstNode[],
  visit: (node: AstNode, parents: readonly AstNode[]) => void,
): void {
  visit(node, parents);
  const inside = [...parents, node];
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (isRecord(child) && typeof child["type"] === "string") walk(child, inside, visit);
    }
  }
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function checkDeclaration(file: string, declaration: Declaration, lexicon: Lexicon): NameProblem[] {
  const fault = (rule: string, fix: string): NameProblem => ({
    file,
    line: declaration.line,
    rule,
    name: declaration.name,
    fix,
  });
  const problems: NameProblem[] = [];
  const { name, cases } = declaration;
  if (!cases.some((nameCase) => hasCase(name, nameCase))) {
    const wanted = cases[0] ?? "camelCase";
    problems.push(
      fault("names §5.1", `a ${declaration.kind} is ${wanted}: ${toCase(name, wanted)}`),
    );
  }
  const verbFix = declaration.isFunction ? verbFault(file, name, lexicon) : undefined;
  if (verbFix !== undefined) problems.push(fault("names §3", verbFix));
  const wordFix = wordFault(name, lexicon);
  if (wordFix !== undefined) problems.push(fault(wordFix.rule, wordFix.fix));
  return problems;
}

function verbFault(file: string, name: string, lexicon: Lexicon): string | undefined {
  const verb = splitWords(name)[0] ?? "";
  if (lexicon.vagueVerbs.has(verb)) {
    return `"${verb}" is a vague verb. Use a specific verb of names §3 that says what the function does.`;
  }
  if (lexicon.factoryVerbs.has(verb) && !file.startsWith("tools/factory/")) {
    return `the verb "${verb}" is for tools/factory only. Use a verb of names §3, such as validate or assert.`;
  }
  return undefined;
}

/** The first word fault of a name: a generic name, a banned word, a synonym or a short form. */
function wordFault(name: string, lexicon: Lexicon): { rule: string; fix: string } | undefined {
  const words = splitWords(name);
  const rest = words.length > 1 && lexicon.verbs.has(words[0] ?? "") ? words.slice(1) : words;
  if (rest.every((word) => lexicon.genericNames.has(word))) {
    return { rule: "names §4", fix: "a generic name. Name what the value holds." };
  }
  for (const word of words) {
    const banned = lexicon.bannedWords.get(word);
    if (banned !== undefined) {
      return {
        rule: "names §4",
        fix: `never "${word}" in a name: ${replaceWord(name, word, banned)}`,
      };
    }
    const term = lexicon.synonyms.get(word);
    if (term !== undefined) {
      return {
        rule: "names §2",
        fix: `use the glossary term "${term}": ${replaceWord(name, word, term)}`,
      };
    }
    if (isShortForm(word, lexicon)) {
      return {
        rule: "names §4",
        fix: `"${word}" is a short form that glossary §5 does not list. Use the full word.`,
      };
    }
  }
  return undefined;
}

function isShortForm(word: string, lexicon: Lexicon): boolean {
  return (
    word.length > 1 &&
    !/[aeiouy0-9]/.test(word) &&
    !lexicon.shortForms.has(word) &&
    !lexicon.shortNames.has(word) &&
    !lexicon.terms.has(word)
  );
}

/** The name with `word` replaced by `replacement`, in the case of the name. */
function replaceWord(name: string, word: string, replacement: string): string {
  const words = splitWords(name).flatMap((part) =>
    part === word ? splitWords(replacement) : [part],
  );
  return joinWords(words, caseOf(name));
}

function caseOf(name: string): CodeCase {
  if (hasCase(name, "UPPER_SNAKE") && /[A-Z]/.test(name)) return "UPPER_SNAKE";
  return /^[A-Z]/.test(name) ? "PascalCase" : "camelCase";
}

function hasCase(name: string, nameCase: CodeCase): boolean {
  if (nameCase === "UPPER_SNAKE") return /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(name);
  const start = nameCase === "camelCase" ? /^_*[a-z]/ : /^[A-Z]/;
  const body = name.replace(/^_+/, "");
  return start.test(name) && /^[A-Za-z0-9]+$/.test(body) && !/[A-Z]{2}/.test(body);
}

function toCase(name: string, nameCase: CodeCase): string {
  return joinWords(splitWords(name), nameCase);
}

function joinWords(words: readonly string[], nameCase: CodeCase): string {
  if (nameCase === "UPPER_SNAKE") return words.map((word) => word.toUpperCase()).join("_");
  const capital = words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`);
  if (nameCase === "PascalCase") return capital.join("");
  return [words[0] ?? "", ...capital.slice(1)].join("");
}

// ---- Paths and format keys --------------------------------------------------------------------

const PATH_CASES: Readonly<Record<NameCase, RegExp>> = {
  "kebab-case": /^[a-z0-9]+(-[a-z0-9]+)*$/,
  camelCase: /^[a-z][a-zA-Z0-9]*$/,
  "NNN-kebab-case": /^\d{3}-[a-z0-9]+(-[a-z0-9]+)*$/,
};

/** Checks each file and folder against the first row of the glob table that it matches (U30). */
function checkPaths(
  files: readonly string[],
  config: FactoryConfig,
  lexicon: Lexicon,
): NameProblem[] {
  const problems: NameProblem[] = [];
  for (const path of [...foldersOf(files), ...files]) {
    if (path.split("/").some((part) => part.startsWith("."))) continue;
    if (matchesAny(path, config.names.exclude)) continue;
    const isFolder = path.endsWith("/");
    const rule = config.names.paths.find(
      (row) => row.glob.endsWith("/") === isFolder && matchesAny(path, [row.glob]),
    );
    if (rule === undefined) continue;
    const base =
      path
        .slice(0, isFolder ? -1 : undefined)
        .split("/")
        .pop() ?? "";
    const segments = isFolder ? [base] : base.split(".").slice(0, -1);
    const name =
      segments.find((segment) => !PATH_CASES[rule.case].test(segment)) ?? segments[0] ?? "";
    const wanted = joinPath(splitWords(name), rule.case);
    if (!PATH_CASES[rule.case].test(name)) {
      const fix = `rename to ${wanted}. The glob table row ${rule.glob} wants ${rule.case}.`;
      problems.push({ file: path, line: 1, rule: "names §5.3", name, fix });
    } else if (lexicon.genericModules.has(name)) {
      const fix = "a generic module name. Name it after its concept.";
      problems.push({ file: path, line: 1, rule: "names §4", name, fix });
    }
  }
  return problems;
}

/** Each folder that holds one of `files`, as `a/`, `a/b/`, and so on. */
function foldersOf(files: readonly string[]): string[] {
  const folders = new Set<string>();
  for (const file of files) {
    const parts = file.split("/").slice(0, -1);
    for (let index = 1; index <= parts.length; index++) {
      folders.add(`${parts.slice(0, index).join("/")}/`);
    }
  }
  return [...folders].toSorted();
}

function joinPath(words: readonly string[], nameCase: NameCase): string {
  if (nameCase === "camelCase") return joinWords(words, "camelCase");
  return nameCase === "kebab-case" ? words.join("-") : `NNN-${words.join("-")}`;
}

/** Checks the property keys, and in a kebab-case schema the enum values, of one schema (names §5.2). */
function checkSchema(
  file: string,
  text: string,
  nameCase: NameCase,
  config: FactoryConfig,
): NameProblem[] {
  const lines = text.split("\n");
  const problems: NameProblem[] = [];
  const seen = new Set<string>();
  const add = (name: string): void => {
    if (config.names.externalKeys.includes(name) || PATH_CASES[nameCase].test(name)) return;
    if (seen.has(name)) return;
    seen.add(name);
    const line = lines.findIndex((row) => row.includes(`"${name}"`)) + 1;
    const fix = `a format key here is ${nameCase}: ${joinPath(splitWords(name), nameCase)}`;
    problems.push({ file, line, rule: "names §5.2", name, fix });
  };
  const visitValue = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visitValue);
      return;
    }
    if (!isRecord(value)) return;
    keysOf(value["properties"]).forEach(add);
    const values = value["enum"];
    if (nameCase === "kebab-case" && Array.isArray(values)) {
      values.filter(isEnumName).forEach(add);
    }
    Object.values(value).forEach(visitValue);
  };
  const schema = parseJson(text);
  if (schema === undefined) {
    return [
      { file, line: 1, rule: "names §5.2", name: file, fix: "a schema that is not valid JSON" },
    ];
  }
  visitValue(schema);
  return problems;
}

/** A schema that is not valid JSON, such as one in the middle of an edit. The hook skips it. */
export function isBrokenSchema(root: string, file: string): boolean {
  return SCHEMA_PATH.test(file) && parseJson(readText(root, file) ?? "{}") === undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** An enum value that is a name, not a number, a media type or a sentence. */
function isEnumName(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z][A-Za-z0-9_-]*$/.test(value);
}
