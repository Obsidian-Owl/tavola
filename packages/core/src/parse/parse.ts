/**
 * `parse`: the bytes of a file to the Tavola tree and the Parse stage diagnostics of SL-09.
 * It does no I/O and never throws on any input (FR-001).
 */
import { parseAssetSection } from "@tavola/assets";
import type { AssetEntry, Diagnostic, Node, Position, Root } from "@tavola/schemas";
import { buildLayoutBlocks } from "../blocks/build-layout-blocks.ts";
import { buildRichBlocks } from "../blocks/build-rich-blocks.ts";
import { buildHeadingIds } from "../ids/build-heading-ids.ts";
import { buildMappedHtml } from "./build-mapped-html.ts";
import { buildBody, DEPTH_LIMIT } from "./build-tree.ts";
import { ByteMap } from "./byte-map.ts";
import { decodeUtf8 } from "./decode-utf8.ts";
import { findAlerts } from "./find-alerts.ts";
import { findVersion, SUPPORTED_MAJOR } from "./find-version.ts";
import { report } from "./report.ts";
import { type Regions, splitRegions } from "./split-regions.ts";
import type { BuildNode } from "./tree-node.ts";

/** The resource limits of pins §10 that `parse` applies. */
export const FILE_LIMIT: number = 32 * 1024 * 1024;
const BODY_LIMIT = 512 * 1024;
const FRONT_MATTER_LIMIT = 64 * 1024;

export interface ParseOptions {
  /** The file name. A name that ends in `.tavola.md` gives Tavola mode. */
  fileName?: string;
  /** `tavola` when the caller asks for Tavola mode. */
  mode?: "tavola";
}

export interface ParseResult {
  tree: Root;
  diagnostics: Diagnostic[];
  /** The decoded bytes of each asset with status `ok`, by path (SL-11 FR-010). */
  assetBytes: ReadonlyMap<string, Uint8Array>;
}

/** True for a node of the builder, such as an inline node of an alert title. */
function isBuildNode(value: unknown): value is BuildNode {
  return typeof value === "object" && value !== null && "startUnit" in value;
}

/** A node with code unit offsets, as a tree node with points. */
function toTreeNode(map: ByteMap, built: BuildNode): Node {
  const { startUnit, endUnit, children, ...fields } = built;
  const position: Position = { start: map.pointAt(startUnit), end: map.pointAt(endUnit) };
  const converted: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    if (field !== null && field !== undefined) converted[key] = field;
  }
  const result: { [field: string]: unknown; type: string; position: Position } = {
    ...converted,
    type: built.type,
    position,
  };
  if (children !== undefined) result.children = children.map((child) => toTreeNode(map, child));
  // An alert title holds inline nodes (layout-blocks §6), so its offsets become points too.
  if (built.type === "alert" && Array.isArray(fields.title)) {
    result.title = fields.title.filter(isBuildNode).map((child) => toTreeNode(map, child));
  }
  return result;
}

/** Split the regions, and apply the front matter limit: over it, the file reads as plain Markdown. */
function findRegions(map: ByteMap, diagnostics: Diagnostic[]): Regions {
  const regions = splitRegions(map.text);
  const frontMatter = regions.frontMatter;
  if (frontMatter === undefined) return regions;
  const size = map.byteAt(frontMatter.valueEnd) - map.byteAt(frontMatter.valueStart);
  if (size <= FRONT_MATTER_LIMIT) return regions;
  diagnostics.push(
    report(
      map,
      "limit.exceeded",
      "The front matter is over 64 KiB, so the file reads as plain Markdown.",
      frontMatter.start,
      frontMatter.end,
    ),
  );
  return splitRegions(map.text, false);
}

/** The body children, or none when the body is over its limit. */
function buildBodyNodes(map: ByteMap, regions: Regions, diagnostics: Diagnostic[]): BuildNode[] {
  const { bodyStart, bodyEnd } = regions;
  if (map.byteAt(bodyEnd) - map.byteAt(bodyStart) > BODY_LIMIT) {
    diagnostics.push(
      report(
        map,
        "limit.exceeded",
        "The body is over 512 KiB, so it shows as plain text.",
        bodyStart,
        bodyEnd,
      ),
    );
    return [];
  }
  const built = buildBody(map.text, bodyStart, bodyEnd);
  findAlerts(built.children, map.text, built.known);
  const { children, hit: pairHit } = buildMappedHtml(built.children);
  for (const hit of built.hits) {
    const what = hit.kind === "block" ? "Block containers" : "Inline elements";
    const message = `${what} nest deeper than ${DEPTH_LIMIT} levels, so the deeper content is text.`;
    diagnostics.push(report(map, "limit.exceeded", message, hit.at, hit.at));
  }
  if (pairHit !== undefined && !built.hits.some((hit) => hit.kind === "inline")) {
    const message = `Inline elements nest deeper than ${DEPTH_LIMIT} levels, so the deeper tags stay as HTML.`;
    diagnostics.push(report(map, "limit.exceeded", message, pairHit, pairHit));
  }
  return children;
}

