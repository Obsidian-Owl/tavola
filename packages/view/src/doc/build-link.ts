import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import type { BuildContext } from "./build-context.ts";
import { findLinkKind } from "./find-link-kind.ts";
import { makeElement, readText } from "./read-node.ts";

/** A link element for `target`, or a text span when security §3 allows no link (FR-007). */
export function buildLink(
  target: string,
  title: string | undefined,
  children: globalThis.Node[],
): HTMLElement {
  const kind = findLinkKind(target);
  if (kind === "none" || kind === "library") {
    const span = makeElement("span", `tav-link-text tav-link-${kind}`);
    appendAll(span, children);
    return span;
  }
  const link = makeElement("a");
  link.href = target;
  if (kind === "web" || kind === "mail") {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.referrerPolicy = "no-referrer";
    link.className = `tav-link-${kind}`;
  }
  if (title !== undefined) link.title = title;
  appendAll(link, children);
  return link;
}

const RASTER_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"]);

/** True when an asset may show as an image: status `ok` and a raster media type (security §4). */
export function isRasterAsset(mediaType: string, status: string): boolean {
  return status === "ok" && RASTER_TYPES.has(mediaType);
}

/** An image of a checked asset, or its alt text when the file holds no such asset (FR-008). */
export function buildImage(
  node: Node,
  url: string | undefined,
  context: BuildContext,
): HTMLElement {
  const alt = readText(node, "alt") ?? "";
  const source = url === undefined ? undefined : context.imageUrls.get(url);
  if (source === undefined) return makeElement("span", "tav-image-missing", alt);
  const image = makeElement("img");
  image.src = source;
  image.alt = alt;
  image.decoding = "async";
  const title = readText(node, "title");
  if (title !== undefined) image.title = title;
  return image;
}
