/**
 * UTF-8 decode with the WHATWG replacement rule, and the byte map of the decoded text.
 * Each bad sequence becomes U+FFFD, so the tree keeps every byte of the file (U50).
 */

/** The decoded text, the byte offset of each UTF-16 code unit, and the first bad byte. */
export interface DecodedText {
  text: string;
  /** `unitBytes[unit]` is the byte offset of code unit `unit`. The last entry is the byte length. */
  unitBytes: Uint32Array;
  firstBadByte?: number;
}

const REPLACEMENT = 0xfffd;

/** The count of continuation bytes and the bounds of the first one, for a lead byte. */
function decodeLead(lead: number): { count: number; low: number; high: number } | undefined {
  if (lead >= 0xc2 && lead <= 0xdf) return { count: 1, low: 0x80, high: 0xbf };
  if (lead === 0xe0) return { count: 2, low: 0xa0, high: 0xbf };
  if (lead === 0xed) return { count: 2, low: 0x80, high: 0x9f };
  if (lead >= 0xe1 && lead <= 0xef) return { count: 2, low: 0x80, high: 0xbf };
  if (lead === 0xf0) return { count: 3, low: 0x90, high: 0xbf };
  if (lead === 0xf4) return { count: 3, low: 0x80, high: 0x8f };
  if (lead >= 0xf1 && lead <= 0xf3) return { count: 3, low: 0x80, high: 0xbf };
  return undefined;
}

/** One code point at `start`, and the byte after it. A bad sequence gives U+FFFD. */
function decodeCodePoint(bytes: Uint8Array, start: number): { code: number; next: number } {
  const lead = bytes[start] ?? 0;
  if (lead < 0x80) return { code: lead, next: start + 1 };
  const shape = decodeLead(lead);
  if (shape === undefined) return { code: -1, next: start + 1 };
  let code = lead & (0xff >> (shape.count + 2));
  for (let index = 1; index <= shape.count; index += 1) {
    const byte = bytes[start + index];
    const low = index === 1 ? shape.low : 0x80;
    const high = index === 1 ? shape.high : 0xbf;
    if (byte === undefined || byte < low || byte > high) return { code: -1, next: start + index };
    code = (code << 6) | (byte & 0x3f);
  }
  return { code, next: start + shape.count + 1 };
}

/**
 * Decode `bytes` as UTF-8. A bad sequence is a maximal subpart, as in the WHATWG decoder.
 * A file never has more code units than bytes, so fixed typed arrays hold the result (SEC-17).
 */
export function decodeUtf8(bytes: Uint8Array): DecodedText {
  const units = new Uint16Array(bytes.length);
  const allBytes = new Uint32Array(bytes.length + 1);
  let count = 0;
  let firstBadByte: number | undefined;
  let offset = 0;
  while (offset < bytes.length) {
    const { code, next } = decodeCodePoint(bytes, offset);
    if (code === -1) firstBadByte ??= offset;
    const point = code === -1 ? REPLACEMENT : code;
    if (point > 0xffff) {
      units[count] = 0xd800 + ((point - 0x10000) >> 10);
      units[count + 1] = 0xdc00 + ((point - 0x10000) & 0x3ff);
      allBytes[count] = offset;
      allBytes[count + 1] = offset;
      count += 2;
    } else {
      units[count] = point;
      allBytes[count] = offset;
      count += 1;
    }
    offset = next;
  }
  allBytes[count] = bytes.length;
  const unitBytes = allBytes.subarray(0, count + 1);
  let text = "";
  for (let index = 0; index < count; index += 8192) {
    text += String.fromCharCode(...units.subarray(index, Math.min(index + 8192, count)));
  }
  return firstBadByte === undefined ? { text, unitBytes } : { text, unitBytes, firstBadByte };
}
