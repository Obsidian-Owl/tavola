import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { transformSync } from "esbuild";
import { expect, test } from "vitest";

const SOURCE = join(import.meta.dirname, "../../src");
/** `import(`, `import.defer(` and `import.source(`, with any white space between the parts. */
const DYNAMIC_IMPORT = /\bimport\s*(?:\.\s*(?:defer|source)\s*)?\(/;

/**
 * True when the TypeScript source has an `import()` call. esbuild drops the types and the
 * comments first, so `import/**\/(` cannot hide one. A string that holds `import(` also counts.
 */
function hasDynamicImport(source: string): boolean {
  const { code } = transformSync(source, { loader: "ts", legalComments: "none" });
  return DYNAMIC_IMPORT.test(code);
}

// oxlint has no rule for `import()`, so this test bans it in the core source (engineering §3).
test("the core source has no dynamic import", () => {
  const files = readdirSync(SOURCE, { recursive: true, encoding: "utf8" }).filter((name) =>
    name.endsWith(".ts"),
  );
  expect(files.length).toBeGreaterThan(0);
  const found = files.filter((name) => hasDynamicImport(readFileSync(join(SOURCE, name), "utf8")));
  expect(found).toEqual([]);
});

test("the check finds import() with a comment before the parenthesis", () => {
  expect(hasDynamicImport('export const m = import/**/("x.js");')).toBe(true);
  expect(hasDynamicImport('export const m = import /* a */ (\n"x.js");')).toBe(true);
  // esbuild cannot parse import.defer yet, so the pattern meets it as raw text.
  expect(DYNAMIC_IMPORT.test('import.defer("x.js"); import . source ("y.js");')).toBe(true);
});
