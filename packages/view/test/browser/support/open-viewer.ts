import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, type Page } from "@playwright/test";

/** The built standalone viewer (FR-009). `mise run build:viewer` writes it. */
export const VIEWER_PATH: string = join(import.meta.dirname, "../../../dist/tavola-viewer.html");
export const FIXTURES: string = join(import.meta.dirname, "../fixtures");
export const EXAMPLE_PATH: string = join(
  import.meta.dirname,
  "../../../../../docs/architecture/examples/quarterly-review.tavola.md",
);

/** One file to open: a name and its bytes. */
export interface ViewerFile {
  name: string;
  bytes: Buffer;
}

/**
 * Read a fixture file by its name. Each fixture ends in `.txt` on disk, so the docs check skips it,
 * and the viewer gets the name without `.txt`.
 */
export function readFixture(name: string): ViewerFile {
  return { name, bytes: readFileSync(join(FIXTURES, `${name}.txt`)) };
}

/** Open the built viewer. Each request that leaves the `file:` URL fails the test. */
export async function openViewer(page: Page): Promise<string[]> {
  if (!existsSync(VIEWER_PATH))
    throw new Error(`No viewer at ${VIEWER_PATH}: run mise run build:viewer`);
  const requests: string[] = [];
  const viewerUrl = pathToFileURL(VIEWER_PATH).href;
  page.on("request", (request) => {
    const url = request.url();
    if (url !== viewerUrl && !url.startsWith("blob:") && !url.startsWith("data:"))
      requests.push(url);
  });
  await page.goto(viewerUrl);
  return requests;
}

/** Pick a file with the file picker, as a reader does. */
export async function pickFile(page: Page, file: ViewerFile): Promise<void> {
  await page.getByLabel("Open a file").setInputFiles({
    name: file.name,
    mimeType: "text/markdown",
    buffer: file.bytes,
  });
}

/** Drop a file on the page, as a reader drags it from a file manager. */
export async function dropFile(page: Page, file: ViewerFile): Promise<void> {
  await page.evaluate(
    ({ name, base64 }) => {
      const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
      const transfer = new DataTransfer();
      transfer.items.add(new File([bytes], name, { type: "text/markdown" }));
      for (const type of ["dragenter", "dragover", "drop"]) {
        document.body.dispatchEvent(
          new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer }),
        );
      }
    },
    { name: file.name, base64: file.bytes.toString("base64") },
  );
}

/** Wait until the doc view shows a file. */
export async function waitForDocument(page: Page): Promise<void> {
  await expect(page.locator("article.tav-doc")).toBeVisible();
}

/** Pick a file and wait for its doc view. */
export async function showFile(page: Page, file: ViewerFile): Promise<void> {
  await pickFile(page, file);
  await waitForDocument(page);
}

/** A Tavola file with an asset section, built at run time so each SHA-256 matches its bytes. */
export function buildAssetFile(
  body: string,
  assets: { path: string; mediaType: string; bytes: Buffer }[],
): ViewerFile {
  const entries = assets
    .toSorted((left, right) => left.path.localeCompare(right.path))
    .map((asset) => {
      const hash = createHash("sha256").update(asset.bytes).digest("hex");
      const lines = asset.bytes.toString("base64").match(/.{1,64}/g) ?? [];
      return [
        `asset ${asset.path} ${asset.mediaType} ${asset.bytes.length} sha256:${hash}`,
        ...lines,
      ].join("\n");
    });
  const text = `${body}\n<!-- tavola-assets\n${entries.join("\n")}\n-->\n`;
  return { name: "assets.tavola.md", bytes: Buffer.from(text) };
}

/** The front matter that each Tavola fixture needs. */
export function buildFrontMatter(title: string): string {
  return `---\ntavola: "1.0"\ntitle: ${title}\ndescription: A test file for the doc view.\ndate: 2026-12-28\n---\n`;
}
