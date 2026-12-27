import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "./names-fixture.ts";

/** The parts of the built @tavola/core that these tests call (plan §5 of feature 014). */
interface YamlSpan {
  byteStart: number;
  byteEnd: number;
}
interface YamlScalar extends YamlSpan {
  kind: "scalar";
  style: string;
  source: string;
  value: string | number | boolean | null;
}
interface YamlMapping extends YamlSpan {
  kind: "mapping";
  entries: { key: YamlScalar; keyString: string; value: YamlNode }[];
}
interface YamlSequence extends YamlSpan {
  kind: "sequence";
  items: YamlNode[];
}
type YamlNode = YamlScalar | YamlMapping | YamlSequence;
interface DiagnosticLocation extends YamlSpan {
  startLine: number;
  startColumn: number;
  pointer?: string;
}
interface Diagnostic {
  rule: string;
  severity: string;
  message: string;
  location: DiagnosticLocation;
}
interface ParseResult {
  root?: YamlNode;
  comments: (YamlSpan & { text: string })[];
  diagnostics: Diagnostic[];
}
interface ParseOptions {
  start?: { byte: number; line: number };
  json?: boolean;
}
interface Core {
  parseTavolaYaml: (text: string, options?: ParseOptions) => ParseResult;
  toJsonValue: (node: YamlNode) => unknown;
}
interface Schemas {
  findSchemaMismatches: (schema: string, value: unknown) => unknown[];
}

let coreModule: unknown;
let schemasModule: unknown;

function isCore(value: unknown): value is Core {
  return typeof value === "object" && value !== null && "parseTavolaYaml" in value;
}

function isSchemas(value: unknown): value is Schemas {
  return typeof value === "object" && value !== null && "findSchemaMismatches" in value;
}

/** The built @tavola/core. Each test fails here until the parser exists. */
function getCore(): Core {
  assert.ok(isCore(coreModule), "@tavola/core exports no parseTavolaYaml");
  return coreModule;
}

function getSchemas(): Schemas {
  assert.ok(isSchemas(schemasModule), "@tavola/schemas exports no findSchemaMismatches");
  return schemasModule;
}

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** The `run` line of one `mise` task. */
function findTaskRun(task: string): string | undefined {
  const mise = readFileSync(join(REPO_ROOT, "mise.toml"), "utf8");
  const header = `[tasks.${task}]\n`;
  if (!mise.includes(header)) return undefined;
  const rest = mise.slice(mise.indexOf(header) + header.length);
  const end = rest.search(/^\[/m);
  return /^run = "(.+)"$/m.exec(end === -1 ? rest : rest.slice(0, end))?.[1];
}

function loadModule(path: string): Promise<unknown> {
  return import(pathToFileURL(join(REPO_ROOT, path)).href);
}

/** Build the workspace with the `run` line of the types task, then load the built packages. */
before(async () => {
  const run = findTaskRun("types");
  assert.ok(run !== undefined, "mise.toml has no run line for the task types");
  const build = spawnSync("sh", ["-c", run], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
  });
  assert.equal(build.status, 0, `types failed:\n${build.stdout}\n${build.stderr}`);
  coreModule = await loadModule("packages/core/dist/index.js");
  schemasModule = await loadModule("packages/schemas/dist/index.js");
});

/** Parse a text that has no error, and return its JSON value. */
function readValue(text: string, options?: ParseOptions): unknown {
  const result = getCore().parseTavolaYaml(text, options);
  assert.deepEqual(result.diagnostics, [], `unexpected diagnostics for:\n${text}`);
  assert.ok(result.root !== undefined, "no root for a text with no error");
  return getCore().toJsonValue(result.root);
}

/**
 * Parse a text that has one error, and check its rule and its location. `at` is the first text
 * at the error, or its UTF-16 index.
 */
