import { existsSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { expect, test } from "@playwright/test";

// A reserved origin that never resolves (RFC 6761). Each request is answered here, so the test opens no socket.
const ORIGIN = "https://tavola.invalid";
const DIST_DIR = join(import.meta.dirname, "../../dist");
const PAGE = `<!doctype html><script type="module">
import * as core from "${ORIGIN}/index.js";
document.body.textContent = "@tavola/core loaded: " + Object.keys(core).length + " exports";
window.coreLoaded = true;
</script>`;

test("004/S-003 Chromium imports the built @tavola/core with no error", async ({ page }) => {
  const entry = join(DIST_DIR, "index.js");
  expect(existsSync(entry), "packages/core/dist/index.js is missing: run mise run types").toBe(
    true,
  );
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url === `${ORIGIN}/`) return route.fulfill({ contentType: "text/html", body: PAGE });
    // Each module of the build, such as `yaml/index.js`, comes from dist/. Nothing outside it.
    const file = join(DIST_DIR, normalize(url.slice(ORIGIN.length)));
    if (url.endsWith(".js") && file.startsWith(`${DIST_DIR}/`) && existsSync(file)) {
      return route.fulfill({ contentType: "text/javascript", body: readFileSync(file) });
    }
    return route.abort();
  });
  await page.goto(`${ORIGIN}/`);
  await expect.poll(() => page.evaluate(() => Reflect.get(window, "coreLoaded"))).toBe(true);
  await page.screenshot({ path: test.info().outputPath("004-S-003.png") });
  expect(errors).toEqual([]);
});
