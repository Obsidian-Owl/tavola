import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { transformSync } from "esbuild";
import { expect, test } from "vitest";

const SOURCE = join(import.meta.dirname, "../../src");

/**
 * True when the TypeScript source has an `import()` call. esbuild drops the types and the
 * comments first, so `import/**\/(` cannot hide one. A string that holds `import(` also counts.
 */
function hasDynamicImport(source: string): boolean {
  const { code } = transformSync(source, { loader: "ts", legalComments: "none" });
  return /\bimport\s*\(/.test(code);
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
});
