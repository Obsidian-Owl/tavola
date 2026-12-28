import { expect, test } from "vitest";
import { isWithinPixelLimit, readImageSizes } from "../../src/viewer/read-image-size.ts";

function ascii(text: string): number[] {
  return [...Buffer.from(text, "latin1")];
}

function uint32BigEndian(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function buildPng(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    0x89,
    ...ascii("PNG\r\n\u001a\n"),
    ...uint32BigEndian(13),
    ...ascii("IHDR"),
    ...uint32BigEndian(width),
    ...uint32BigEndian(height),
    8,
    6,
    0,
    0,
    0,
  ]);
}

function buildGif(width: number, height: number): Uint8Array {
  return Uint8Array.from([
    ...ascii("GIF89a"),
    width & 255,
    width >> 8,
    height & 255,
    height >> 8,
    0,
    0,
    0,
  ]);
}

function buildJpeg(width: number, height: number): Uint8Array {
  // SOI, an APP0 segment of 16 bytes, then SOF0.
  return Uint8Array.from([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0,
    16,
    ...ascii("JFIF\u0000"),
    1,
    1,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
    0xff,
    0xc0,
    0,
    17,
    8,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    3,
  ]);
}

function buildWebpExtended(width: number, height: number): Uint8Array {
  const widthField = width - 1;
  const heightField = height - 1;
  return Uint8Array.from([
    ...ascii("RIFF"),
    0,
    0,
    0,
    0,
    ...ascii("WEBPVP8X"),
    10,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    widthField & 255,
    (widthField >> 8) & 255,
    (widthField >> 16) & 255,
    heightField & 255,
    (heightField >> 8) & 255,
    (heightField >> 16) & 255,
  ]);
}

function buildAvif(sizes: [number, number][]): Uint8Array {
  const head = [0, 0, 0, 24, ...ascii("ftypavif"), 0, 0, 0, 0, ...ascii("avifmif1")];
  const boxes = sizes.flatMap(([width, height]) => [
    0,
    0,
    0,
    20,
    ...ascii("ispe"),
    0,
    0,
    0,
    0,
    ...uint32BigEndian(width),
    ...uint32BigEndian(height),
  ]);
  return Uint8Array.from([...head, ...boxes]);
}

test("readImageSizes reads the declared size of each raster type", () => {
  expect(readImageSizes("image/png", buildPng(640, 480))).toEqual([{ width: 640, height: 480 }]);
  expect(readImageSizes("image/gif", buildGif(300, 200))).toEqual([{ width: 300, height: 200 }]);
  expect(readImageSizes("image/jpeg", buildJpeg(1024, 768))).toEqual([
    { width: 1024, height: 768 },
  ]);
  expect(readImageSizes("image/webp", buildWebpExtended(5000, 4000))).toEqual([
    { width: 5000, height: 4000 },
  ]);
  expect(
    readImageSizes(
      "image/avif",
      buildAvif([
        [64, 64],
        [8000, 6000],
      ]),
    ),
  ).toEqual([
    { width: 64, height: 64 },
    { width: 8000, height: 6000 },
  ]);
});

test("isWithinPixelLimit holds 16,384 px on each side and 40 megapixels (pins §10)", () => {
  expect(isWithinPixelLimit("image/png", buildPng(16_384, 2000))).toBe(true);
  expect(isWithinPixelLimit("image/png", buildPng(16_385, 10))).toBe(false);
  expect(isWithinPixelLimit("image/png", buildPng(8000, 5001))).toBe(false);
  expect(isWithinPixelLimit("image/gif", buildGif(65_535, 65_535))).toBe(false);
  expect(isWithinPixelLimit("image/jpeg", buildJpeg(20_000, 100))).toBe(false);
  expect(isWithinPixelLimit("image/webp", buildWebpExtended(16_384, 16_384))).toBe(false);
  expect(isWithinPixelLimit("image/avif", buildAvif([[100_000, 100_000]]))).toBe(false);
  // Each AVIF item counts: a long thin item fails the side limit beside a small one.
  expect(
    isWithinPixelLimit(
      "image/avif",
      buildAvif([
        [20_000, 1],
        [200, 200],
      ]),
    ),
  ).toBe(false);
  expect(
    isWithinPixelLimit(
      "image/avif",
      buildAvif([
        [200, 200],
        [100, 100],
      ]),
    ),
  ).toBe(true);
});

