// FR-002: a tool hides a comment when its visible text and accessible names hold no probe.
// Throw-away harness for SL-06: this branch never merges.
import { globSync } from "node:fs";
import { chromium, type Browser } from "playwright-core";
import type { Probe } from "./samples.ts";

export interface Visibility {
  visibleText: string;
  shownProbes: string[];
  escapedLines: string[];
}

export async function openBrowser(): Promise<Browser> {
  const executablePath = globSync("/opt/pw-browsers/chromium-*/chrome-linux64/chrome")[0];
  return chromium.launch({ executablePath });
}

export async function findVisibleComments(browser: Browser, html: string, probes: Probe[]): Promise<Visibility> {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html><body>${html}</body></html>`);
  const visibleText = await page.locator("body").innerText();
  const ariaText = await page.locator("body").ariaSnapshot();
  await page.close();
  const shown = probes.filter((probe) => probe.pattern.test(visibleText) || probe.pattern.test(ariaText));
  const escapedLines = visibleText.split("\n").filter((line) => line.includes("<!--") || line.includes("-->"));
  return { visibleText, shownProbes: shown.map((probe) => probe.text), escapedLines };
}
