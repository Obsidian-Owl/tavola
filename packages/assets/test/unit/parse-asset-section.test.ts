import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { parseAssetSection } from "../../src/parse-asset-section.ts";
import { parseHeaderLine } from "../../src/parse-header-line.ts";

const HASH_A = createHash("sha256").update("A").digest("hex");
const HEADER_A = `asset assets/a.txt text/plain 1 sha256:${HASH_A}`;

test("a header line gives its fields", () => {
  expect(parseHeaderLine(HEADER_A)).toEqual({
    path: "assets/a.txt",
    mediaType: "text/plain",
    size: 1,
    sha256: HASH_A,
  });
});

test.each([
  "assets/./a.txt",
  "assets/../a.txt",
  "assets/.git/a.txt",
  "assets/a.",
  "assets/a--b.txt",
  "assets/con",
  "assets/nul.txt",
  "assets/com1.a.txt",
  "assets/lpt9.txt",
  "assets/A.txt",
  "assets//a.txt",
  "assets/a.txt/",
  "assets",
  `assets/${"a".repeat(249)}`,
])("the path %s breaks the grammar or R-PKG-004", (path) => {
  expect(parseHeaderLine(`asset ${path} text/plain 1 sha256:${HASH_A}`)).toBeUndefined();
});

test.each([
  "assets/console.txt",
  "assets/com0.txt",
  "assets/a-b_c.d/e.txt",
  `assets/${"a".repeat(248)}`,
])("the path %s keeps R-PKG-004", (path) => {
  expect(parseHeaderLine(`asset ${path} text/plain 1 sha256:${HASH_A}`)?.path).toBe(path);
});

test.each([
  `asset assets/a.txt text/plain 01 sha256:${HASH_A}`,
  `asset assets/a.txt text/plain -1 sha256:${HASH_A}`,
  `asset assets/a.txt text/plain 1 sha256:${HASH_A.slice(1)}`,
  `asset assets/a.txt text/plain 1 SHA256:${HASH_A}`,
  `asset  assets/a.txt text/plain 1 sha256:${HASH_A}`,
  `asset assets/a.txt image/svg+xml 1 sha256:${HASH_A}`,
  `Asset assets/a.txt text/plain 1 sha256:${HASH_A}`,
])("the header line %s breaks the grammar", (line) => {
  expect(parseHeaderLine(line)).toBeUndefined();
});

test("a size of 309 digits stays a finite number in the entry", () => {
  const header = parseHeaderLine(HEADER_A.replace(" 1 ", ` ${"9".repeat(309)} `));
  expect(header?.size).toBe(Number.MAX_SAFE_INTEGER);
});

test("a size of 20 digits reads as a number over every limit", () => {
  const section = parseAssetSection(
    `<!-- tavola-assets\nasset assets/a.txt text/plain 99999999999999999999 sha256:${HASH_A}\nQQ==\n-->`,
  );
  expect(section.isValid).toBe(true);
  expect(section.entries.map((entry) => entry.status)).toEqual(["limit"]);
  expect(section.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
});

test("offsets count code units of the section text, across each line end", () => {
  const text = `<!-- tavola-assets\r\n${HEADER_A}\rQQ==\n\n${HEADER_A.replace("a.txt", "b.txt")}\r\nQQ==\r\n-->`;
  const section = parseAssetSection(text);
  expect(section.isValid).toBe(true);
  const [first, second] = section.entries;
  expect(text.slice(first?.start, first?.end)).toBe(`${HEADER_A}\rQQ==`);
  expect(text.slice(second?.start, second?.end)).toBe(
    `${HEADER_A.replace("a.txt", "b.txt")}\r\nQQ==`,
  );
  expect(first?.bytes).toEqual(new TextEncoder().encode("A"));
});

test("a section that does not open with the start line is invalid", () => {
  const section = parseAssetSection("text");
  expect(section.isValid).toBe(false);
  expect(section.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["asset.invalid"]);
});

test("a bad entry before a stray line reports the entry first", () => {
  const text = `<!-- tavola-assets\n${HEADER_A}\nQR==\nstray\n-->`;
  const [diagnostic] = parseAssetSection(text).diagnostics;
  expect(text.slice(diagnostic?.start, diagnostic?.end)).toBe(HEADER_A);
});

test("a short line closes an entry, so a base64 line after it is a stray line", () => {
  const text = `<!-- tavola-assets\n${HEADER_A}\nQQ==\nQQ==\n-->`;
  const [diagnostic] = parseAssetSection(text).diagnostics;
  expect(text.slice(diagnostic?.start, diagnostic?.end)).toBe("QQ==");
  expect(diagnostic?.start).toBe(text.lastIndexOf("QQ=="));
});

test("an entry right after a short line needs no empty line", () => {
  const second = HEADER_A.replace("a.txt", "b.txt");
  const section = parseAssetSection(`<!-- tavola-assets\n${HEADER_A}\nQQ==\n${second}\nQQ==\n-->`);
  expect(section.entries.map((entry) => entry.status)).toEqual(["ok", "ok"]);
});

test("a size and a hash mismatch in one section give one asset.mismatch each", () => {
  const bad = HEADER_A.replace(" 1 ", " 2 ");
  const wrongHash = HEADER_A.replace("a.txt", "b.txt").replace(HASH_A, "0".repeat(64));
  const section = parseAssetSection(`<!-- tavola-assets\n${bad}\nQQ==\n\n${wrongHash}\nQQ==\n-->`);
  expect(section.isValid).toBe(false);
  expect(section.entries).toEqual([]);
  expect(section.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual([
    "asset.mismatch",
    "asset.mismatch",
  ]);
});

test.each(["--!>", "--!> ", "-- >", "--->", "-->x", " -->", "abc", "-->\u00a0", "-->\f"])(
  "the end line is exactly -->, so %s is a stray line and the section shows as text",
  (end) => {
    const section = parseAssetSection(`<!-- tavola-assets\n${HEADER_A}\nQQ==\n${end}`);
    expect(section.isValid).toBe(false);
    expect(section.diagnostics.map((diagnostic) => diagnostic.message)).toEqual([
      "A stray line breaks the grammar of the asset section.",
    ]);
  },
);

test("an end line may end in spaces and tabs", () => {
  const section = parseAssetSection(`<!-- tavola-assets\n${HEADER_A}\nQQ==\n--> \t `);
  expect(section.isValid).toBe(true);
  expect(section.diagnostics).toEqual([]);
});

test("a start line and 32 MiB of line ends stop at the first empty line", () => {
  const text = `<!-- tavola-assets\n${"\n".repeat(32 * 1024 * 1024)}x`;
  const begin = performance.now();
  const section = parseAssetSection(text);
  // Reading lines lazily takes about 15 ms. Splitting all 32 MiB first takes seconds.
  expect(performance.now() - begin).toBeLessThan(1000);
  expect(section.isValid).toBe(false);
  expect(section.diagnostics).toEqual([
    {
      rule: "asset.invalid",
      message: "A stray line breaks the grammar of the asset section.",
      start: 19,
      end: 19,
    },
  ]);
});

test("a header path of 15 million segments gives no header and does not throw", () => {
  const path = `assets${"/a".repeat(15_000_000)}`;
  expect(parseHeaderLine(`asset ${path} text/plain 1 sha256:${HASH_A}`)).toBeUndefined();
});
