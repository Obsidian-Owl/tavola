import { expect, test } from "vitest";
import { isWithinPixelLimit, readImageSize } from "../../src/viewer/read-image-size.ts";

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

test("readImageSize reads the declared size of each raster type", () => {
  expect(readImageSize("image/png", buildPng(640, 480))).toEqual({ width: 640, height: 480 });
  expect(readImageSize("image/gif", buildGif(300, 200))).toEqual({ width: 300, height: 200 });
  expect(readImageSize("image/jpeg", buildJpeg(1024, 768))).toEqual({ width: 1024, height: 768 });
  expect(readImageSize("image/webp", buildWebpExtended(5000, 4000))).toEqual({
    width: 5000,
    height: 4000,
  });
  expect(
    readImageSize(
      "image/avif",
      buildAvif([
        [64, 64],
        [8000, 6000],
      ]),
    ),
  ).toEqual({ width: 8000, height: 6000 });
});

test("isWithinPixelLimit holds 16,384 px on each side and 40 megapixels (pins §10)", () => {
  expect(isWithinPixelLimit("image/png", buildPng(16_384, 2000))).toBe(true);
  expect(isWithinPixelLimit("image/png", buildPng(16_385, 10))).toBe(false);
  expect(isWithinPixelLimit("image/png", buildPng(8000, 5001))).toBe(false);
  expect(isWithinPixelLimit("image/gif", buildGif(65_535, 65_535))).toBe(false);
  expect(isWithinPixelLimit("image/jpeg", buildJpeg(20_000, 100))).toBe(false);
  expect(isWithinPixelLimit("image/webp", buildWebpExtended(16_384, 16_384))).toBe(false);
  expect(isWithinPixelLimit("image/avif", buildAvif([[100_000, 100_000]]))).toBe(false);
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
