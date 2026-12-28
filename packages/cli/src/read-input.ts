/**
 * The input of `tavola check`: one file or standard input, kept up to one byte past the file
 * limit and hashed whole (SEC-17), so a huge file never sits in memory.
 */
import { createHash, type Hash } from "node:crypto";
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import type { Readable } from "node:stream";
import { FILE_LIMIT } from "@tavola/core";
import { UsageError } from "./usage-error.ts";

const STDIN = "-";
const CHUNK = 1024 * 1024;
/** Windows has no O_NOFOLLOW; there the walk skips links, and the open follows none it made. */
const NO_FOLLOW: number = constants.O_NOFOLLOW ?? 0;
/** A FIFO then opens at once and fails the file check, rather than block the open. */
const NO_BLOCK: number = constants.O_NONBLOCK ?? 0;

export interface Input {
  /** At most one byte past the file limit, which is enough for `limit.exceeded`. */
  bytes: Uint8Array;
  sha256: string;
}

/** Keeps the first bytes up to one past the file limit, and hashes every byte. */
export class InputReader {
  readonly #parts: Uint8Array[] = [];
  readonly #hash: Hash = createHash("sha256");
  #kept = 0;

  add(chunk: Uint8Array): void {
    this.#hash.update(chunk);
    const room = FILE_LIMIT + 1 - this.#kept;
    if (room <= 0) return;
    const part = chunk.subarray(0, room);
    this.#parts.push(part);
    this.#kept += part.length;
  }

  finish(): Input {
    return { bytes: new Uint8Array(Buffer.concat(this.#parts)), sha256: this.#hash.digest("hex") };
  }
}

/**
 * A file. A file that the folder walk found opens with no link follow, and must still be a
 * plain file, so a file swapped for a link after the walk is refused (SEC-01).
 */
function readFile(file: string, isWalked: boolean): Input {
  const reader = new InputReader();
  const buffer = new Uint8Array(CHUNK);
  let handle: number | undefined;
  try {
    handle = openSync(file, constants.O_RDONLY | NO_BLOCK | (isWalked ? NO_FOLLOW : 0));
    if (!fstatSync(handle).isFile()) throw new UsageError(`${file} is not a file`);
    for (let read = readSync(handle, buffer); read > 0; read = readSync(handle, buffer)) {
      reader.add(buffer.slice(0, read));
    }
  } catch {
    throw new UsageError(`cannot read ${file}`);
  } finally {
    if (handle !== undefined) closeSync(handle);
  }
  return reader.finish();
}

/** The input of one path, or of standard input for `-`. */
export async function readInput(file: string, stdin: Readable, isWalked: boolean): Promise<Input> {
  if (file !== STDIN) return readFile(file, isWalked);
  const reader = new InputReader();
  for await (const chunk of stdin) {
    reader.add(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return reader.finish();
}
