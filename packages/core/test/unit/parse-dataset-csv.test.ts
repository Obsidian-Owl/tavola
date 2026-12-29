import { expect, test } from "vitest";
import { parseDatasetCsv } from "../../src/index.ts";

test("CRLF line breaks, a quoted empty field and a final comma read as records", () => {
  const result = parseDatasetCsv('col,two\r\n"",x\r\ny,', { col: "string", two: "string" });
  expect(result.diagnostics).toEqual([]);
  expect(result.table?.rows).toEqual([
    [null, "x"],
    ["y", null],
  ]);
});

test("a quote that is not closed, or text after a closing quote, gives a problem", () => {
  expect(parseDatasetCsv('col\n"open\n', { col: "string" }).table).toBeUndefined();
  expect(parseDatasetCsv('col\n"x"y\n', { col: "string" }).diagnostics[0]).toMatchObject({
    row: 1,
  });
  expect(parseDatasetCsv('col\na"b\n', { col: "string" }).diagnostics[0]).toMatchObject({
    row: 1,
  });
  expect(parseDatasetCsv('col\n"a""b"\n', { col: "string" }).table?.rows).toEqual([['a"b']]);
});

test("a repeated header, an empty header and a field with no header each give a problem", () => {
  const repeated = parseDatasetCsv("col,col\n1,2\n", { col: "integer" });
  expect(repeated.diagnostics).toMatchObject([{ row: 0, column: "col" }]);
  const empty = parseDatasetCsv(",col\n1,2\n", { col: "integer" });
  expect(empty.diagnostics).toMatchObject([{ row: 0, column: "" }]);
  const missing = parseDatasetCsv("col\n1\n", { col: "integer", two: "integer" });
  expect(missing.diagnostics).toMatchObject([{ row: 0, column: "two" }]);
});

test("a field entry with an unknown type gives a header problem", () => {
  expect(parseDatasetCsv("col\n1\n", { col: "decimal" }).table).toBeUndefined();
  expect(parseDatasetCsv("col\n1\n", { col: { title: "A" } }).table).toBeUndefined();
  expect(parseDatasetCsv("col\n1\n", { col: null }).table).toBeUndefined();
});

test("each lexical form keeps its edge values", () => {
  const fields = { day: "date", stamp: "datetime", flag: "boolean", count: "integer" };
  const good = parseDatasetCsv(
    "day,stamp,flag,count\n2024-02-29,0001-01-01T00:00:00-23:59,false,-9007199254740991\n",
    fields,
  );
  expect(good.table?.rows).toEqual([
    ["2024-02-29", "0001-01-01T00:00:00-23:59", false, -9_007_199_254_740_991],
  ]);
  for (const row of ["2025-02-29,", ",2026-13-01T00:00:00Z", ",2026-01-01T24:00:00Z"]) {
    expect(
      parseDatasetCsv(`day,stamp\n${row}\n`, { day: "date", stamp: "datetime" }).table,
    ).toBeUndefined();
  }
  expect(parseDatasetCsv("num\n1e999\n", { num: "number" }).table).toBeUndefined();
});

test("a file with many bad values reports at most 100 problems", () => {
  const csv = `num\n${"x\n".repeat(500)}`;
  expect(parseDatasetCsv(csv, { num: "integer" }).diagnostics).toHaveLength(100);
});

test("a field keeps its title, description, number format and categories, and a value outside the categories gives a problem", () => {
  const fields = {
    size: { type: "string", description: "Size band", categories: ["small", "large"] },
    share: { type: "number", "number-format": { style: "percent", decimals: 0 } },
  };
  const good = parseDatasetCsv("size,share\nsmall,0.5\n", fields);
  expect(good.table?.columns).toEqual([
    {
      name: "size",
      type: "string",
      title: "size",
      description: "Size band",
      categories: ["small", "large"],
    },
    {
      name: "share",
      type: "number",
      title: "share",
      numberFormat: { style: "percent", decimals: 0 },
    },
  ]);
  expect(parseDatasetCsv("size,share\nmedium,0.5\n", fields).diagnostics).toMatchObject([
    { row: 1, column: "size" },
  ]);
});

function buildRecords(count: number): string {
  return `col\n${"1\n".repeat(count)}`;
}

function buildNames(count: number): string[] {
  return Array.from({ length: count }, (_value, position) => `c${String(position)}`);
}