function readError(
  text: string,
  rule: string,
  at: string | number,
  options?: ParseOptions,
): Diagnostic {
  const result = getCore().parseTavolaYaml(text, options);
  assert.equal(result.root, undefined, `a root despite an error in:\n${text}`);
  assert.equal(result.diagnostics.length, 1, `not one diagnostic for:\n${text}`);
  const [diagnostic] = result.diagnostics;
  assert.ok(diagnostic !== undefined);
  assert.equal(diagnostic.rule, rule, `wrong rule for:\n${text}`);
  assert.equal(diagnostic.severity, "error");
  const index = typeof at === "number" ? at : text.indexOf(at);
  assert.ok(index !== -1, `the text has no ${String(at)}`);
  const byteStart = Buffer.byteLength(text.slice(0, index)) + (options?.start?.byte ?? 0);
  assert.equal(diagnostic.location.byteStart, byteStart, `wrong byteStart for:\n${text}`);
  assert.deepEqual(getSchemas().findSchemaMismatches("diagnostic", diagnostic), []);
  return diagnostic;
}

/** The value node of a key in a mapping root. */
function findEntryValue(root: YamlNode | undefined, key: string): YamlNode {
  assert.ok(root?.kind === "mapping", "the root is not a mapping");
  const entry = root.entries.find((candidate) => candidate.keyString === key);
  assert.ok(entry !== undefined, `no key ${key}`);
  return entry.value;
}

/** The style of the scalar value of a key in a mapping root. */
function findEntryStyle(root: YamlNode | undefined, key: string): string {
  const node = findEntryValue(root, key);
  assert.ok(node.kind === "scalar", `the value of ${key} is not a scalar`);
  return node.style;
}

/** Block mappings nested `depth` deep, with a scalar in the deepest. */
function nestBlock(depth: number): string {
  return Array.from({ length: depth }, (_entry, level) =>
    level === depth - 1 ? `${"  ".repeat(level)}key: x` : `${"  ".repeat(level)}key:`,
  ).join("\n");
}

/** Empty flow sequences nested `depth` deep. */
function nestFlow(depth: number): string {
  return `${"[".repeat(depth)}${"]".repeat(depth)}`;
}

/** JSON objects nested `depth` deep. */
function nestJson(depth: number): string {
  return `${'{"key":'.repeat(depth)}1${"}".repeat(depth)}`;
}

function listBlockItems(count: number): string {
  return "- x\n".repeat(count);
}

function listFlowItems(count: number): string {
  return `[${Array.from({ length: count }, () => "x").join(", ")}]`;
}

function listEntries(count: number): string {
  return Array.from({ length: count }, (_entry, index) => `k${index}: v`).join("\n");
}

