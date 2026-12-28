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
  const [mapped] = buildMappedHtml([
    paragraph(html("<sub>", 0), text("x", 5), html("</sub>", 6)),
  ]).children;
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
  expect(buildMappedHtml([paragraph(...children)]).children.map(shape)).toEqual([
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
  expect(buildMappedHtml([paragraph(...children)]).children.map(shape)).toEqual([
    { paragraph: [{ keyboard: ["<sub>", "<sup>", "</sub>"] }] },
  ]);
});

test("an HTML block maps only a whole comment", () => {
  const blocks = [html("<br>", 0), html("<!-- a -->", 5), html("<!-- a --> b", 16)];
  expect(buildMappedHtml(blocks).children.map((node) => [node.type, node.value])).toEqual([
    ["html", "<br>"],
    ["comment", " a "],
    ["html", "<!-- a --> b"],
  ]);
});

test("the shortest comments have empty text", () => {
  const mapped = buildMappedHtml([html("<!-->", 0), html("<!--->", 6)]).children;
  expect(mapped.map((node) => node.value)).toEqual(["", ""]);
});

test("many closing tags with no open tag of their name take linear time", () => {
  const children: BuildNode[] = [];
  for (let index = 0; index < 50_000; index += 1) children.push(html("<sub>", index));
  for (let index = 0; index < 50_000; index += 1) children.push(html("</sup>", index));
  const started = performance.now();
  const [mapped] = buildMappedHtml([paragraph(...children)]).children;
  expect(mapped?.children).toHaveLength(100_000);
  expect(performance.now() - started).toBeLessThan(2_000);
});

function deepest(node: BuildNode): number {
  const below = (node.children ?? []).map(deepest);
  return (node.type === "subscript" ? 1 : 0) + Math.max(0, ...below);
}

function leaves(node: BuildNode, type: string): unknown[] {
  const own = node.type === type ? [node.value] : [];
  return [...own, ...(node.children ?? []).flatMap((child) => leaves(child, type))];
}

test("pairs past the inline nesting limit stay as their tags", () => {
  const count = 10_000;
  const opens = Array.from({ length: count }, (_unused, index) => html("<sub>", index * 5));
  const closes = Array.from({ length: count }, (_unused, index) =>
    html("</sub>", count * 5 + 1 + index * 6),
  );
  const built = buildMappedHtml([paragraph(...opens, text("x", count * 5), ...closes)]);
  const [mapped] = built.children;
  expect(built.hit).toBeDefined();
  expect(mapped === undefined ? 0 : deepest(mapped)).toBe(32);
  expect(mapped === undefined ? [] : leaves(mapped, "html")).toHaveLength(2 * (count - 32));
  expect(mapped === undefined ? [] : leaves(mapped, "text")).toEqual(["x"]);
});

test("pairs inside the inline nesting limit give no hit", () => {
  expect(
    buildMappedHtml([paragraph(html("<sub>", 0), text("x", 5), html("</sub>", 6))]).hit,
  ).toBeUndefined();
});

/** A run of `count` nested `<sub>` pairs around `x`, from code unit `at`. */
function nestedPairs(count: number, at: number): BuildNode[] {
  const opens = Array.from({ length: count }, (_unused, index) => html("<sub>", at + index * 5));
  const middle = at + count * 5;
  const closes = Array.from({ length: count }, (_unused, index) =>
    html("</sub>", middle + 1 + index * 6),
  );
  return [...opens, text("x", middle), ...closes];
}

test("the hit is the first pair in the text that meets the limit, not the first one mapped", () => {
  const outer = nestedPairs(40, 0);
  const emphasis: BuildNode = {
    type: "emphasis",
    startUnit: 1_000,
    endUnit: 2_000,
    children: nestedPairs(40, 1_000),
  };
  const built = buildMappedHtml([paragraph(...outer, emphasis)]);
  // The 33rd closing tag of the outer run is the first that the limit keeps.
  expect(built.hit).toBe(outer[40 + 1 + 32]?.startUnit);
});

test("a comment with a long blank run inside maps in linear time", () => {
  const value = `<!--${" ".repeat(400_000)}x -->`;
  const started = performance.now();
  const [mapped] = buildMappedHtml([html(value, 0)]).children;
  expect(performance.now() - started).toBeLessThan(500);
  expect(mapped).toMatchObject({ type: "comment", value: `${" ".repeat(400_000)}x ` });
});
