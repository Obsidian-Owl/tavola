import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";
import { splitRegions } from "../../src/parse/split-regions.ts";

test("the asset section is the last region, out of the body", () => {
  const text =
    "Text.\n\n<!-- tavola-assets\nasset assets/a.txt text/plain 1 sha256:00\nQQ==\n-->\n\n";
  const regions = splitRegions(text);
  expect(text.slice(regions.bodyStart, regions.bodyEnd)).toBe("Text.\n\n");
  expect(text.slice(regions.assets?.start, regions.assets?.end)).toBe(
    "<!-- tavola-assets\nasset assets/a.txt text/plain 1 sha256:00\nQQ==\n-->",
  );
  const { tree } = parse(new TextEncoder().encode(text));
  expect(tree.children.map((child) => child.type)).toEqual(["paragraph", "html"]);
});

test("a file of only an open line has no front matter", () => {
  expect(splitRegions("---").frontMatter).toBeUndefined();
});

test("a file over 32 MiB gives limit.exceeded and no children", () => {
  const { tree, diagnostics } = parse(new Uint8Array(32 * 1024 * 1024 + 1));
  expect(tree.children).toEqual([]);
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
});
