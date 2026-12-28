/**
 * The parse Worker of the standalone viewer (SL-21 FR-010). It gets file bytes, runs `parse` and
 * posts the result back. The viewer ends it at the parse time limit of pins §10.
 */
import { parse } from "@tavola/core";

interface ParseRequest {
  bytes: Uint8Array;
  fileName: string;
}

/** Only the page that made this Worker can post to it, and its messages have an empty origin. */
function isParseRequest(event: MessageEvent<unknown>): event is MessageEvent<ParseRequest> {
  if (event.origin !== "" || typeof event.data !== "object" || event.data === null) {
    return false;
  }
  return (
    "bytes" in event.data &&
    event.data.bytes instanceof Uint8Array &&
    "fileName" in event.data &&
    typeof event.data.fileName === "string"
  );
}

addEventListener("message", (event: MessageEvent<unknown>) => {
  if (!isParseRequest(event)) {
    return;
  }
  const { bytes, fileName } = event.data;
  const { tree, diagnostics, assetBytes } = parse(bytes, { fileName });
  // The asset bytes are copies: they can share one buffer, which a transfer list cannot hold twice.
  postMessage({ tree, diagnostics, assets: [...assetBytes] });
});
