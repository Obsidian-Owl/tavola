/**
 * The standalone viewer page (browser §4.5). It opens a picked or dropped file, parses it in a
 * Worker with the parse time limit (U76), and shows the doc view. It never makes a request.
 */
import type { Diagnostic, Root } from "@tavola/schemas";
import { isRasterAsset } from "../doc/build-link.ts";
import { makeElement } from "../doc/read-node.ts";
import { type RenderedDocument, renderDocument } from "../doc/render-document.ts";
import { startWorker } from "../frames/trusted-types.ts";
import type { CompiledTheme } from "../theme/compile-theme.ts";
import { applyTheme, schemeSwitch } from "./apply-theme.ts";

/** The parse Worker bundle. The viewer build defines it. */
declare const TAVOLA_WORKER_SOURCE: string;
/** The chart frame bundle of `chart.js`. The viewer build defines it. */
// One name for each bundle, so the build writes its text once.
const WORKER_BUNDLE: string = TAVOLA_WORKER_SOURCE;
// The build puts the `chart.js` frame bundle in a data block after the viewer script.
/** The frame bundle of the data block, or none when the page lacks it. */
const CHART_BUNDLE: string | undefined =
  document.querySelector("#tavola-chart-js")?.textContent || undefined;
/** The compiled built-in `tavola` theme, for the page before a file opens. The build defines it. */
declare const TAVOLA_DEFAULT_THEME: CompiledTheme;

/** The parse time limit of pins §10. */
const PARSE_TIME_LIMIT = 2_000;
const TIMEOUT_MESSAGE = "This file took too long to read, so the viewer stopped.";

interface ParseReply {
  tree: Root;
  diagnostics: Diagnostic[];
  /** The bytes of each image that passed the checks of the parse Worker, by its path. */
  assets: [string, Uint8Array][];
  /** The theme that the parse Worker picked and compiled (feature 031 FR-006). */
  theme: {
    compiled: CompiledTheme;
    fallback?: { rule: string; message: string };
  };
}

const toolbar = makeElement("header", "tav-toolbar");
const fileName = makeElement("span", "tav-file-name");
const opener = makeElement("label", "tav-open", "Open a file");
const input = makeElement("input");
input.type = "file";
input.accept = ".md,text/markdown";
opener.append(input);
toolbar.append(makeElement("span", "tav-brand", "Tavola"), fileName, schemeSwitch, opener);
applyTheme(TAVOLA_DEFAULT_THEME);
const status = makeElement("p", "tav-status");
status.role = "status";
const view = makeElement("main", "tav-view");
const empty = makeElement("div", "tav-empty");
empty.append(
  makeElement("h1", undefined, "Open a Tavola file"),
  makeElement(
    "p",
    undefined,
    "Drop a .tavola.md file anywhere on this page, or use Open a file. The file stays on this device.",
  ),
);
view.append(empty);
document.body.append(toolbar, status, view);

let worker = startWorker(WORKER_BUNDLE);
let shown: RenderedDocument | undefined;
let imageUrls: string[] = [];
let pending: { reject: (reason: Error) => void } | undefined;

/** End the Worker and start a fresh one, so the next file does not wait for a slow parse. */
function restartWorker(): void {
  worker.terminate();
  worker = startWorker(WORKER_BUNDLE);
}

/** Parse bytes in the Worker. The promise fails at the parse time limit (FR-010). */
function parseInWorker(bytes: Uint8Array, name: string): Promise<ParseReply> {
  if (pending !== undefined) {
    pending.reject(new Error("replaced"));
    restartWorker();
  }
  return new Promise((resolve, reject) => {
    const finish = (): void => {
      clearTimeout(timer);
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      pending = undefined;
    };
    const onMessage = (event: MessageEvent<ParseReply>): void => {
      finish();
      resolve(event.data);
    };
    const onError = (): void => {
      finish();
      restartWorker();
      reject(new Error("The viewer could not read this file."));
    };
    const timer = setTimeout(() => {
      finish();
      restartWorker();
      reject(new Error(TIMEOUT_MESSAGE));
    }, PARSE_TIME_LIMIT);
    pending = {
      reject: (reason) => {
        finish();
        reject(reason);
      },
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ bytes, fileName: name }, [bytes.buffer]);
  });
}

