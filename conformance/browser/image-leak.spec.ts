/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import {
  buildAssetFile,
  buildFrontMatter,
  openViewer,
  showFile,
  type ViewerFile,
} from "../../packages/view/test/browser/support/open-viewer.ts";
import { buildLaunchArguments, findCanaryNames } from "./support/net-log.ts";

test.describe.configure({ timeout: 120_000 });

// A CRC-32 for PNG chunks (ISO 3309).
function computeChecksum(bytes: Buffer): number {
  let checksum = 0xffffffff;
  for (const byte of bytes) {
    checksum ^= byte;
    for (let bit = 0; bit < 8; bit++)
      checksum = checksum & 1 ? (checksum >>> 1) ^ 0xedb88320 : checksum >>> 1;
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function buildChunk(type: string, content: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(content.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), content]);
  const trailer = Buffer.alloc(4);
  trailer.writeUInt32BE(computeChecksum(body));
  return Buffer.concat([length, body, trailer]);
}

/** A 2 by 2 opaque red PNG. */
function buildPng(): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, 255, 0, 0, 255, 0, 0]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    buildChunk("IHDR", header),
    buildChunk("IDAT", deflateSync(Buffer.concat([row, row]))),
    buildChunk("IEND", Buffer.alloc(0)),
  ]);
}

// SVG that loads an image, a font and a style sheet from canary names when anything renders it (LC17).
const HOSTILE_SVG = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="10" height="10">` +
    `<style>@import url("https://lc17-import.canary.test/a.css"); @font-face { font-family: x; src: url("https://lc17-font.canary.test/f.woff"); } text { font-family: x; }</style>` +
    `<image href="https://lc17-href.canary.test/i.png" xlink:href="https://lc17-xlink.canary.test/i.png" width="10" height="10"/>` +
    `<text y="9">x</text></svg>`,
);

function buildFiles(png: Buffer): ViewerFile[] {
  const front = buildFrontMatter("Images");
  return [
    buildAssetFile(`${front}\n# Images\n\n![A red square](assets/red.png)\n`, [
      { path: "assets/red.png", mediaType: "image/png", bytes: png },
    ]),
    buildAssetFile(`${front}\n# Images\n\n![An SVG asset](assets/logo.svg)\n`, [
      { path: "assets/logo.svg", mediaType: "image/svg+xml", bytes: HOSTILE_SVG },
    ]),
    buildAssetFile(`${front}\n# Images\n\n![SVG bytes declared as PNG](assets/fake.png)\n`, [
      { path: "assets/fake.png", mediaType: "image/png", bytes: HOSTILE_SVG },
    ]),
  ];
}

test("028/S-011 only checked raster bytes get a blob URL, and no image reaches the network (LC17, LC18)", async ({
  playwright,
}, testInfo) => {
  const png = buildPng();
  mkdirSync(testInfo.outputDir, { recursive: true });
  const netLogPath = join(testInfo.outputDir, "image-leak.netlog.json");
  const browser = await playwright.chromium.launch({ args: buildLaunchArguments(netLogPath) });
  const made: { type: string; size: number }[][] = [];
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    // Record each object URL that the page makes: its media type and size.
    await page.addInitScript(() => {
      const record: { type: string; size: number }[] = [];
      Reflect.set(window, "objectUrls", record);
      const original = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (object: Blob | MediaSource) => {
        if (object instanceof Blob) record.push({ type: object.type, size: object.size });
        return original(object);
      };
    });
    await openViewer(page);
    const [pngFile, svgFile, fakeFile] = buildFiles(png);
    if (pngFile === undefined || svgFile === undefined || fakeFile === undefined)
      throw new Error("three files");
    // The PNG shows from a blob URL, as its checked bytes.
    await showFile(page, pngFile);
    const image = page.getByRole("img", { name: "A red square" });
    await expect(image).toBeVisible();
    expect(await image.getAttribute("src")).toMatch(/^blob:/);
    expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(2);
    // LC18: the reader opens the image on its own, as from the context menu or a drag.
    const source = (await image.getAttribute("src")) ?? "";
    const alone = await context.newPage();
    const response = await alone.goto(source);
    expect(response?.headers()["content-type"]).toBe("image/png");
    expect(await alone.evaluate(() => document.contentType)).toBe("image/png");
    expect(await alone.locator("script").count()).toBe(0);
    await alone.close();
    made.push(await page.evaluate(() => Reflect.get(window, "objectUrls")));
    // LC17: neither SVG gets a URL or an image, and its alt text shows.
    for (const [file, alt] of [
      [svgFile, "An SVG asset"],
      [fakeFile, "SVG bytes declared as PNG"],
    ] as const) {
      await page.evaluate(() => {
        const record: unknown = Reflect.get(window, "objectUrls");
        if (Array.isArray(record)) record.splice(0);
      });
      await showFile(page, file);
      await expect(page.locator("article.tav-doc img")).toHaveCount(0);
      await expect(page.locator("article.tav-doc")).toContainText(alt);
      made.push(await page.evaluate(() => Reflect.get(window, "objectUrls")));
    }
    await page.screenshot({ path: testInfo.outputPath("028-S-011.png") });
    await context.close();
  } finally {
    await browser.close();
  }
  const imageUrls = made.map((urls) =>
    urls.filter(
      (url) =>
        url.type.startsWith("image/") ||
        url.type.includes("svg") ||
        url.type.includes("xml") ||
        url.type.includes("html"),
    ),
  );
  expect(imageUrls).toEqual([[{ type: "image/png", size: png.length }], [], []]);
  expect(made.flat().every((url) => url.size !== HOSTILE_SVG.length)).toBe(true);
  expect(findCanaryNames(netLogPath)).toEqual([]);
});