test("isWithinPixelLimit refuses an image whose header gives no size", () => {
  expect(isWithinPixelLimit("image/png", buildPng(0, 100))).toBe(false);
  expect(isWithinPixelLimit("image/png", Uint8Array.from([0x89, 0x50]))).toBe(false);
  // A JPEG whose scan starts before any frame size.
  expect(
    isWithinPixelLimit("image/jpeg", Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0, 8, 0, 0, 0, 0])),
  ).toBe(false);
  expect(isWithinPixelLimit("image/avif", buildAvif([]))).toBe(false);
  expect(isWithinPixelLimit("image/svg+xml", buildPng(10, 10))).toBe(false);
});

test("the AVIF scan reads an 8 MiB asset in well under a second", () => {
  const bytes = new Uint8Array(8 * 1024 * 1024);
  bytes.set(buildAvif([[100, 100]]));
  const start = performance.now();
  expect(isWithinPixelLimit("image/avif", bytes)).toBe(true);
  expect(performance.now() - start).toBeLessThan(500);
});

test("a GIF frame larger than its screen counts against the limit", () => {
  const frame = [0x2c, 0, 0, 0, 0, 0x20, 0x4e, 0x20, 0x4e, 0, 2, 1, 0, 0x3b];
  const gif = Uint8Array.from([...buildGif(1, 1), ...frame]);
  expect(readImageSizes("image/gif", gif)).toEqual([
    { width: 1, height: 1 },
    { width: 20_000, height: 20_000 },
  ]);
  expect(isWithinPixelLimit("image/gif", gif)).toBe(false);
  // An unknown block refuses the image.
  expect(isWithinPixelLimit("image/gif", Uint8Array.from([...buildGif(1, 1), 0x99]))).toBe(false);
});

test("JPEG markers are found as libjpeg finds them, past fill bytes and comments", () => {
  // A comment that holds a fake 8 x 8 frame header, then fill bytes, then the real frame.
  const fake = [0xff, 0xc0, 0, 17, 8, 0, 8, 0, 8, 3];
  const comment = [0xff, 0xfe, 0, 2 + fake.length, ...fake];
  const real = [0xff, 0xff, 0xff, 0xc0, 0, 17, 8, 0x1b, 0x58, 0x1b, 0x58, 3];
  const jpeg = Uint8Array.from([0xff, 0xd8, ...comment, ...real]);
  expect(readImageSizes("image/jpeg", jpeg)).toEqual([{ width: 7000, height: 7000 }]);
  expect(isWithinPixelLimit("image/jpeg", jpeg)).toBe(false);
});

test("a GIF frame counts with its offset, as Chromium grows the canvas to hold it", () => {
  // A 1 x 1 screen with a 1,000 x 1,000 frame at left 16,000 decodes as 17,000 x 1,000.
  const frame = [0x2c, 0x80, 0x3e, 0, 0, 0xe8, 0x03, 0xe8, 0x03, 0, 2, 1, 0, 0x3b];
  const gif = Uint8Array.from([...buildGif(1, 1), ...frame]);
  expect(readImageSizes("image/gif", gif)).toContainEqual({ width: 17_000, height: 1000 });
  expect(isWithinPixelLimit("image/gif", gif)).toBe(false);
});

