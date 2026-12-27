/** SHA-256 of FIPS 180-4, in plain ECMAScript, so `parse` stays synchronous in every runtime (U65). */

/** The first 32 bits of the fractional parts of the cube roots of the first 64 primes. */
const ROUND_CONSTANTS = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** The first 32 bits of the fractional parts of the square roots of the first 8 primes. */
const INITIAL_STATE = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

function rotateRight(word: number, bits: number): number {
  return (word >>> bits) | (word << (32 - bits));
}

/** The word at `index`. Each index that this file reads is in range. */
function getWord(words: Uint32Array, index: number): number {
  return words[index] ?? 0;
}

/** Fill the message schedule from the 64-byte block at `offset`. */
function fillSchedule(schedule: Uint32Array, view: DataView, offset: number): void {
  for (let i = 0; i < 16; i += 1) schedule[i] = view.getUint32(offset + i * 4);
  for (let i = 16; i < 64; i += 1) {
    const early = getWord(schedule, i - 15);
    const late = getWord(schedule, i - 2);
    const small0 = rotateRight(early, 7) ^ rotateRight(early, 18) ^ (early >>> 3);
    const small1 = rotateRight(late, 17) ^ rotateRight(late, 19) ^ (late >>> 10);
    schedule[i] = getWord(schedule, i - 16) + small0 + getWord(schedule, i - 7) + small1;
  }
}

/**
 * Run the compression function on one 64-byte block. `workA` to `workH` are the working
 * variables a to h of FIPS 180-4.
 */
function compressBlock(
  state: Uint32Array,
  schedule: Uint32Array,
  view: DataView,
  offset: number,
): void {
  fillSchedule(schedule, view, offset);
  let workA = getWord(state, 0);
  let workB = getWord(state, 1);
  let workC = getWord(state, 2);
  let workD = getWord(state, 3);
  let workE = getWord(state, 4);
  let workF = getWord(state, 5);
  let workG = getWord(state, 6);
  let workH = getWord(state, 7);
  for (let i = 0; i < 64; i += 1) {
    const big1 = rotateRight(workE, 6) ^ rotateRight(workE, 11) ^ rotateRight(workE, 25);
    const choice = (workE & workF) ^ (~workE & workG);
    const first = (workH + big1 + choice + getWord(ROUND_CONSTANTS, i) + getWord(schedule, i)) | 0;
    const big0 = rotateRight(workA, 2) ^ rotateRight(workA, 13) ^ rotateRight(workA, 22);
    const second = (big0 + ((workA & workB) ^ (workA & workC) ^ (workB & workC))) | 0;
    workH = workG;
    workG = workF;
    workF = workE;
    workE = (workD + first) | 0;
    workD = workC;
    workC = workB;
    workB = workA;
    workA = (first + second) | 0;
  }
  const words = [workA, workB, workC, workD, workE, workF, workG, workH];
  words.forEach((word, i) => {
    state[i] = getWord(state, i) + word;
  });
}

/** The final blocks: the bytes after the last whole block, the 0x80 marker and the bit length. */
function buildTail(bytes: Uint8Array, whole: number): Uint8Array {
  const rest = bytes.length - whole;
  const tail = new Uint8Array(rest + 9 > 64 ? 128 : 64);
  tail.set(bytes.subarray(whole));
  tail[rest] = 0x80;
  const view = new DataView(tail.buffer);
  view.setUint32(tail.length - 8, Math.floor(bytes.length / 0x20000000));
  view.setUint32(tail.length - 4, (bytes.length << 3) >>> 0);
  return tail;
}

/** The SHA-256 of `bytes`, as 64 lowercase hexadecimal characters (R-PKG-010). */
export function hashSha256(bytes: Uint8Array): string {
  const state = new Uint32Array(INITIAL_STATE);
  const schedule = new Uint32Array(64);
  const whole = bytes.length - (bytes.length % 64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let offset = 0; offset < whole; offset += 64) compressBlock(state, schedule, view, offset);
  const tail = buildTail(bytes, whole);
  const tailView = new DataView(tail.buffer);
  for (let offset = 0; offset < tail.length; offset += 64) {
    compressBlock(state, schedule, tailView, offset);
  }
  return Array.from(state, (word) => word.toString(16).padStart(8, "0")).join("");
}
