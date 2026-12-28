import { expect, test } from "vitest";
import { fromBase64, getBase64Length } from "../../src/from-base64.ts";

function buildBytes(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_byte, index) => (index * 89 + 5) & 255);
}

test("the decoder matches Buffer on canonical base64 of each length to 200 bytes", () => {
  for (let length = 0; length <= 200; length += 1) {
    const bytes = buildBytes(length);
    const text = Buffer.from(bytes).toString("base64");
    expect(getBase64Length(text), `length ${length}`).toBe(length);
    expect(fromBase64(text), `length ${length}`).toEqual(bytes);
  }
});

test("each character of the alphabet decodes to its value", () => {
  const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  expect(fromBase64(text)).toEqual(new Uint8Array(Buffer.from(text, "base64")));
});

test.each([
  ["a length that is not a multiple of 4", "QQ"],
  ["non-zero padding bits before ==", "QR=="],
  ["non-zero padding bits before =", "QUJ="],
  ["= inside the text", "QQ==QQ=="],
  ["= in the third place alone", "QQ=A"],
  ["three = signs", "Q==="],
  ["a character outside the alphabet", "QQ-_"],
  ["a space", "QQ =="],
  ["a character past ASCII", "QQé="],
])("non-canonical base64 gives undefined: %s", (_label, text) => {
  expect(getBase64Length(text)).toBeUndefined();
  expect(fromBase64(text)).toBeUndefined();
});
