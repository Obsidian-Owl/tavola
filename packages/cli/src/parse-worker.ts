/**
 * The Worker of `tavola serve`: it runs `parse` of the core on the bytes of one request.
 * It posts `ready` once the core has loaded. `serve` ends it at the parse time limit (FR-007).
 */
import { parentPort } from "node:worker_threads";
import { parse } from "../../core/src/index.ts";

/** The request that serve posts. serve builds it, so a wrong shape is a fault in serve. */
function readMessage(message: unknown): { bytes: Uint8Array; fileName?: string } | undefined {
  if (typeof message !== "object" || message === null || !("bytes" in message)) return undefined;
  const { bytes } = message;
  if (!(bytes instanceof Uint8Array)) return undefined;
  const fileName = "fileName" in message ? message.fileName : undefined;
  return typeof fileName === "string" ? { bytes, fileName } : { bytes };
}

parentPort?.on("message", (message: unknown) => {
  const request = readMessage(message);
  const reply =
    request === undefined
      ? { fault: "serve posted a request with no bytes" }
      : {
          result: parse(
            request.bytes,
            request.fileName === undefined ? {} : { fileName: request.fileName },
          ),
        };
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads port has no origin.
  parentPort?.postMessage(reply);
});
// oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads port has no origin.
parentPort?.postMessage("ready");
