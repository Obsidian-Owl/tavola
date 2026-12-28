import { createHash } from "node:crypto";
import { expect, test, vi } from "vitest";
import { parseAssetSection } from "../../src/parse-asset-section.ts";

/** The base64 texts that the reader decoded, and the byte counts that it hashed. */
const decoded: string[] = [];
const hashed: number[] = [];

vi.mock(import("../../src/from-base64.ts"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    fromBase64: (text) => {
      decoded.push(text);
      return original.fromBase64(text);
    },
  };
});

vi.mock(import("../../src/hash-sha256.ts"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    hashSha256: (bytes) => {
      hashed.push(bytes.length);
      return original.hashSha256(bytes);
    },
  };
});

/** An entry of a text asset whose header line declares `size`. */
function buildEntry(path: string, bytes: Buffer, size = bytes.length): string {
  const hash = createHash("sha256").update(bytes).digest("hex");
  const lines = bytes.toString("base64").match(/.{1,64}/g) ?? [];
  return [`asset ${path} text/plain ${size} sha256:${hash}`, ...lines].join("\n");
}

test("the reader decodes and hashes no asset past a limit (FR-011)", () => {
  const first = Buffer.from("first");
  const over = Buffer.from("over the size limit by its declared size");
  const later = Buffer.from("later");
  const text = [
    "<!-- tavola-assets",
    buildEntry("assets/a.txt", first),
    "",
    buildEntry("assets/b.txt", over, 9 * 1024 * 1024),
    "",
    buildEntry("assets/c.txt", later),
    "-->",
  ].join("\n");
  const section = parseAssetSection(text);
  expect(section.entries.map((entry) => entry.status)).toEqual(["ok", "limit", "limit"]);
  expect(decoded).toEqual([first.toString("base64")]);
  expect(hashed).toEqual([first.length]);
});
