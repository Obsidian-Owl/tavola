/**
 * The Worker of `tavola serve`: it runs `parse` of the core on the bytes of one request.
 * `serve` ends it at the parse time limit (SL-13 FR-007).
 */
import { parentPort } from "node:worker_threads";
import { parse } from "../../core/src/index.ts";

parentPort?.on("message", (message: unknown) => {
  if (typeof message !== "object" || message === null || !("bytes" in message)) return;
  const { bytes } = message;
  if (!(bytes instanceof Uint8Array)) return;
  const fileName = "fileName" in message ? message.fileName : undefined;
  const result = parse(bytes, typeof fileName === "string" ? { fileName } : {});
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads port has no origin.
  parentPort?.postMessage(result);
});
