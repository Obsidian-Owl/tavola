import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { BOOT_SCRIPT } from "../../src/frames/boot.ts";
import {
  buildFrontMatter,
  openViewer,
  pickFile,
  readFixture,
  VIEWER_PATH,
  waitForDocument,
} from "./support/open-viewer.ts";

function hashOf(text: string): string {
  return `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
}

// The text between the open and close tag of each element named `tag`.
function readInline(html: string, tag: string): string[] {
  return [...html.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g"))].map(
    (match) => match[1] ?? "",
  );
}

test("028/S-009 the viewer CSP is the standalone policy, with hashes of its inline script, style and frame boot script", async ({
  page,
}) => {
  const html = readFileSync(VIEWER_PATH, "utf8");
  const scripts = readInline(html, "script");
  const styles = readInline(html, "style");
  // The viewer script, then the `chart.js` data block, which the page never runs.
  expect(scripts).toHaveLength(2);
  expect(html).toContain('<script type="text/plain" id="tavola-chart-js">');
  expect(styles).toHaveLength(1);
  const expected = [
    "default-src 'none'",
    // A srcdoc frame inherits the viewer policy, so it allows the frame boot script too (browser §5.1).
    `script-src ${hashOf(scripts[0] ?? "")} ${hashOf(BOOT_SCRIPT)} 'wasm-unsafe-eval'`,
    `style-src ${hashOf(styles[0] ?? "")}`,
    "img-src blob: data:",
    "font-src data:",
    "worker-src blob:",
    "frame-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types tavola-frame",
  ].join("; ");
  expect(html.startsWith('<!doctype html>\n<html lang="en"><head><meta charset="utf-8">')).toBe(
    true,
  );
  // Only the head counts: the viewer script holds the frame page text, with the frame policy of browser §5.1.
  const head = html.slice(0, html.indexOf("<script"));
  const policies = [
    ...head.matchAll(/http-equiv="Content-Security-Policy" content="([^"]*)"/g),
  ].map((match) => match[1]);
  expect(policies).toEqual([expected]);
  expect(head).not.toContain("unsafe-inline");
  expect(head).not.toContain(" 'unsafe-eval'");
  // The browser enforces it: no violation on load and use, and each HTML sink throws (O40).
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) violations.push(message.text());
  });
  await openViewer(page);
  await pickFile(page, readFixture("nodes.tavola.md"));
  await waitForDocument(page);
  expect(violations).toEqual([]);
  const sinks = await page.evaluate(() => {
    const results: string[] = [];
    const attempts: Array<[string, () => void]> = [
      [
        "innerHTML",
        () => {
          document.body.innerHTML = "<b>x</b>";
        },
      ],
      [
        "insertAdjacentHTML",
        () => {
          document.body.insertAdjacentHTML("beforeend", "<b>x</b>");
        },
      ],
      [
        "script.text",
        () => {
          document.createElement("script").text = "1";
        },
      ],
      [
        "script.src",
        () => {
          document.createElement("script").src = "data:,1";
        },
      ],
      [
        "Worker",
        () => {
          const worker = new Worker("data:text/javascript,1");
          worker.terminate();
        },
      ],
      [
        "srcdoc",
        () => {
          document.createElement("iframe").srcdoc = "<p>x</p>";
        },
      ],
    ];
    for (const [name, attempt] of attempts) {
      try {
        attempt();
        results.push(`${name}: allowed`);
      } catch (error) {
        results.push(`${name}: ${error instanceof TypeError ? "TypeError" : String(error)}`);
      }
    }
    return results;
  });
  expect(sinks).toEqual([
    "innerHTML: TypeError",
    "insertAdjacentHTML: TypeError",
    "script.text: TypeError",
    "script.src: TypeError",
    "Worker: TypeError",
    "srcdoc: TypeError",
  ]);
  await page.screenshot({ path: test.info().outputPath("028-S-009.png") });
});

test("028/S-010 a slow file stops at the parse time limit, the page stays live, and a good file then shows", async ({
  page,
}) => {
  await openViewer(page);
  // Keep the longest gap between timer ticks while the slow file parses.
  await page.evaluate(() => {
    const state = { last: performance.now(), longest: 0 };
    Reflect.set(window, "tickState", state);
    setInterval(() => {
      const now = performance.now();
      state.longest = Math.max(state.longest, now - state.last);
      state.last = now;
    }, 20);
  });
  // An O46 input: 16,000 `*` pairs take micromark about 20 s.
  const slow = `${buildFrontMatter("Slow")}\n${"*a".repeat(16_000)}${"a*".repeat(16_000)}\n`;
  const started = Date.now();
  await pickFile(page, { name: "slow.tavola.md", bytes: Buffer.from(slow) });
  const status = page.getByRole("status");
  await expect(status).toHaveText("This file took too long to read, so the viewer stopped.", {
    timeout: 3_000,
  });
  const elapsed = Date.now() - started;
  expect(elapsed).toBeGreaterThanOrEqual(1_900);
  expect(elapsed).toBeLessThan(3_000);
  await expect(page.locator("article.tav-doc")).toHaveCount(0);
  const longest = await page.evaluate((): number => {
    const state: unknown = Reflect.get(window, "tickState");
    return typeof state === "object" && state !== null && "longest" in state
      ? Number(state.longest)
      : Number.POSITIVE_INFINITY;
  });
  expect(longest).toBeLessThan(200);
  await pickFile(page, readFixture("sort.tavola.md"));
  await waitForDocument(page);
  await expect(page.locator("article.tav-doc h1")).toHaveText("Sort");
  await page.screenshot({ path: test.info().outputPath("028-S-010.png") });
});
