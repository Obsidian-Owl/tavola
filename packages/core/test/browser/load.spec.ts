import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build } from "esbuild";

// A reserved origin that never resolves (RFC 6761). Each request is answered here, so the test opens no socket.
const ORIGIN = "https://tavola.invalid";
const DIST_DIR = join(import.meta.dirname, "../../dist");
const PAGE = `<!doctype html><script type="module">
import * as core from "${ORIGIN}/index.js";
document.body.textContent = core.parse(new TextEncoder().encode("# Hi"), {}).tree.children[0].type;
window.coreLoaded = true;
</script>`;

test("004/S-003 Chromium imports the built @tavola/core with no error", async ({ page }) => {
  const entry = join(DIST_DIR, "index.js");
  expect(existsSync(entry), "packages/core/dist/index.js is missing: run mise run types").toBe(
    true,
  );
  // The default export conditions: the browser export of a micromark helper sets innerHTML (O43).
  const output = await build({
    entryPoints: [entry],
    bundle: true,
    format: "esm",
    platform: "neutral",
    write: false,
  });
  const bundle = output.outputFiles[0]?.text ?? "";
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url === `${ORIGIN}/`) return route.fulfill({ contentType: "text/html", body: PAGE });
    if (url === `${ORIGIN}/index.js`)
      return route.fulfill({ contentType: "text/javascript", body: bundle });
    return route.abort();
  });
  await page.goto(`${ORIGIN}/`);
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "coreLoaded"))).toBe(true);
  await expect(page.locator("body")).toHaveText("heading");
  await page.screenshot({ path: test.info().outputPath("004-S-003.png") });
  expect(errors).toEqual([]);
});
