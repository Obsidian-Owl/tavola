import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";

function parseTavola(text: string) {
  return parse(new TextEncoder().encode(text), { fileName: "case.tavola.md" }).tree;
}

test("the text after a title line starts at the next line's content, past the quote prefix", () => {
  const tree = parseTavola("> [!NOTE]\n> **Scope**\n>   Two teams.\n");
  expect(tree.children[0]).toMatchObject({
    type: "alert",
    title: [{ type: "text", value: "Scope", position: { start: { line: 2, column: 5 } } }],
    children: [
      {
        type: "paragraph",
        position: { start: { line: 3, column: 5, offset: 26 } },
        children: [{ type: "text", value: "Two teams.", position: { start: { offset: 26 } } }],
      },
    ],
  });
});

test("a title line followed by another inline node on the next line drops the line end", () => {
  const tree = parseTavola("> [!NOTE]\n> **Scope**\n> `code` here\n");
  expect(tree.children[0]).toMatchObject({
    title: [{ type: "text", value: "Scope" }],
    children: [{ type: "paragraph", children: [{ type: "inlineCode" }, { type: "text" }] }],
  });
});

test("a block quote that is not an alert keeps its bold first line", () => {
  const tree = parseTavola("> **Scope**\n> Two teams.\n");
  expect(tree.children[0]).not.toHaveProperty("title");
});

test("cards count at the shallowest heading level, and cells count with no heading", () => {
  const cards = "### c\n\n#### deeper\n\n".repeat(24);
  const cells = "Cell.\n\n".repeat(25);
  const tree = parseTavola(`:::grid\n\n${cards}:::\n\n:::grid\n\n${cells}:::\n`);
  expect(tree.children).toMatchObject([{ status: "ok" }, { status: "invalid" }]);
});

test("a grid anywhere inside another grid is invalid, but a grid after it is not", () => {
  const text =
    ":::::grid\n\n::::details[d]\n\n:::grid\n\nA.\n\n:::\n\n::::\n\n:::::\n\n:::grid\n\nB.\n\n:::\n";
  const tree = parseTavola(text);
  expect(tree.children).toMatchObject([
    {
      name: "grid",
      status: "ok",
      children: [
        { name: "details", status: "ok", children: [{ name: "grid", status: "invalid" }] },
      ],
    },
    { name: "grid", status: "ok" },
  ]);
});

test("an inherited attribute name is not an attribute", () => {
  const tree = parseTavola(":::toc{constructor=x}\n:::\n");
  expect(tree.children[0]).toMatchObject({ status: "ok" });
});

test("bold text split by a hard break is not a title, so it stays in the body", () => {
  const tree = parseTavola("> [!NOTE]\n> **First\\\n> Second**\n> Body.\n");
  const alert = tree.children[0];
  expect(alert).not.toHaveProperty("title");
  expect(alert).toMatchObject({
    children: [
      {
        type: "paragraph",
        children: expect.arrayContaining([expect.objectContaining({ type: "strong" })]),
      },
    ],
  });
});

test("a footnote first cited in an alert title keeps its GitHub number in later heading ids", () => {
  const tree = parseTavola("> [!NOTE]\n> **Title [^a]**\n\n## Heading [^b]\n\n[^a]: x\n[^b]: y\n");
  expect(tree.children[1]).toMatchObject({ type: "heading", id: "heading-2" });
});

test("a character reference that decodes to a line end after the bold text gives no title", () => {
  const tree = parseTavola("> [!NOTE]\n> **Title**&#10;Body\n");
  expect(tree.children[0]).not.toHaveProperty("title");
});

test("a bold span followed by a <br> tag on the same line gives no title", () => {
  const tree = parseTavola("> [!NOTE]\n> **Title**<br>Body\n");
  expect(tree.children[0]).not.toHaveProperty("title");
});
