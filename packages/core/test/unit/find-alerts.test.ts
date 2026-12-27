import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";

function rootTypes(text: string): string[] {
  const { tree } = parse(new TextEncoder().encode(text));
  return tree.children.map((child) => child.type);
}

test("a literal marker line makes an alert", () => {
  expect(rootTypes("> [!NOTE]\n> hello\n")).toEqual(["alert"]);
});

test("an escaped or entity-encoded marker stays a block quote", () => {
  expect(rootTypes("> \\[!NOTE]\n> hello\n")).toEqual(["blockquote"]);
  expect(rootTypes("> &#91;!NOTE]\n> hello\n")).toEqual(["blockquote"]);
});

test("a marker after the first line of the quote stays a block quote", () => {
  expect(rootTypes(">\n> [!NOTE]\n> hello\n")).toEqual(["blockquote"]);
});

test("a reference definition that matches the marker does not stop the alert", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> hello\n\n[!NOTE]: /url\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        position: { start: { line: 2, column: 3, offset: 12 } },
        children: [{ type: "text", value: "hello" }],
      },
    ],
  });
});

test("a setext underline after the marker becomes the alert content", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> ---\n> hello\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    kind: "note",
    children: [
      { type: "thematicBreak", position: { start: { offset: 12 }, end: { offset: 15 } } },
      { type: "paragraph", children: [{ type: "text", value: "hello" }] },
    ],
  });
  expect(rootTypes("> [!TIP]\n> ===\n")).toEqual(["alert"]);
  const short = parse(new TextEncoder().encode("> [!NOTE]\n> --\n")).tree.children[0];
  expect(short).toMatchObject({ type: "alert", children: [{ type: "paragraph" }] });
  expect(rootTypes("# [!NOTE]\n")).toEqual(["heading"]);
});

test("a setext title after the marker stays a heading in the alert", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> Title\n> ---\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "heading",
        depth: 2,
        position: { start: { offset: 12 } },
        children: [{ type: "text", value: "Title" }],
      },
    ],
  });
});

test("the content start skips every space after the quote marker", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n>   hello\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [{ type: "paragraph", position: { start: { offset: 14 } } }],
  });
});
