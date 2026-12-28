/**
 * The parse Worker of the standalone viewer (SL-21 FR-010). It gets file bytes, runs `parse` and
 * posts the result back. The viewer ends it at the parse time limit of pins §10.
 */
import { parse } from "@tavola/core";

interface ParseRequest {
  bytes: Uint8Array;
  fileName: string;
}

addEventListener("message", (event: MessageEvent<ParseRequest>) => {
  const { bytes, fileName } = event.data;
  const { tree, diagnostics, assetBytes } = parse(bytes, { fileName });
  // The asset bytes are copies: they can share one buffer, which a transfer list cannot hold twice.
  postMessage({ tree, diagnostics, assets: [...assetBytes] });
});
