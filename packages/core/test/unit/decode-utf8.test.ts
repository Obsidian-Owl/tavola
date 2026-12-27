import { expect, test } from "vitest";
import { decodeUtf8 } from "../../src/parse/decode-utf8.ts";

test("each bad sequence becomes one U+FFFD, as in the WHATWG decoder", () => {
  const bytes = new Uint8Array([0x61, 0xe2, 0x82, 0x62, 0xf0, 0x9f, 0x98, 0x80, 0xff]);
  const decoded = decodeUtf8(bytes);
  expect(decoded.text).toBe(new TextDecoder().decode(bytes));
  expect(decoded.firstBadByte).toBe(1);
  expect([...decoded.unitBytes]).toEqual([0, 1, 3, 4, 4, 8, 9]);
});

test("valid UTF-8 has no bad byte", () => {
  expect(decodeUtf8(new TextEncoder().encode("é")).firstBadByte).toBeUndefined();
});
