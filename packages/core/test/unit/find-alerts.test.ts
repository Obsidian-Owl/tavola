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
