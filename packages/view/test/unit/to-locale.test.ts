import { expect, test } from "vitest";
import { toLocale } from "../../src/doc/render-document.ts";

test("a language tag that Intl rejects falls back to the default locale", () => {
  expect(toLocale("en-a")).toBe("");
  expect(toLocale("EN-au")).toBe("en-AU");
  expect(toLocale(undefined)).toBe("");
  expect(() => new Intl.Collator(toLocale("en-a") || undefined)).not.toThrow();
});