/** The front matter node, without `fields`: `buildRichBlocks` adds the Tavola YAML values. */
function buildFrontMatterNode(map: ByteMap, regions: Regions): BuildNode | undefined {
  const region = regions.frontMatter;
  if (region === undefined) return undefined;
  const value = map.text.slice(region.valueStart, region.valueEnd);
  return {
    type: "frontmatter",
    format: region.format,
    value,
    startUnit: region.start,
    endUnit: region.end,
  };
}

/** The version line of YAML front matter, with `meta.version-unsupported` for a newer major. */
function findVersionLine(
  map: ByteMap,
  regions: Regions,
  diagnostics: Diagnostic[],
): string | undefined {
  const region = regions.frontMatter;
  if (region?.format !== "yaml") return undefined;
  const line = findVersion(map.text, region.valueStart, region.valueEnd);
  if (line !== undefined && line.major > SUPPORTED_MAJOR) {
    const message = `Version ${line.version} is newer than this parser reads.`;
    diagnostics.push(report(map, "meta.version-unsupported", message, line.start, line.end));
  }
  return line?.version;
}

/**
 * Read the asset section. A valid section fills `tree.assets` and `bytes`. An invalid one stays
 * one `html` node, which a viewer shows as text (SL-11 FR-007).
 */
function buildAssets(
  map: ByteMap,
  regions: Regions,
  found: { tree: Root; bytes: Map<string, Uint8Array>; diagnostics: Diagnostic[] },
): BuildNode[] {
  const region = regions.assets;
  if (region === undefined) return [];
  const value = map.text.slice(region.start, region.end);
  const section = parseAssetSection(value);
  for (const { rule, message, start, end } of section.diagnostics) {
    found.diagnostics.push(report(map, rule, message, region.start + start, region.start + end));
  }
  if (!section.isValid) {
    return [{ type: "html", value, startUnit: region.start, endUnit: region.end }];
  }
  found.tree.assets = section.entries.map(
    ({ path, mediaType, size, sha256, status, start, end, bytes }): AssetEntry => {
      if (bytes !== undefined) found.bytes.set(path, bytes);
      const position = {
        start: map.pointAt(region.start + start),
        end: map.pointAt(region.start + end),
      };
      return { path, mediaType, size, sha256, status, position };
    },
  );
  return [];
}

/** The file regions and their nodes, for a file within the file limit. */
function buildFile(
  map: ByteMap,
  tree: Root,
  options: ParseOptions,
  diagnostics: Diagnostic[],
): Map<string, Uint8Array> {
  const regions = findRegions(map, diagnostics);
  if (regions.bom) {
    diagnostics.push(report(map, "syntax.bom", "A UTF-8 byte order mark stands at byte 0.", 0, 1));
  }
  const frontMatter = buildFrontMatterNode(map, regions);
  const version = findVersionLine(map, regions, diagnostics);
  if (version !== undefined) tree.version = version;
  const isTavola =
    version !== undefined ||
    options.mode === "tavola" ||
    (options.fileName ?? "").endsWith(".tavola.md");
  tree.mode = isTavola ? "tavola" : "plain";
  const children = buildBodyNodes(map, regions, diagnostics);
  buildRichBlocks(map, frontMatter, children, isTavola, diagnostics);
  buildHeadingIds(children, map.text);
  buildLayoutBlocks(map.text, children, isTavola);
  const bytes = new Map<string, Uint8Array>();
  const assets = buildAssets(map, regions, { tree, bytes, diagnostics });
  const all = [...(frontMatter ? [frontMatter] : []), ...children, ...assets];
  tree.children = all.map((built) => toTreeNode(map, built));
  return bytes;
}

/** Parse the bytes of one file. */
export function parse(bytes: Uint8Array, options: ParseOptions = {}): ParseResult {
  const diagnostics: Diagnostic[] = [];
  const isOverLimit = bytes.length > FILE_LIMIT;
  const decoded = decodeUtf8(isOverLimit ? bytes.subarray(0, 0) : bytes);
  const map = new ByteMap(decoded.text, decoded.unitBytes);
  const tree: Root = {
    type: "root",
    mode: "plain",
    position: { start: map.pointAt(0), end: map.pointAt(map.text.length) },
    children: [],
  };
  if (isOverLimit) {
    const message = "The file is over 32 MiB, so it shows as plain text.";
    diagnostics.push(report(map, "limit.exceeded", message, 0, 0));
    return { tree, diagnostics, assetBytes: new Map() };
  }
  if (decoded.firstBadByte !== undefined) {
    const unit = decoded.unitBytes.indexOf(decoded.firstBadByte);
    diagnostics.push(
      report(map, "syntax.encoding", "The file is not valid UTF-8.", unit, unit + 1),
    );
  }
  const assetBytes = buildFile(map, tree, options, diagnostics);
  return { tree, diagnostics, assetBytes };
}