describe("Tavola YAML", () => {
  it("014/S-001 plain scalars follow the typing row of grammar §8 and keep their source text", () => {
    const text = [
      "empty:",
      "null-word: null",
      "yes-word: true",
      "no-word: false",
      "integer: -12",
      "version: 1.10",
      "exponent: 2e3",
      "tilde: ~",
      "yaml11: yes",
      "hex: 0x1F",
      "infinity: .inf",
      "date: 2026-12-11",
      "date-time: 2026-12-11T10:00:00+11:00",
      "zero-first: 012",
      "huge: 1e400",
      "",
    ].join("\n");
    assert.deepEqual(readValue(text), {
      empty: null,
      "null-word": null,
      "yes-word": true,
      "no-word": false,
      integer: -12,
      version: 1.1,
      exponent: 2000,
      tilde: "~",
      yaml11: "yes",
      hex: "0x1F",
      infinity: ".inf",
      date: "2026-12-11",
      "date-time": "2026-12-11T10:00:00+11:00",
      "zero-first": "012",
      huge: Number.POSITIVE_INFINITY,
    });
    assert.equal(readValue("# only a comment\n"), null);
    const { root } = getCore().parseTavolaYaml(text);
    const version = findEntryValue(root, "version");
    assert.ok(version.kind === "scalar");
    assert.deepEqual([version.style, version.source, version.value], ["plain", "1.10", 1.1]);
  });

  it("014/S-002 quoted and block scalars give strings by the YAML rules", () => {
    const text = [
      "single: 'it''s # not a comment'",
      String.raw`double: "tab\there \u00e9 \"q\" \\ end"`,
      'quoted-true: "true"',
      'fold: "one',
      '  two"',
      "plain: first",
      "  second",
      "",
      "  third",
      "literal: |",
      "  line one",
      "    indented",
      "",
      "  last",
      "keep: |+",
      "  kept",
      "",
      "strip: >-",
      "  folded",
      "  text",
      "",
      "  para",
      "indent: |2",
      "    two spaces",
      "",
    ].join("\n");
    assert.deepEqual(readValue(text), {
      single: "it's # not a comment",
      double: 'tab\there é "q" \\ end',
      "quoted-true": "true",
      fold: "one two",
      plain: "first second\nthird",
      literal: "line one\n  indented\n\nlast\n",
      keep: "kept\n\n",
      strip: "folded text\npara",
      indent: "  two spaces\n",
    });
    const { root } = getCore().parseTavolaYaml(text);
    // Keep chomping keeps the trailing line breaks, so the source holds them too.
    const kept = getCore().parseTavolaYaml("a: |+\n  hello\n\n\nnext: v\n").root;
    const keptValue = findEntryValue(kept, "a");
    assert.ok(keptValue.kind === "scalar");
    assert.deepEqual(
      [keptValue.value, keptValue.source, keptValue.byteStart, keptValue.byteEnd],
      ["hello\n\n\n", "|+\n  hello\n\n\n", 3, 16],
    );
    assert.deepEqual(
      ["single", "double", "plain", "literal", "strip"].map((key) => findEntryStyle(root, key)),
      ["single-quoted", "double-quoted", "plain", "literal", "folded"],
    );
  });

  it("014/S-003 collections keep their shape, their byte spans and their comments", () => {
    const text = [
      "# top comment",
      "list:",
      "  - one",
      "  - [two, {three: 3}]",
      "  - key: v   # trailing",
      "    other: w",
      "map: {ex: 1, why: [a, b]}",
      'café: "ü"',
      "",
    ].join("\n");
    const start = { byte: 100, line: 5 };
    assert.deepEqual(readValue(text, { start }), {
      list: ["one", ["two", { three: 3 }], { key: "v", other: "w" }],
      map: { ex: 1, why: ["a", "b"] },
      café: "ü",
    });
    const result = getCore().parseTavolaYaml(text, { start });
    const trailing = 100 + Buffer.byteLength(text.slice(0, text.indexOf("# trailing")));
    assert.deepEqual(result.comments, [
      { text: " top comment", byteStart: 100, byteEnd: 113 },
      { text: " trailing", byteStart: trailing, byteEnd: trailing + 10 },
    ]);
    const list = findEntryValue(result.root, "list");
    assert.ok(list.kind === "sequence");
    const listStart = 100 + text.indexOf("- one");
    const listEnd = 100 + text.indexOf("w\n") + 1;
    assert.deepEqual([list.byteStart, list.byteEnd], [listStart, listEnd]);
    const flow = list.items[1];
    assert.ok(flow?.kind === "sequence");
    const three = flow.items[1];
    assert.ok(three?.kind === "mapping");
    const threeStart = 100 + text.indexOf("{three: 3}");
    assert.deepEqual([three.byteStart, three.byteEnd], [threeStart, threeStart + 10]);
    const [one] = list.items;
    assert.ok(one?.kind === "scalar");
    const oneStart = 100 + Buffer.byteLength(text.slice(0, text.indexOf("one")));
    assert.deepEqual([one.byteStart, one.byteEnd], [oneStart, oneStart + 3]);
    const accent = findEntryValue(result.root, "café");
    assert.ok(accent.kind === "scalar");
    const accentStart = 100 + Buffer.byteLength(text.slice(0, text.indexOf('"ü"')));
    assert.deepEqual([accent.byteStart, accent.byteEnd], [accentStart, accentStart + 4]);
    // A key such as `__proto__` stays an own key, in block, flow and JSON form.
    for (const [hostile, options] of [
      ["__proto__: {admin: true}\nconstructor: x\n", undefined],
      ["{__proto__: {admin: true}, constructor: x}\n", undefined],
      ['{"__proto__": {"admin": true}, "constructor": "x"}', { json: true }],
    ] as const) {
      const value = readValue(hostile, options);
      assert.ok(typeof value === "object" && value !== null);
      assert.equal(Object.getPrototypeOf(value), Object.prototype);
      assert.ok(Object.hasOwn(value, "__proto__"));
      assert.deepEqual(Object.keys(value), ["__proto__", "constructor"]);
      assert.equal(Reflect.get(value, "admin"), undefined);
    }
    // A lone CR ends a line (grammar §7), so columns and line numbers count it.
    assert.deepEqual(readValue("outer:\r inner: 1\rnext: 2"), { outer: { inner: 1 }, next: 2 });
    const crError = readError("a: 1\r\rb: [\r", "schema.body-parse", "[");
    assert.deepEqual([crError.location.startLine, crError.location.startColumn], [3, 4]);
  });

  it("014/S-004 each feature outside the subset gives one syntax.yaml-feature error", () => {
    const cases: [text: string, at: string][] = [
      ["%YAML 1.2\nkey: 1\n", "%YAML"],
      ["---\nkey: 1\n", "---"],
      ["key: 1\n---\nnext: 2\n", "---"],
      ["key: 1\n...\n", "..."],
      ["key: &x 1\n", "&x"],
      ["key: 1\nnext: *x\n", "*x"],
      ["key: !!str 1\n", "!!str"],
      ["key: [1, !tag 2]\n", "!tag"],
      ["? key\n: 1\n", "? key"],
      ["<<: {key: 1}\n", "<<"],
      ["key: 1\nkey: 2\n", "key: 2"],
      ["key: 1\n'key': 2\n", "'key'"],
      ["literal: |\n  x\n---\n", "---"],
      ['key: "x\r---\ry"\n', "---"],
      ["[<<: 1]\n", "<<"],
      ["[?]\n", "?"],
    ];
    for (const [text, at] of cases) readError(text, "syntax.yaml-feature", at);
    const pairPointer = readError("[key: {nested: &x 1}]\n", "syntax.yaml-feature", "&x");
    assert.equal(pairPointer.location.pointer, "/0/key/nested");
    const crMarker = readError('key: "x\r---\ry"\n', "syntax.yaml-feature", "---");
    assert.deepEqual([crMarker.location.startLine, crMarker.location.pointer], [2, ""]);
    const invalid: [text: string, at: string][] = [
      ["key:\n\tother: 1\n", "\t"],
      ["key: a\n\tb\n", "\t"],
      ['key: "a\n\tb"\n', "b"],
      [": value\n", ":"],
      ["[a, b\n", "["],
      ["[a] x\n", "x"],
      ["a: 1\n   b: 2\n", ": 2"],
      ['a: 1\n"b\nc": 2\n', '"b'],
      ['a: 1\n"x":y\n', '"x"'],
      ["key: [a,\nb]\n", "b]"],
      ["key: {x: 1,\ny: 2}\n", "y: 2"],
      ["key: [a, b\nc]\n", "c]"],
      ["{a\n b: 1}\n", "a"],
      ['{"a\n b": 1}\n', '"a'],
      ["[a\n b: 1]\n", "a"],
      ['a: "one\\\ntwo"\n', "two"],
      ['a: 1\n"x\\\ny": 2\n', '"x'],
      ['["a"\n : b]\n', ":"],
      ['a: "x\u0000y"\n', "\u0000"],
      ["a: x\u007Fy\n", "\u007F"],
      ["# bell \u0007\na: 1\n", "\u0007"],
      ["[a\n: 1]\n", ":"],
      ["{: []}\n", ":"],
      ["[: []]\n", ":"],
      ["[-]\n", "-"],
      ["{key: -}\n", "-"],
      ['key: "\\uD800"\n', '"'],
      ["key: \uD800\n", "\uD800"],
      ["text: |++\n  x\n", "++"],
    ];
    for (const [text, at] of invalid) readError(text, "schema.body-parse", at);
    const moved = readError("key: 1\nkey: 2\n", "syntax.yaml-feature", "key: 2", {
      start: { byte: 10, line: 3 },
    });
    assert.deepEqual([moved.location.startLine, moved.location.startColumn], [4, 1]);
  });

  it("014/S-005 the depth and node limits give limit.exceeded one node past the limit", () => {
    readValue(nestBlock(32));
    readValue(nestFlow(32));
    const deepBlock = nestBlock(33);
    readError(deepBlock, "limit.exceeded", deepBlock.lastIndexOf("key: x"));
    readError(nestFlow(33), "limit.exceeded", 32);
    readError("[".repeat(100_000), "limit.exceeded", 32);
    // A root sequence and 9,999 scalars are 10,000 nodes. One more scalar is past the limit.
    readValue(listBlockItems(9999));
    readError(listBlockItems(10_000), "limit.exceeded", 9999 * 4 + 2);
    readValue(listFlowItems(9999));
    readError(listFlowItems(10_000), "limit.exceeded", 1 + 9999 * 3);
    // Keys count: a root mapping and 5,000 entries are 10,001 nodes.
    readValue(listEntries(4999));
    const keyText = listEntries(5000);
    readError(keyText, "limit.exceeded", keyText.indexOf("k4999: v") + 7);
    // Lone CR line ends at the body byte limit of pins §10 parse well inside the 2 s of pins §9.
    const crText = `key: a${"\r b".repeat(Math.floor((512 * 1024 - 6) / 3))}`;
    const began = performance.now();
    readValue(crText);
    assert.ok(performance.now() - began < 2000, "the CR text took 2 s or more");
  });

  it("014/S-006 the JSON option reads one RFC 8259 object under the same limits", () => {
    const json = { json: true };
    assert.deepEqual(
      readValue('  {"list": [1, 2.5, true, null, "x\\n"], "map": {"key": "é"}}', json),
      { list: [1, 2.5, true, null, "x\n"], map: { key: "é" } },
    );
    readError('{"key": 1,}', "schema.body-parse", "}", json);
    readError("{'key': 1}", "schema.body-parse", "'key'", json);
    readError("{key: 1}", "schema.body-parse", "key", json);
    readError('{"key": 1} # comment', "schema.body-parse", "#", json);
    readError('{"key": 1, "key": 2}', "syntax.yaml-feature", '"key": 2', json);
    readError('{"key": "\\uDC00"}', "schema.body-parse", '"\\uDC00"', json);
    assert.deepEqual(readValue('{"key": "\\uD83D\\uDE00"}', json), { key: "😀" });
    readValue(nestJson(32), json);
    readError(nestJson(33), "limit.exceeded", '{"key":'.length * 32, json);
    // A mapping, a key, a sequence and 9,997 numbers are 10,000 nodes.
    const numbers = `{"key": [${Array.from({ length: 9998 }, () => "1").join(",")}]}`;
    readValue(numbers.replace("[1,", "["), json);
    readError(numbers, "limit.exceeded", numbers.lastIndexOf("1"), json);
    assert.deepEqual(readValue("{key: 1}"), { key: 1 });
    assert.deepEqual(readValue("key: 1", json), { key: 1 });
  });
});
