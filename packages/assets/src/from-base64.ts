/** Canonical base64 of RFC 4648 §4, with `=` padding (R-PKG-003). */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The 6-bit value of each character code, or -1 for a character outside the alphabet. */
const VALUES: Int8Array = (() => {
  const values = new Int8Array(128).fill(-1);
  for (let i = 0; i < ALPHABET.length; i += 1) values[ALPHABET.charCodeAt(i)] = i;
  return values;
})();

function getValue(text: string, index: number): number {
  return VALUES[text.charCodeAt(index)] ?? -1;
}

/**
 * The count of decoded octets of `text`, or `undefined` when it is not canonical base64: a length
 * that is not a multiple of 4, a misplaced `=`, a character outside the alphabet, or padding bits
 * that are not zero. It decodes nothing, so a caller can check a size first.
 */
export function getBase64Length(text: string): number | undefined {
  if (text.length % 4 !== 0) return undefined;
  const padding = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  const end = text.length - padding;
  for (let i = 0; i < end; i += 1) if (getValue(text, i) < 0) return undefined;
  if (padding > 0) {
    const last = getValue(text, end - 1);
    const unused = padding === 2 ? 0b1111 : 0b11;
    if ((last & unused) !== 0) return undefined;
  }
  return (text.length / 4) * 3 - padding;
}

/** The bytes of canonical base64 `text`, or `undefined` when it is not canonical. */
export function fromBase64(text: string): Uint8Array | undefined {
  const length = getBase64Length(text);
  if (length === undefined) return undefined;
  const bytes = new Uint8Array(length);
  let out = 0;
  for (let i = 0; i < text.length; i += 4) {
    const group =
      (getValue(text, i) << 18) |
      (getValue(text, i + 1) << 12) |
      ((getValue(text, i + 2) & 63) << 6) |
      (getValue(text, i + 3) & 63);
    if (out < length) bytes[out++] = group >>> 16;
    if (out < length) bytes[out++] = (group >>> 8) & 255;
    if (out < length) bytes[out++] = group & 255;
  }
  return bytes;
}