function buildWideCsv(count: number): string {
  return `${buildNames(count).join(",")}\n${"1,".repeat(count - 1)}1\n`;
}

function buildFields(count: number): Record<string, string> {
  return Object.fromEntries(buildNames(count).map((name) => [name, "integer"]));
}

function buildLongCsv(length: number): string {
  return `col\n"${"a".repeat(length)}"\n`;
}

function buildEmojiCsv(count: number): string {
  return `col\n"${"😀".repeat(count)}"\n`;
}

function findMessage(csv: string, fields: Record<string, string>): string | undefined {
  return parseDatasetCsv(csv, fields).diagnostics[0]?.message;
}

test("each dataset limit of pins §10 holds at its edge and gives a problem past it", () => {
  expect(parseDatasetCsv(buildRecords(10_000), { col: "integer" }).table?.rows).toHaveLength(
    10_000,
  );
  expect(findMessage(buildRecords(10_001), { col: "integer" })).toContain("10,000 records");
  expect(parseDatasetCsv(buildWideCsv(64), buildFields(64)).diagnostics).toEqual([]);
  expect(findMessage(buildWideCsv(65), buildFields(65))).toContain("64 columns");
  expect(parseDatasetCsv(buildLongCsv(2_000), { col: "string" }).diagnostics).toEqual([]);
  expect(findMessage(buildLongCsv(2_001), { col: "string" })).toContain("2,000 characters");
  expect(findMessage(buildRecords(270_000), { col: "integer" })).toContain("512 KiB");
});

test("the field limit counts code points, so 2,000 emoji fit and 2,001 do not", () => {
  expect(parseDatasetCsv(buildEmojiCsv(2_000), { col: "string" }).diagnostics).toEqual([]);
  expect(findMessage(buildEmojiCsv(2_001), { col: "string" })).toContain("2,000 characters");
});

test("one quoted field at the 512 KiB text limit gives a problem and does not throw", () => {
  const csv = `col\n"${'a""'.repeat(174_000)}"\n`;
  expect(() => parseDatasetCsv(csv, { col: "string" })).not.toThrow();
  expect(parseDatasetCsv(csv, { col: "string" }).diagnostics).toHaveLength(1);
});

test("a leap day in a year before 0100 is a calendar date", () => {
  expect(parseDatasetCsv("day\n0000-02-29\n", { day: "date" }).diagnostics).toEqual([]);
  expect(parseDatasetCsv("at\n0004-02-29T00:00:00Z\n", { at: "datetime" }).diagnostics).toEqual([]);
  expect(parseDatasetCsv("day\n0001-02-29\n", { day: "date" }).diagnostics).toHaveLength(1);
});

test("the 512 KiB limit counts UTF-8 bytes and holds at its edge", () => {
  // 4 + 8,886 × 59 + 10 bytes is exactly 524,288, in 8,887 records of two-byte letters.
  const edge = `col\n${`${"é".repeat(29)}\n`.repeat(8_886)}aaaaaaaaa\n`;
  expect(parseDatasetCsv(edge, { col: "string" }).diagnostics).toEqual([]);
  const over = `${edge}a`;
  expect(findMessage(over, { col: "string" })).toContain("512 KiB");
});

test("a header name over 64 characters or with a control character gives a header problem", () => {
  const edge = "é".repeat(64);
  expect(parseDatasetCsv(`${edge}\n1\n`, { [edge]: "integer" }).diagnostics).toEqual([]);
  const long = "é".repeat(65);
  expect(parseDatasetCsv(`${long}\n1\n`, { [long]: "integer" }).diagnostics).toMatchObject([
    { row: 0, column: long },
  ]);
  for (const name of ["a\nb", "a\tb", "a\u007Fb"]) {
    const result = parseDatasetCsv(`"${name}"\n1\n`, { [name]: "integer" });
    expect(result.table).toBeUndefined();
    expect(result.diagnostics).toMatchObject([{ row: 0, column: name }]);
  }
});

test("a number keeps its written text where it differs from its shortest form", () => {
  const result = parseDatasetCsv("aa,bb\n418.0,7\n1e3,2.5\n", { aa: "number", bb: "number" });
  expect(result.table?.rows).toEqual([
    [418, 7],
    [1000, 2.5],
  ]);
  expect(result.table?.numberTexts).toEqual(
    new Map([
      [0, "418.0"],
      [2, "1e3"],
    ]),
  );
});
