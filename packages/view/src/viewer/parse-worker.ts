/**
 * The parse Worker of the standalone viewer (SL-21 FR-010). It gets file bytes, runs `parse` and
 * posts the result back. The viewer ends it at the parse time limit of pins §10.
 */
import { hasMagicBytes } from "@tavola/assets";
import { parse } from "@tavola/core";
import { isRasterAsset } from "../doc/build-link.ts";
import { compileTheme } from "../theme/compile-theme.ts";
import { pickTheme } from "../theme/pick-theme.ts";
import { isWithinPixelLimit } from "./read-image-size.ts";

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
  // Only images that pass every check go back (FR-008, security §4). The checks run here, so the
  // parse time limit covers them too. Over the raster limit of pins §10, an image shows its alt
  // text (SEC-06). The bytes are copies: they can share one buffer, which a transfer list cannot
  // hold twice.
  const images: [string, Uint8Array][] = [];
  for (const asset of tree.assets ?? []) {
    const assetData = assetBytes.get(asset.path);
    if (assetData === undefined || !isRasterAsset(asset.mediaType, asset.status)) continue;
    if (!hasMagicBytes(asset.mediaType, assetData)) continue;
    if (isWithinPixelLimit(asset.mediaType, assetData)) images.push([asset.path, assetData]);
  }
  // The theme is picked and compiled here, so a theme asset is read under the time limit too.
  const picked = pickTheme(tree, assetBytes);
  const theme = {
    name: picked.name,
    compiled: compileTheme(picked.contexts),
    fallback: picked.fallback,
  };
  postMessage({ tree, diagnostics, assets: images, theme });
});
