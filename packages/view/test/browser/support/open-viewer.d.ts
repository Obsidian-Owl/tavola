import { type Page } from "@playwright/test";
/** The built standalone viewer (FR-009). `mise run build:viewer` writes it. */
export declare const VIEWER_PATH: string;
export declare const FIXTURES: string;
export declare const EXAMPLE_PATH: string;
/** One file to open: a name and its bytes. */
export interface ViewerFile {
  name: string;
  bytes: Buffer;
}
/** Read a fixture file by its name. */
export declare function readFixture(name: string): ViewerFile;
/** Open the built viewer. Each request that leaves the `file:` URL fails the test. */
export declare function openViewer(page: Page): Promise<string[]>;
/** Pick a file with the file picker, as a reader does. */
export declare function pickFile(page: Page, file: ViewerFile): Promise<void>;
/** Drop a file on the page, as a reader drags it from a file manager. */
export declare function dropFile(page: Page, file: ViewerFile): Promise<void>;
/** Wait until the doc view shows a file. */
export declare function waitForDocument(page: Page): Promise<void>;
/** Pick a file and wait for its doc view. */
export declare function showFile(page: Page, file: ViewerFile): Promise<void>;
/** A Tavola file with an asset section, built at run time so each SHA-256 matches its bytes. */
export declare function buildAssetFile(
  body: string,
  assets: {
    path: string;
    mediaType: string;
    bytes: Buffer;
  }[],
): ViewerFile;
/** The front matter that each Tavola fixture needs. */
export declare function buildFrontMatter(title: string): string;
