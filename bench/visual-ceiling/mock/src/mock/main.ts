/**
 * Mock host page: one `render(element, source, { view })` call (renderer-api §1, browser §4.2
 * embedded mode: the host page controls the toolbar, so the page shows the view alone). The
 * source is the Tavola file, embedded as bytes by the build. No request is made (browser §4.5).
 */
import { hasMagicBytes } from "@tavola/assets";
import { parse } from "@tavola/core";
import type { Node, Root } from "@tavola/schemas";
import { isRasterAsset } from "../doc/build-link.ts";
import { readChildren, readText } from "../doc/read-node.ts";
import { buildContext, findFields, renderDocument } from "../doc/render-document.ts";
import { isWithinPixelLimit } from "../doc/read-image-size.ts";
import { buildTable, type Table } from "./data.ts";
import { renderDeck } from "./deck.ts";
import type { RichContext } from "./rich.ts";
import { applyCss, resolveTheme } from "./theme.ts";
import { applyExpressiveCss } from "./expressive.ts";

interface Embedded {
  source: string; // base64 of the file bytes
  view: "doc" | "deck";
  tier: "T1" | "T2" | "X1" | "X2";
  /** T2 only: dotted blocks that stand in for an author's extension block (FR-008, README). */
  inject: { op: "after" | "replace"; target: { kind: string; value: string }; name: string; params: Record<string, unknown> }[];
}

const embedded = JSON.parse(document.getElementById("tav-input")?.textContent ?? "{}") as Embedded;
const bytes = Uint8Array.from(atob(embedded.source), (c) => c.charCodeAt(0));
const { tree, diagnostics, assetBytes } = parse(bytes, { fileName: "doc.tavola.md" }) as unknown as { tree: Root; diagnostics: unknown[]; assetBytes: Map<string, Uint8Array> };
const fields = findFields(tree);

/** T2: insert each mocked extension block where the need sits. */
function matches(node: Node, target: { kind: string; value: string }): boolean {
  if (target.kind === "richBlock") return node.type === "richBlock" && readText(node, "id") === target.value;
  if (target.kind === "heading") return node.type === "heading" && readText(node, "id") === target.value;
  if (target.kind === "code") return node.type === "code" && readText(node, "lang") === target.value;
  return false;
}
function inject(parent: Node): void {
  const children = readChildren(parent);
  for (let i = 0; i < children.length; i++) {
    const child = children[i]!;
    for (const op of embedded.inject ?? []) {
      if (!matches(child, op.target)) continue;
      // The same data as the file: a replaced code block gives its text as the body's `tex`.
      const params = child.type === "code" && op.params.tex === undefined ? { ...op.params, tex: readText(child, "value") ?? "" } : op.params;
      const block = { type: "richBlock", name: op.name, kind: "mapping", status: "ok", id: String(op.params.id ?? ""), params } as unknown as Node;
      if (op.op === "replace") children[i] = block;
      else children.splice(i + 1, 0, block);
      i++;
    }
    inject(child);
  }
}
if (embedded.tier === "T2") inject(tree);

// components §3: datasets resolve to typed tables, shared by id (CMP-10).
const datasets = new Map<string, Table>();
const collect = (node: Node): void => {
  if (node.type === "richBlock" && readText(node, "name") === "dataset" && readText(node, "status") === "ok") {
    const p = Reflect.get(node, "params") as Record<string, unknown>;
    datasets.set(String(p.id), buildTable(p, String(p.id), String(p.title ?? "")));
  }
  for (const c of readChildren(node)) collect(c);
};
collect(tree);

// Images that pass the checks of the parse Worker get a blob: URL (security §4, as on main).
const imageUrls = new Map<string, string>();
for (const asset of tree.assets ?? []) {
  const data = assetBytes.get(asset.path);
  if (data === undefined || !isRasterAsset(asset.mediaType, asset.status)) continue;
  if (!hasMagicBytes(asset.mediaType, data) || !isWithinPixelLimit(asset.mediaType, data)) continue;
  imageUrls.set(asset.path, URL.createObjectURL(new Blob([new Uint8Array(data)], { type: asset.mediaType })));
}

// themes-and-pdf §3: resolve the front matter theme; §4: write its tokens through the CSSOM.
const theme = resolveTheme(fields.theme, assetBytes);
applyCss(theme, document.documentElement);
// EXP-23 exploratory items 1 to 5: the new tokens, written through the CSSOM like the others.
if (EXP_X) applyExpressiveCss(theme, document.documentElement);
const lang = typeof fields.lang === "string" ? fields.lang : "en";
document.documentElement.lang = lang;

const view = document.createElement("main");
view.className = "tav-view";
document.body.append(view);

let destroy: (() => void) | undefined;
let mode: "doc" | "deck" = embedded.view;

async function draw(): Promise<void> {
  destroy?.();
  document.documentElement.dataset.ready = "false";
  // EXP-23 exploratory item 1: the shipped fonts load before layout, so deck text fits in its own font.
  if (EXP_X) await Promise.all([...document.fonts].map((f) => f.load().catch(() => undefined)));
  // §4: the page follows prefers-color-scheme; charts and diagrams draw again after a change.
  const scheme = theme.dark !== undefined && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const rich: RichContext = { theme, scheme, lang, view: mode, tier: embedded.tier, datasets, jobs: [], notes: [] };
  document.documentElement.dataset.view = mode;
  if (mode === "deck") {
    const context = buildContext(tree, imageUrls, rich);
    const deck = renderDeck(view, tree, fields, context, () => {
      mode = "doc";
      void draw();
    });
    destroy = deck.destroy;
  } else {
    const shown = renderDocument(view, { tree, imageUrls, rich });
    destroy = shown.destroy;
    document.title = shown.title;
  }
  if (typeof fields.title === "string") document.title = fields.title;
  await new Promise((r) => requestAnimationFrame(r));
  // components §6: a set number of blocks draw at the same time; the mock draws them in order.
  for (const job of rich.jobs) await job();
  await document.fonts.ready;
  document.documentElement.dataset.ready = "true";
  (window as unknown as { tavMock: unknown }).tavMock = { theme: { name: theme.name, source: theme.source, errors: theme.errors }, diagnostics };
}

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => void draw());
void draw();