/** A `blob:` URL for each image that the parse Worker checked (FR-008, security §4). */
function makeImageUrls(reply: ParseReply): Map<string, string> {
  const bytesByPath = new Map(reply.assets);
  const urls = new Map<string, string>();
  for (const asset of reply.tree.assets ?? []) {
    const bytes = bytesByPath.get(asset.path);
    if (bytes === undefined || !isRasterAsset(asset.mediaType, asset.status)) continue;
    urls.set(
      asset.path,
      URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: asset.mediaType })),
    );
  }
  return urls;
}

function clearDocument(): void {
  shown?.destroy();
  shown = undefined;
  for (const url of imageUrls) URL.revokeObjectURL(url);
  imageUrls = [];
}

/** The file limit of pins §10. */
const FILE_LIMIT = 32 * 1024 * 1024;

/** Clear the view and show why the file could not be shown. */
function showFailure(error: unknown): void {
  clearDocument();
  view.replaceChildren();
  status.textContent = error instanceof Error ? error.message : String(error);
}

/** The status line for a shown file: a limit that cut it, and a theme that was not used. */
function describeReply(reply: ParseReply): string {
  const limit = reply.diagnostics.find((diagnostic) => diagnostic.rule === "limit.exceeded");
  const { fallback } = reply.theme;
  const themeNote =
    fallback === undefined
      ? undefined
      : `The page uses the built-in \`tavola\` theme because of \`${fallback.rule}\`. ${fallback.message}`;
  return [limit?.message, themeNote].filter((part) => part !== undefined).join(" ");
}

/** The number of the latest file the reader opened. An older read that ends later is dropped. */
let latestOpen = 0;

async function openFile(file: File): Promise<void> {
  latestOpen += 1;
  const openNumber = latestOpen;
  fileName.textContent = file.name;
  // The file limit of pins §10, checked before the read so a huge file is never held in memory.
  if (file.size > FILE_LIMIT) {
    showFailure(new Error("The file is over 32 MiB, so the viewer does not open it."));
    return;
  }
  status.textContent = `Reading ${file.name}…`;
  let reply: ParseReply;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (openNumber !== latestOpen) return;
    reply = await parseInWorker(bytes, file.name);
    if (openNumber !== latestOpen) return;
  } catch (error) {
    if (openNumber !== latestOpen) return;
    if (error instanceof Error && error.message === "replaced") return;
    showFailure(error);
    return;
  }
  clearDocument();
  applyTheme(reply.theme.compiled);
  const urls = makeImageUrls(reply);
  imageUrls = [...urls.values()];
  try {
    shown = renderDocument(view, {
      tree: reply.tree,
      imageUrls: urls,
      ...(CHART_BUNDLE === undefined ? {} : { chartBundle: CHART_BUNDLE }),
      chartThemes: reply.theme.compiled.vegaLite,
      titleBand: "--tav-color-title-band" in reply.theme.compiled.properties,
    });
  } catch (error) {
    showFailure(error);
    return;
  }
  document.title = shown.title === "" ? `${file.name} · Tavola` : `${shown.title} · Tavola`;
  status.textContent = describeReply(reply);
  window.scrollTo(0, 0);
}

input.addEventListener("change", () => {
  const file = input.files?.[0];
  input.value = "";
  if (file !== undefined) void openFile(file);
});
document.addEventListener("dragover", (event) => {
  event.preventDefault();
  if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "copy";
});
document.addEventListener("drop", (event) => {
  event.preventDefault();
  const file = event.dataTransfer?.files[0];
  if (file !== undefined) void openFile(file);
});