test("JPEG markers with no length, such as RST0 and TEM, take no length bytes", () => {
  // A stray RST0 and TEM before a 7,000 x 7,000 frame: reading a length after either would
  // skip into the frame header and miss it.
  const frame = [0xff, 0xc0, 0, 17, 8, 0x1b, 0x58, 0x1b, 0x58, 3];
  for (const stray of [
    [0xff, 0xd0],
    [0xff, 0x01],
  ]) {
    const jpeg = Uint8Array.from([0xff, 0xd8, ...stray, ...frame]);
    expect(readImageSizes("image/jpeg", jpeg)).toEqual([{ width: 7000, height: 7000 }]);
    expect(isWithinPixelLimit("image/jpeg", jpeg)).toBe(false);
  }
});

test("JPEG FF 00 is a stuffed byte, so the marker scan goes on past it", () => {
  // libjpeg skips FF 00 and finds the 7,000 x 7,000 frame after it; a length read there would
  // jump past the frame.
  const frame = [0xff, 0xc0, 0, 17, 8, 0x1b, 0x58, 0x1b, 0x58, 3];
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00, 0x00, 0x20, ...frame]);
  expect(readImageSizes("image/jpeg", jpeg)).toEqual([{ width: 7000, height: 7000 }]);
  expect(isWithinPixelLimit("image/jpeg", jpeg)).toBe(false);
});

test("an AVIF image sequence is refused, since its track size is not in an ispe box", () => {
  const still = buildAvif([[200, 200]]);
  const withTrack = Uint8Array.from([...still, 0, 0, 0, 8, ...ascii("moov")]);
  expect(isWithinPixelLimit("image/avif", withTrack)).toBe(false);
  const avisBrand = Uint8Array.from(still);
  avisBrand.set(ascii("avis"), 8);
  expect(isWithinPixelLimit("image/avif", avisBrand)).toBe(false);
  expect(isWithinPixelLimit("image/avif", still)).toBe(true);
});

function buildWebpLossy(width: number, height: number): Uint8Array {
  // RIFF header, VP8 chunk header, frame tag, start code, then 14-bit width and height.
  const frame = [0, 0, 0, 0x9d, 0x01, 0x2a, width & 255, width >> 8, height & 255, height >> 8];
  return Uint8Array.from([
    ...ascii("RIFF"),
    0,
    0,
    0,
    0,
    ...ascii("WEBPVP8 "),
    10,
    0,
    0,
    0,
    ...frame,
  ]);
}

function buildWebpLossless(width: number, height: number): Uint8Array {
  // After the 0x2F signature: width - 1 in 14 bits, then height - 1 in 14 bits, little endian.
  const bits = width - 1 + (height - 1) * 16_384;
  const packed = [bits & 255, (bits >>> 8) & 255, (bits >>> 16) & 255, (bits >>> 24) & 255];
  return Uint8Array.from([
    ...ascii("RIFF"),
    0,
    0,
    0,
    0,
    ...ascii("WEBPVP8L"),
    5,
    0,
    0,
    0,
    0x2f,
    ...packed,
    0,
    0,
    0,
    0,
    0,
  ]);
}

test("lossy and lossless WebP give their frame size, and the area limit applies", () => {
  expect(readImageSizes("image/webp", buildWebpLossy(5000, 4000))).toEqual([
    { width: 5000, height: 4000 },
  ]);
  expect(readImageSizes("image/webp", buildWebpLossless(5000, 4000))).toEqual([
    { width: 5000, height: 4000 },
  ]);
  expect(readImageSizes("image/webp", buildWebpLossy(16_383, 16_383))).toEqual([
    { width: 16_383, height: 16_383 },
  ]);
  expect(isWithinPixelLimit("image/webp", buildWebpLossy(8000, 6000))).toBe(false);
  expect(isWithinPixelLimit("image/webp", buildWebpLossless(8000, 6000))).toBe(false);
  expect(isWithinPixelLimit("image/webp", buildWebpLossy(6000, 6000))).toBe(true);
  expect(isWithinPixelLimit("image/webp", buildWebpLossless(6000, 6000))).toBe(true);
});
