import { BOOT_SCRIPT } from "./boot.ts";

/** The two frames of browser §1. */
export type FrameKind = "diagram" | "scene";

const builtPages = new Set<string>();

async function getScriptHash(script: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  return `sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`;
}

/** Build the frame page of one frame kind: the charset, then the frame CSP of browser §5.1, then the boot script. */
export async function buildFramePage(kind: FrameKind): Promise<string> {
  const hash = await getScriptHash(BOOT_SCRIPT);
  const scriptSource = kind === "scene" ? `'${hash}' 'wasm-unsafe-eval'` : `'${hash}'`;
  const policy = [
    "default-src 'none'",
    `script-src ${scriptSource}`,
    "style-src 'unsafe-inline'",
    "img-src data:",
    "font-src data:",
    "worker-src blob:",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  const page = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script>${BOOT_SCRIPT}</script>`;
  builtPages.add(page);
  return page;
}

/** True for a page that `buildFramePage` made. The Trusted Types policy accepts no other HTML. */
export function isBuiltFramePage(html: string): boolean {
  return builtPages.has(html);
}
