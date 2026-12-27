import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const SOURCE = join(import.meta.dirname, "../../src");

// oxlint has no rule for `import()`, so this test bans it in the core source (engineering §3).
test("the core source has no dynamic import", () => {
  const files = readdirSync(SOURCE, { recursive: true, encoding: "utf8" }).filter((name) =>
    name.endsWith(".ts"),
  );
  expect(files.length).toBeGreaterThan(0);
  const found = files.filter((name) =>
    /\bimport\s*\(/.test(readFileSync(join(SOURCE, name), "utf8")),
  );
  expect(found).toEqual([]);
});
