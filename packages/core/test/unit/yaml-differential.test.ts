import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { parseTavolaYaml } from "../../src/index.ts";
import type { YamlNode } from "../../src/index.ts";

/**
 * The string view of a YAML node: each scalar becomes its string. The failsafe schema of `yaml`
 * gives the same strings, so the comparison checks structure and scalar text, not typing.
 */
function toStringView(node: YamlNode): unknown {
  if (node.kind === "scalar") {
    return typeof node.value === "string" ? node.value : node.source;
  }
  if (node.kind === "sequence") return node.items.map((child) => toStringView(child));
  return Object.fromEntries(
    node.entries.map((entry) => [entry.keyString, toStringView(entry.value)]),
  );
}

/** Hand-made texts inside Tavola YAML. Each one parses with no diagnostic. */
const TEXTS: readonly string[] = [
  "title: Quarterly review\ndate: 2026-12-11\ntavola: 1.10\n",
  "empty:\nnull-word: null\nflag: true\nnumber: -1.5e3\ntilde: ~\nhex: 0x1F\n",
  "url: https://example.com/a?b=c#d\ntime: 12:30\nratio: a:b\nhash: a#b\n",
  "quoted: 'it''s'\ndouble: \"a\\tb \\x41 \\u00e9 \\U0001F600\"\nescaped-break: \"one \\\n  two\"\n",
  "fold: \"one\n  two\n\n  three\"\nsingle: 'a\n  b'\n",
  "plain: first\n  second\n\n  third\nnext: value\n",
  "list:\n- one\n- two\nnext: x\n",
  "list:\n  - - a\n    - b\n  - key: v\n    other: w\n  -\n  - last\n",
  "- one\n- [two, three]\n- {key: v, other: [x, y]}\n",
  "flow: [a, b: c, 'd', \"e\"]\nmap: {b: , c: d}\nnested: {x: [1, {y: 2}]}\n",
  "multi: [\n  one,\n  two  # comment\n]\n",
  "literal: |\n  line one\n    indented\n\n  last\nnext: x\n",
  "folded: >\n  one\n  two\n\n    more\n  three\n",
  "keep: |+\n  kept\n\n\nstrip: |-\n  stripped\n\nclip: |\n  clipped\n",
  "indent: |2\n    two spaces\n",
  "- |\n  in a list\n- >-\n  folded\n  item\n",
  "# comment\nkey: value # trailing\n# last\n",
  "crlf: one\r\nnext:\r\n  - two\r\n",
  "tab-after-indent: first\n \tsecond\n",
  "\"quoted key\": 1\n'single key': 2\n",
  'café: "ü"\nemoji: 😀\n',
  "deep:\n  deeper:\n    deepest: x\n  back: y\n",
  "{json: style, list: [1, 2]}\n",
  "just a scalar\n",
  "",
  "# only a comment\n",
  "flow-lines: [a,\n  b,\n# a comment\n  c\n]\n",
  "flow-close: {key: 1,\n}\n",
  "flow-tab: [a,\n \tb]\n",
  "crlf:\r\n  key: one\r\n  more: |+\r\n    kept\r\n  \r\n",
  "keep-at-end: |+\n  text\n  ",
  'printable: a\u0085b \u00A0c\ntab: "a\tb"\n',
  'flow-colon: {"key"\n  : value}\n',
  "flow-content-colon: [a\n  :x, {v: b\n  :y}]\n",
];

describe("Tavola YAML against yaml 2.9.1", () => {
  test.each(TEXTS.map((text) => [JSON.stringify(text), text]))("%s", (_name, text) => {
    const result = parseTavolaYaml(text);
    expect(result.diagnostics).toEqual([]);
    expect(result.root).toBeDefined();
    if (result.root === undefined) return;
    const expected: unknown = parse(text, { schema: "failsafe" }) ?? "";
    expect(toStringView(result.root)).toEqual(expected);
  });
});

describe("Tavola YAML cases from review round 1", () => {
  test("a CR alone ends a line, as grammar §7 says, although yaml 2.9.1 does not agree", () => {
    const result = parseTavolaYaml("cr: one\rnext: two\r");
    expect(result.diagnostics).toEqual([]);
    expect(result.root === undefined ? undefined : toStringView(result.root)).toEqual({
      cr: "one",
      next: "two",
    });
  });

  test.each([
    ["a tab as the indentation of a continuation line", "key: first\n\tsecond\n"],
    ["two chomping indicators", "key: |++\n  text\n"],
    ["two indentation indicators", "key: |22\n  text\n"],
    ["a flow line not indented past its parent", "key: [a,\nb]\n"],
    ["a quoted key on two lines in a later entry", 'a: 1\n"b\nc": 2\n'],
  ])("%s", (_name, text) => {
    const result = parseTavolaYaml(text);
    expect(result.root).toBeUndefined();
    expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["schema.body-parse"]);
  });
});
