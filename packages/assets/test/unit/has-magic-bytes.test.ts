import { expect, test } from "vitest";
import { hasMagicBytes } from "../../src/has-magic-bytes.ts";

const ascii = (text: string): number[] => Array.from(text, (char) => char.charCodeAt(0));
const bytes = (...parts: (number[] | string)[]): Uint8Array =>
  Uint8Array.from(parts.flatMap((part) => (typeof part === "string" ? ascii(part) : part)));

test.each([
  ["image/png", bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a])],
  ["image/jpeg", bytes([0xff, 0xd8, 0xff, 0xdb])],
  ["image/gif", bytes("GIF87a")],
  ["image/gif", bytes("GIF89a")],
  ["image/webp", bytes("RIFF", [1, 0, 0, 0], "WEBP")],
  ["image/avif", bytes([0, 0, 0, 24], "ftypavif")],
  ["image/avif", bytes([0, 0, 0, 24], "ftypavis")],
  ["text/plain", bytes("anything")],
  ["text/csv", bytes()],
  ["application/json", bytes("[]")],
])("%s accepts its magic bytes", (mediaType, input) => {
  expect(hasMagicBytes(mediaType, input)).toBe(true);
});

test.each([
  ["image/png", bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a])],
  ["image/png", bytes()],
  ["image/jpeg", bytes([0xff, 0xd8])],
  ["image/gif", bytes("GIF88a")],
  ["image/webp", bytes("RIFF", [1, 0, 0, 0], "WAVE")],
  ["image/webp", bytes("RIFX", [1, 0, 0, 0], "WEBP")],
  ["image/avif", bytes([0, 0, 0, 24], "ftypmif1")],
  ["image/avif", bytes([0, 0, 0, 24], "styp", "avif")],
])("%s rejects other bytes", (mediaType, input) => {
  expect(hasMagicBytes(mediaType, input)).toBe(false);
});
