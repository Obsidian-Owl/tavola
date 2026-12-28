/** The magic bytes of each image media type of asset section §4 (R-PKG-007). */

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];

/** The character codes of an ASCII string. */
function toCodes(ascii: string): number[] {
  return Array.from({ length: ascii.length }, (_char, index) => ascii.charCodeAt(index));
}

/** True when `bytes` hold `expected` from byte `at`. */
function startsWith(bytes: Uint8Array, at: number, expected: readonly number[]): boolean {
  return expected.every((code, index) => bytes[at + index] === code);
}

const GIF87 = toCodes("GIF87a");
const GIF89 = toCodes("GIF89a");
const RIFF = toCodes("RIFF");
const WEBP = toCodes("WEBP");
const FTYP = toCodes("ftyp");
const AVIF = toCodes("avif");
const AVIS = toCodes("avis");

/** True when `bytes` start as `mediaType` requires. A text media type has no magic bytes. */
export function hasMagicBytes(mediaType: string, bytes: Uint8Array): boolean {
  switch (mediaType) {
    case "image/png":
      return startsWith(bytes, 0, PNG);
    case "image/jpeg":
      return startsWith(bytes, 0, JPEG);
    case "image/gif":
      return startsWith(bytes, 0, GIF87) || startsWith(bytes, 0, GIF89);
    case "image/webp":
      return startsWith(bytes, 0, RIFF) && startsWith(bytes, 8, WEBP);
    case "image/avif":
      return (
        startsWith(bytes, 4, FTYP) && (startsWith(bytes, 8, AVIF) || startsWith(bytes, 8, AVIS))
      );
    default:
      return true;
  }
}
