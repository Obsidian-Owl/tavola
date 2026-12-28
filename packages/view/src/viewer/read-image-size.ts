/**
 * The width and height that a raster image declares in its header, read with no decode. The viewer
 * shows an image only within the raster limit of pins §10 (SEC-06, SEC-17).
 */

/** The width and height of an image, in pixels. */
export interface ImageSize {
  width: number;
  height: number;
}

/** The most pixels on each side of a raster image (pins §10). */
const SIDE_LIMIT = 16_384;
/** The most pixels in a raster image (pins §10). */
const PIXEL_LIMIT = 40_000_000;

function readUint16BigEndian(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readUint16LittleEndian(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function readUint24LittleEndian(bytes: Uint8Array, offset: number): number {
  return readUint16LittleEndian(bytes, offset) + (bytes[offset + 2] ?? 0) * 65_536;
}

function readUint32BigEndian(bytes: Uint8Array, offset: number): number {
  return readUint16BigEndian(bytes, offset) * 65_536 + readUint16BigEndian(bytes, offset + 2);
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  return String.fromCodePoint(...bytes.subarray(offset, offset + length));
}

/** PNG: the IHDR chunk comes first, at byte 8. */
function readPngSize(bytes: Uint8Array): ImageSize | undefined {
  if (bytes.length < 24 || readAscii(bytes, 12, 4) !== "IHDR") return undefined;
  return { width: readUint32BigEndian(bytes, 16), height: readUint32BigEndian(bytes, 20) };
}

/** GIF: the logical screen size, which each frame shares. */
function readGifSize(bytes: Uint8Array): ImageSize | undefined {
  if (bytes.length < 10) return undefined;
  return { width: readUint16LittleEndian(bytes, 6), height: readUint16LittleEndian(bytes, 8) };
}

/** True for a JPEG start of frame marker: C0 to CF, but not C4, C8 or CC. */
function isStartOfFrame(marker: number): boolean {
  return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
}

/** JPEG: the first start of frame segment before the scan. */
function readJpegSize(bytes: Uint8Array): ImageSize | undefined {
  let offset = 2;
  while (offset + 9 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1] ?? 0;
    if (isStartOfFrame(marker)) {
      return {
        width: readUint16BigEndian(bytes, offset + 7),
        height: readUint16BigEndian(bytes, offset + 5),
      };
    }
    // A scan starts the image data, so no frame size comes later.
    if (marker === 0xda) return undefined;
    offset += 2 + readUint16BigEndian(bytes, offset + 2);
  }
  return undefined;
}

/** WebP: the canvas of an extended file, or the frame of a lossy or lossless one. */
function readWebpSize(bytes: Uint8Array): ImageSize | undefined {
  if (bytes.length < 30) return undefined;
  switch (readAscii(bytes, 12, 4)) {
    case "VP8X":
      return {
        width: 1 + readUint24LittleEndian(bytes, 24),
        height: 1 + readUint24LittleEndian(bytes, 27),
      };
    case "VP8 ":
      return {
        width: readUint16LittleEndian(bytes, 26) & 0x3f_ff,
        height: readUint16LittleEndian(bytes, 28) & 0x3f_ff,
      };
    case "VP8L": {
      const bits =
        (bytes[21] ?? 0) +
        (bytes[22] ?? 0) * 256 +
        (bytes[23] ?? 0) * 65_536 +
        (bytes[24] ?? 0) * 16_777_216;
      return { width: 1 + (bits % 16_384), height: 1 + (Math.floor(bits / 16_384) % 16_384) };
    }
    default:
      return undefined;
  }
}

/** AVIF: the largest `ispe` box, so that no grid or item is bigger than the size read. */
function readAvifSize(bytes: Uint8Array): ImageSize | undefined {
  let largest: ImageSize | undefined;
  for (let offset = 4; offset + 16 <= bytes.length; offset++) {
    if (readAscii(bytes, offset, 4) !== "ispe") continue;
    const size = {
      width: readUint32BigEndian(bytes, offset + 8),
      height: readUint32BigEndian(bytes, offset + 12),
    };
    if (largest === undefined || size.width * size.height > largest.width * largest.height)
      largest = size;
  }
  return largest;
}

const SIZE_READERS: Readonly<Record<string, (bytes: Uint8Array) => ImageSize | undefined>> = {
  "image/png": readPngSize,
  "image/gif": readGifSize,
  "image/jpeg": readJpegSize,
  "image/webp": readWebpSize,
  "image/avif": readAvifSize,
};

/** The size that an image header declares, or undefined when the header gives none. */
export function readImageSize(mediaType: string, bytes: Uint8Array): ImageSize | undefined {
  const reader = Object.hasOwn(SIZE_READERS, mediaType) ? SIZE_READERS[mediaType] : undefined;
  return reader?.(bytes);
}

/** True when an image declares a size within the raster limit. An unknown size is not. */
export function isWithinPixelLimit(mediaType: string, bytes: Uint8Array): boolean {
  const size = readImageSize(mediaType, bytes);
  if (size === undefined || size.width < 1 || size.height < 1) return false;
  return (
    size.width <= SIDE_LIMIT && size.height <= SIDE_LIMIT && size.width * size.height <= PIXEL_LIMIT
  );
}
