import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { hashSha256 } from "../../src/hash-sha256.ts";

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

/** A deterministic byte pattern of `length` bytes. */
function buildBytes(length: number, seed: number): Uint8Array {
  return Uint8Array.from({ length }, (_byte, index) => (index * 31 + seed * 17) & 255);
}

test("the SHA-256 gives the FIPS 180-4 example digests", () => {
  expect(hashSha256(encode(""))).toBe(
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  );
  expect(hashSha256(encode("abc"))).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  expect(hashSha256(encode("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"))).toBe(
    "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
  );
  expect(hashSha256(encode("a".repeat(1_000_000)))).toBe(
    "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0",
  );
});

test("the SHA-256 matches node:crypto at each length around the block edges", () => {
  for (let length = 0; length <= 200; length += 1) {
    const bytes = buildBytes(length, length);
    expect(hashSha256(bytes), `length ${length}`).toBe(
      createHash("sha256").update(bytes).digest("hex"),
    );
  }
});

test("the SHA-256 reads a view at an offset into a larger buffer", () => {
  const whole = buildBytes(300, 7);
  const part = whole.subarray(13, 213);
  expect(hashSha256(part)).toBe(createHash("sha256").update(part).digest("hex"));
});
