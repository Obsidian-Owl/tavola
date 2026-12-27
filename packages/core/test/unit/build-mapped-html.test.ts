import { expect, test } from "vitest";
import { buildMappedHtml } from "../../src/parse/build-mapped-html.ts";
import type { BuildNode } from "../../src/parse/tree-node.ts";

function html(value: string, at: number): BuildNode {
  return { type: "html", value, startUnit: at, endUnit: at + value.length };
}

function text(value: string, at: number): BuildNode {
  return { type: "text", value, startUnit: at, endUnit: at + value.length };
}

function paragraph(...children: BuildNode[]): BuildNode {
  return { type: "paragraph", startUnit: 0, endUnit: 0, children };
}

function shape(node: BuildNode): unknown {
  return node.children === undefined
    ? (node.value ?? node.type)
    : { [node.type]: node.children.map(shape) };
}

test("a pair takes the positions of its two tags", () => {
  const [mapped] = buildMappedHtml([paragraph(html("<sub>", 0), text("x", 5), html("</sub>", 6))]);
  expect(mapped?.children?.[0]).toMatchObject({ type: "subscript", startUnit: 0, endUnit: 12 });
});

test("a closing tag pairs with the innermost open tag of its name", () => {
  const children = [
    html("<sub>", 0),
    html("<sub>", 5),
    text("x", 10),
    html("</sub>", 11),
    html("</sub>", 17),
  ];
  expect(buildMappedHtml([paragraph(...children)]).map(shape)).toEqual([
    { paragraph: [{ subscript: [{ subscript: ["x"] }] }] },
  ]);
});

test("an overlap leaves each tag from the innermost open one of its name unpaired", () => {
  const children = [
    html("<kbd>", 0),
    html("<sub>", 5),
    html("<sup>", 10),
    html("</sub>", 15),
    html("</kbd>", 21),
  ];
  // The </sub> overlaps the open <sup>: <sub>, <sup> and </sub> stay html. <kbd> still pairs.
  expect(buildMappedHtml([paragraph(...children)]).map(shape)).toEqual([
    { paragraph: [{ keyboard: ["<sub>", "<sup>", "</sub>"] }] },
  ]);
});

test("an HTML block maps only a whole comment", () => {
  const blocks = [html("<br>", 0), html("<!-- a -->", 5), html("<!-- a --> b", 16)];
  expect(buildMappedHtml(blocks).map((node) => [node.type, node.value])).toEqual([
    ["html", "<br>"],
    ["comment", " a "],
    ["html", "<!-- a --> b"],
  ]);
});

test("the shortest comments have empty text", () => {
  const mapped = buildMappedHtml([html("<!-->", 0), html("<!--->", 6)]);
  expect(mapped.map((node) => node.value)).toEqual(["", ""]);
});

test("many closing tags with no open tag of their name take linear time", () => {
  const children: BuildNode[] = [];
  for (let index = 0; index < 50_000; index += 1) children.push(html("<sub>", index));
  for (let index = 0; index < 50_000; index += 1) children.push(html("</sup>", index));
  const started = performance.now();
  const [mapped] = buildMappedHtml([paragraph(...children)]);
  expect(mapped?.children).toHaveLength(100_000);
  expect(performance.now() - started).toBeLessThan(2_000);
});
