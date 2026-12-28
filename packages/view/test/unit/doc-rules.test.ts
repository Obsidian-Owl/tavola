import { expect, test } from "vitest";
import { isRasterAsset } from "../../src/doc/build-link.ts";
import { compareCells, readCellNumber } from "../../src/doc/compare-cells.ts";
import { findLinkKind } from "../../src/doc/find-link-kind.ts";

test("findLinkKind gives the kind of each link target of security §3", () => {
  const cases: [string, ReturnType<typeof findLinkKind>][] = [
    ["#revenue", "anchor"],
    ["#", "none"],
    ["other.tavola.md", "library"],
    ["./notes/a.md", "library"],
    ["../up.md", "library"],
    ["/root.md", "library"],
    ["//example.com/a.md", "none"],
    ["plain-name", "none"],
    ["https://example.com/a", "web"],
    ["HTTP://EXAMPLE.COM", "web"],
    ["http://example.com", "web"],
    ["https://user:pass@example.com/", "none"],
    ["https://user@example.com/", "none"],
    ["mailto:team@example.com", "mail"],
    ["javascript:alert(1)", "none"],
    ["JavaScript:alert(1)", "none"],
    ["data:text/html,hi", "none"],
    ["file:///etc/passwd", "none"],
    ["vbscript:x", "none"],
    ["https://", "none"],
    ["https:///path", "none"],
    ["https:\\\\evil.example", "none"],
  ];
  for (const [target, kind] of cases) expect(findLinkKind(target), target).toBe(kind);
});

test("compareCells puts numbers in numeric order before words", () => {
  expect(readCellNumber("1,250")).toBe(1250);
  expect(readCellNumber(" -3.5 ")).toBe(-3.5);
  expect(readCellNumber("12%")).toBe(12);
  expect(readCellNumber("1,2,3")).toBeUndefined();
  expect(readCellNumber("APAC")).toBeUndefined();
  const cells = ["100", "APAC", "9", "1,250", "apac", "25", "Europe"];
  expect(cells.toSorted(compareCells)).toEqual([
    "9",
    "25",
    "100",
    "1,250",
    "APAC",
    "apac",
    "Europe",
  ]);
});

test("isRasterAsset accepts only checked raster media types (security §4)", () => {
  for (const type of ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"]) {
    expect(isRasterAsset(type, "ok"), type).toBe(true);
    expect(isRasterAsset(type, "mismatch"), type).toBe(false);
    expect(isRasterAsset(type, "limit"), type).toBe(false);
  }
  for (const type of ["image/svg+xml", "text/html", "application/xml", "text/csv"]) {
    expect(isRasterAsset(type, "ok"), type).toBe(false);
  }
});
