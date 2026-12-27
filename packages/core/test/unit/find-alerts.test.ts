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

test("a paragraph underline after the marker joins the next line", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> ===\n> hello *x*\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        position: { start: { offset: 12 }, end: { offset: 27 } },
        children: [
          { type: "text", value: "===\nhello ", position: { start: { offset: 12 } } },
          { type: "emphasis" },
        ],
      },
    ],
  });
  const crlf = parse(new TextEncoder().encode("> [!NOTE]\r\n> --\r\n> hello\r\n")).tree;
  expect(crlf.children[0]).toMatchObject({
    type: "alert",
    children: [{ type: "paragraph", children: [{ type: "text", value: "--\r\nhello" }] }],
  });
  const apart = parse(new TextEncoder().encode("> [!NOTE]\n> ===\n>\n> hello\n")).tree;
  expect(apart.children[0]).toMatchObject({
    children: [{ type: "paragraph" }, { type: "paragraph" }],
  });
});

test("the content start skips a long indent on a lazy line", () => {
  const { tree } = parse(new TextEncoder().encode(`> [!NOTE]\n${" ".repeat(20)}hello\n`));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        position: { start: { offset: 30 } },
        children: [{ type: "text", value: "hello", position: { start: { offset: 30 } } }],
      },
    ],
  });
});

test("content after the marker line parses as though the marker line were absent", () => {
  const { tree } = parse(new TextEncoder().encode(`> [!NOTE]\n>${" ".repeat(20)}hello\n`));
  expect(tree.children[0]).toMatchObject({ type: "alert", children: [{ type: "code" }] });
});

test("the content start skips the indent of a lazy continuation line", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n  hello\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        position: { start: { offset: 12 } },
        children: [{ type: "text", value: "hello", position: { start: { offset: 12 } } }],
      },
    ],
  });
});

test("a hyphen line after a paragraph underline makes the two one heading", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> ===\n> ---\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "heading",
        depth: 2,
        position: { start: { offset: 12 } },
        children: [{ type: "text", value: "===" }],
      },
    ],
  });
});

test("a quote read again keeps the link and footnote labels of the whole body", () => {
  const source = "> [!NOTE]\n> ===\n> [foo] [^n]\n\n[foo]: /url\n\n[^n]: note\n";
  const { tree } = parse(new TextEncoder().encode(source));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        children: [
          { type: "text", value: "===\n" },
          { type: "linkReference", identifier: "foo" },
          { type: "text", value: " " },
          { type: "footnoteReference", identifier: "n" },
        ],
      },
    ],
  });
});

test("a reference that spans the marker line is read again as the alert content", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> [foo]\n\n[foo]: /url\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "paragraph",
        position: { start: { offset: 12 } },
        children: [{ type: "linkReference", identifier: "foo" }],
      },
    ],
  });
});

test("a definition after the marker line is a definition in the alert", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\n> [foo]: /url\n> hello [foo]\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      { type: "definition", identifier: "foo", url: "/url" },
      {
        type: "paragraph",
        children: [
          { type: "text", value: "hello " },
          { type: "linkReference", identifier: "foo" },
        ],
      },
    ],
  });
});

test("a lazy line after the marker keeps a setext heading in the alert", () => {
  const { tree } = parse(new TextEncoder().encode("> [!NOTE]\nhello\n> ---\n"));
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    children: [
      {
        type: "heading",
        depth: 2,
        position: { start: { offset: 10 } },
        children: [{ type: "text", value: "hello" }],
      },
    ],
  });
});
