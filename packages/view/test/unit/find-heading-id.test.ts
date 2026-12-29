import type { Heading } from "@tavola/schemas";
import { expect, test } from "vitest";
import { findHeadingId } from "../../src/doc/build-block.ts";

const POSITION = {
  start: { line: 1, column: 1, offset: 0 },
  end: { line: 1, column: 1, offset: 0 },
};

function buildHeading(id: string, idSource: Heading["idSource"]): Heading {
  return { type: "heading", depth: 2, children: [], id, slug: id, idSource, position: POSITION };
}

test("a slug or legacy heading id keeps its form, but never one with a colon", () => {
  expect(findHeadingId(buildHeading("2026-results", "slug"))).toBe("2026-results");
  expect(findHeadingId(buildHeading("foo_bar", "legacy"))).toBe("foo_bar");
  expect(findHeadingId(buildHeading("tav:fn-1", "slug"))).toBeUndefined();
  expect(findHeadingId(buildHeading("tav:fn-1", "legacy"))).toBeUndefined();
  expect(findHeadingId(buildHeading("foo_bar", "explicit"))).toBeUndefined();
  expect(findHeadingId(buildHeading("sales", "explicit"))).toBe("sales");
});
