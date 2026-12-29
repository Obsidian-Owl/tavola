import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import type { mountFrame } from "../../../packages/view/dist/index.js";

/** The three host page CSPs of the leak matrix (browser §8). */
export type HostCsp = "none" | "lax" | "strict";

// A reserved origin that never resolves (RFC 6761). The test answers each of its requests.
const HOST_ORIGIN = "https://host.invalid";
const VIEW_DIST = join(import.meta.dirname, "../../../packages/view/dist");

// The host page script: it exposes the view to the test, keeps the longest gap between timer ticks and counts broadcasts from frames.
// It imports the frames module, because the package index also imports other packages, which a page without a bundler cannot find.
const HOST_SCRIPT = `import { mountFrame } from "/view/frames/mount.js";
const host = { mountFrame, lastTick: performance.now(), longestGap: 0, broadcasts: 0, violations: [] };
setInterval(() => {
  const now = performance.now();
  host.longestGap = Math.max(host.longestGap, now - host.lastTick);
  host.lastTick = now;
}, 50);
new BroadcastChannel("tavola-canary").onmessage = () => { host.broadcasts += 1; };
document.addEventListener("securitypolicyviolation", (event) => {
  host.violations.push(event.violatedDirective + " " + event.blockedURI);
});
window.tavolaHost = host;
`;

/**
 * The SHA-256 source of the boot script of a frame page, in CSP form without quotes.
 * A frame page holds exactly one script, so the test cuts it out between the tags.
 */
export function getBootScriptHash(framePage: string): string {
  const open = "<script>";
  const start = framePage.indexOf(open);
  const end = framePage.lastIndexOf("</script>");
  if (start < 0 || end < start) throw new Error("The frame page has no boot script");
  const script = framePage.slice(start + open.length, end);
  return `sha256-${createHash("sha256").update(script).digest("base64")}`;
}

/** The host page policy for each case. "strict" holds the values of `tavola-csp.json` (browser §5.2). */
async function buildHostPolicy(csp: HostCsp): Promise<string | undefined> {
  if (csp === "none") return undefined;
  if (csp === "lax") return "default-src * data: blob: 'unsafe-inline' 'unsafe-eval'";
  // A dynamic import, so that a missing build fails the test with a message, not the test file.
  const { buildFramePage } = await import("../../../packages/view/dist/index.js");
  // Both frame kinds share one boot script, so one hash covers them.
  const bootHash = getBootScriptHash(await buildFramePage("diagram"));
  return [
    "default-src 'self'",
    `script-src 'self' '${bootHash}' 'wasm-unsafe-eval'`,
    "worker-src blob:",
    "img-src blob:",
    "frame-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types tavola-frame",
  ].join("; ");
}

/** Open the host page with one CSP case. Each request outside the host origin goes to the network. */
export async function openHostPage(page: Page, csp: HostCsp): Promise<void> {
  const entry = join(VIEW_DIST, "index.js");
  if (!existsSync(entry))
    throw new Error("packages/view/dist/index.js is missing: run mise run types");
  const policy = await buildHostPolicy(csp);
  await page.route(`${HOST_ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") {
      const headers: Record<string, string> =
        policy === undefined ? {} : { "content-security-policy": policy };
      const body = `<!doctype html><title>Host page</title><body><script type="module" src="/host.js"></script>`;
      return route.fulfill({ contentType: "text/html", headers, body });
    }
    if (path === "/host.js")
      return route.fulfill({ contentType: "text/javascript", body: HOST_SCRIPT });
    if (path.startsWith("/view/") && !path.includes("..")) {
      const file = join(VIEW_DIST, path.slice("/view/".length));
      if (existsSync(file))
        return route.fulfill({ contentType: "text/javascript", body: readFileSync(file) });
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto(`${HOST_ORIGIN}/`);
  await page.waitForFunction(() => Reflect.has(window, "tavolaHost"));
}

/** What the host page script exposes to the test, as `window.tavolaHost`. */
interface TavolaHost {
  mountFrame: typeof mountFrame;
  lastTick: number;
  longestGap: number;
  broadcasts: number;
  violations: string[];
}

declare global {
  interface Window {
    tavolaHost: TavolaHost;
  }
}
