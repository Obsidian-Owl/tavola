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

/** The offset after a run of GIF data sub-blocks, or undefined when the file ends first. */
function skipGifSubBlocks(bytes: Uint8Array, start: number): number | undefined {
  let offset = start;
  while (offset < bytes.length) {
    const size = bytes[offset] ?? 0;
    if (size === 0) return offset + 1;
    offset += 1 + size;
  }
  return undefined;
}

/** The length of a colour table that a GIF flags byte gives, or 0. */
function readGifTableLength(flags: number): number {
  return (flags & 0x80) === 0 ? 0 : 3 * 2 ** ((flags & 0x07) + 1);
}

/**
 * GIF: the logical screen, and the extent of each frame. A browser decodes a frame at its own
 * size, so a frame larger than the screen counts. An unknown block refuses the image.
 */
function readGifSizes(bytes: Uint8Array): ImageSize[] {
  if (bytes.length < 13) return [];
  const sizes = [
    { width: readUint16LittleEndian(bytes, 6), height: readUint16LittleEndian(bytes, 8) },
  ];
  let offset: number | undefined = 13 + readGifTableLength(bytes[10] ?? 0);
  while (offset !== undefined && offset < bytes.length) {
    const block: number = bytes[offset] ?? 0;
    if (block === 0x3b) return sizes;
    if (block === 0x21) {
      offset = skipGifSubBlocks(bytes, offset + 2);
    } else if (block === 0x2c && offset + 10 <= bytes.length) {
      const left = readUint16LittleEndian(bytes, offset + 1);
      const top = readUint16LittleEndian(bytes, offset + 3);
      const width = readUint16LittleEndian(bytes, offset + 5);
      const height = readUint16LittleEndian(bytes, offset + 7);
      sizes.push({ width: left + width, height: top + height });
      const tableEnd: number = offset + 10 + readGifTableLength(bytes[offset + 9] ?? 0);
      // The LZW code size byte comes before the image data sub-blocks.
      offset = skipGifSubBlocks(bytes, tableEnd + 1);
    } else {
      return [];
    }
  }
  return sizes;
}

/** True for a JPEG start of frame marker: C0 to CF, but not C4, C8 or CC. */
function isStartOfFrame(marker: number): boolean {
  return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
}

/** True for a JPEG marker with no length: TEM, the restart markers and SOI. */
function isStandaloneMarker(marker: number): boolean {
  return marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8);
}

/**
 * The offset of the next JPEG marker byte after `start`, as libjpeg finds it: skip any bytes that
 * are not 0xFF, then each 0xFF fill byte. FF 00 is a stuffed data byte, not a marker, so the
 * scan goes on past it. Undefined when the file ends first.
 */
function findJpegMarker(bytes: Uint8Array, start: number): number | undefined {
  let offset = start;
  while (offset < bytes.length) {
    while (offset < bytes.length && bytes[offset] !== 0xff) offset++;
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) return undefined;
    if (bytes[offset] !== 0) return offset;
    offset++;
  }
  return undefined;
}

/** JPEG: the first start of frame segment before the scan, found as libjpeg finds markers. */
function readJpegSize(bytes: Uint8Array): ImageSize | undefined {
  let offset = findJpegMarker(bytes, 2);
  while (offset !== undefined) {
    const marker = bytes[offset] ?? 0;
    if (isStartOfFrame(marker)) {
      if (offset + 8 > bytes.length) return undefined;
      return {
        width: readUint16BigEndian(bytes, offset + 6),
        height: readUint16BigEndian(bytes, offset + 4),
      };
    }
    // A scan starts the image data, so no frame size comes later.
    if (marker === 0xda || marker === 0xd9) return undefined;
    const next = isStandaloneMarker(marker)
      ? offset + 1
      : offset + 1 + readUint16BigEndian(bytes, offset + 1);
    offset = findJpegMarker(bytes, next);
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

/** The bytes of the AVIF box type `ispe`, which holds the size of one image item. */
const ISPE = [0x69, 0x73, 0x70, 0x65];
/** The `moov` box and the `avis` brand mark an image sequence, whose track size `ispe` omits. */
const MOOV = [0x6d, 0x6f, 0x6f, 0x76];
const AVIS = [0x61, 0x76, 0x69, 0x73];

function isAsciiAt(bytes: Uint8Array, offset: number, name: readonly number[]): boolean {
  return name.every((byte, index) => bytes[offset + index] === byte);
}

function isSequenceAt(bytes: Uint8Array, offset: number): boolean {
  return isAsciiAt(bytes, offset, MOOV) || isAsciiAt(bytes, offset, AVIS);
}

/**
 * AVIF: every `ispe` box, since a grid, a thumbnail or an alpha item each has its own size. An
 * image sequence gives no sizes, so it is refused: decoders may draw its track instead. The scan
 * reads raw bytes with no allocation, so an 8 MiB asset takes milliseconds. A false match in the
 * image data can only refuse an image, never let one through.
 */
function readAvifSizes(bytes: Uint8Array): ImageSize[] {
  const sizes: ImageSize[] = [];
  for (let offset = 4; offset + 4 <= bytes.length; offset++) {
    if (isSequenceAt(bytes, offset)) return [];
    if (offset + 16 > bytes.length || !isAsciiAt(bytes, offset, ISPE)) continue;
    sizes.push({
      width: readUint32BigEndian(bytes, offset + 8),
      height: readUint32BigEndian(bytes, offset + 12),
    });
  }
  return sizes;
}

const SIZE_READERS: Readonly<Record<string, (bytes: Uint8Array) => ImageSize[]>> = {
  "image/png": (bytes) => toList(readPngSize(bytes)),
  "image/gif": readGifSizes,
  "image/jpeg": (bytes) => toList(readJpegSize(bytes)),
  "image/webp": (bytes) => toList(readWebpSize(bytes)),
  "image/avif": readAvifSizes,
};

function toList(size: ImageSize | undefined): ImageSize[] {
  return size === undefined ? [] : [size];
}

/** Each size that an image header declares: one, or one for each AVIF item, or none. */
export function readImageSizes(mediaType: string, bytes: Uint8Array): ImageSize[] {
  const reader = Object.hasOwn(SIZE_READERS, mediaType) ? SIZE_READERS[mediaType] : undefined;
  return reader?.(bytes) ?? [];
}

function isSizeWithinLimit(size: ImageSize): boolean {
  return (
    size.width >= 1 &&
    size.height >= 1 &&
    size.width <= SIDE_LIMIT &&
    size.height <= SIDE_LIMIT &&
    size.width * size.height <= PIXEL_LIMIT
  );
}

/** True when an image declares at least one size, and each size is within the raster limit. */
export function isWithinPixelLimit(mediaType: string, bytes: Uint8Array): boolean {
  const sizes = readImageSizes(mediaType, bytes);
  return sizes.length > 0 && sizes.every((size) => isSizeWithinLimit(size));
}
