/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { openViewer, readFixture, showFile, VIEWER_PATH } from "./support/open-viewer.ts";

/** The computed `rgb()` form of a 6-digit hex colour. */
function toComputedColour(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${red}, ${green}, ${blue})`;
}

async function readStyle(page: Page, selector: string, property: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
}

/** The WCAG 2.2 relative luminance of a computed `rgb()` colour. */
function luminance(computed: string): number {
  const channels = (computed.match(/\d+/g) ?? []).slice(0, 3).map((part) => Number(part) / 255);
  const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
    channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The WCAG 2.2 contrast ratio of two computed `rgb()` colours. */
function computeRatio(first: string, second: string): number {
  const [high, low] = [luminance(first), luminance(second)].toSorted((left, right) => right - left);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

/** Save a screenshot of the page in the test output (factory §5 rule 5). */
async function saveScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });
}

/** The focus colour of the built-in `tavola-contrast` theme in one context. */
function readFocusHex(context: "light" | "dark"): string {
  const file = join(import.meta.dirname, "../../src/theme/tavola-contrast.resolver.json");
  const theme = JSON.parse(readFileSync(file, "utf8"));
  return theme.modifiers.mode.contexts[context][0].color.focus.$value.hex;
}

const HEX = "#[0-9a-f]{6}";
const FONT = '(?:"[A-Za-z0-9 -]{1,64}"|[a-z-]+)';
/** The typed forms of FR-005: a colour or a pair, a font list, pixels, `ch` or a number. */
const TYPED_VALUE = new RegExp(
  `^(?:${HEX}|light-dark\\(${HEX}, ${HEX}\\)|${FONT}(?:, ${FONT})*|\\d+(?:\\.\\d+)?(?:px|ch)?)$`,
);

/** Every rule of the constructed sheets: its selector and the names of its properties. */
async function readThemeSheet(
  page: Page,
): Promise<{ selector: string; names: string[]; values: string[] }[]> {
  return page.evaluate(() =>
    document.adoptedStyleSheets.flatMap((sheet) =>
      [...sheet.cssRules].map((rule) => {
        const style = rule instanceof CSSStyleRule ? rule.style : undefined;
        const names = style === undefined ? [] : [...style];
        return {
          selector: rule instanceof CSSStyleRule ? rule.selectorText : rule.cssText,
          names,
          values: names.map((name) => style?.getPropertyValue(name).trim() ?? ""),
        };
      }),
    ),
  );
}

test("031/S-006 a theme asset sets colours, fonts and sizes, and the reader picks the scheme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const requests = await openViewer(page);
  await showFile(page, readFixture("theme-brand.tavola.md"));
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#fbfaf7"));
  expect(await readStyle(page, "article.tav-doc p:not(.tav-description)", "color")).toBe(
    toComputedColour("#1b1f24"),
  );
  expect(await readStyle(page, "body", "font-family")).toContain("Inter");
  expect(await readStyle(page, "article.tav-doc h2", "font-family")).toContain("Fraunces");
  expect(await readStyle(page, "html", "font-size")).toBe("19px");
  expect(await readStyle(page, "article.tav-doc pre", "border-top-left-radius")).toBe("4px");

  const scheme = page.getByRole("radiogroup", { name: "Colour scheme" });
  await scheme.getByRole("radio", { name: "Dark" }).check();
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#121417"));
  expect(await readStyle(page, "article.tav-doc p:not(.tav-description)", "color")).toBe(
    toComputedColour("#e7e9ec"),
  );
  await scheme.getByRole("radio", { name: "System" }).check();
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#fbfaf7"));
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#121417"));

  expect(await page.locator("[style]").count()).toBe(0);
  expect(requests).toEqual([]);
  await saveScreenshot(page, "031-S-006");
});

test("031/S-007 a theme that fails, or a name that no step finds, gives the built-in look", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  for (const [fixture, rule] of [
    ["theme-contrast-fail.tavola.md", "theme.contrast"],
    ["theme-unknown.tavola.md", "theme.unknown"],
  ] as const) {
    await showFile(page, readFixture(fixture));
    expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#ffffff"));
    expect(await readStyle(page, "article.tav-doc p:not(.tav-description)", "color")).toBe(
      toComputedColour("#1b1f24"),
    );
    await expect(page.getByRole("status")).toContainText(rule);
  }
  await saveScreenshot(page, "031-S-007");
});

test("031/S-008 a hostile theme puts no CSS of its own on the page", async ({ page }) => {
  await openViewer(page);
  await showFile(page, readFixture("theme-hostile-font.tavola.md"));
  await expect(page.locator("article.tav-doc")).toBeVisible();
  await expect(page.getByRole("status")).toContainText("theme.value");
  for (const fixture of ["theme-hostile-font.tavola.md", "theme-other-space.tavola.md"]) {
    await showFile(page, readFixture(fixture));
    const rules = await readThemeSheet(page);
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      expect(rule.selector).toBe(":root");
      for (const name of rule.names) expect(name).toMatch(/^--tav-[a-z0-9-]+$/);
      for (const value of rule.values) {
        expect(value).toMatch(TYPED_VALUE);
        expect(value).not.toMatch(/[;{}]|url\(/);
      }
    }
    const fonts = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--tav-font-heading"),
    );
    expect(fonts).not.toContain("}");
    expect(await page.locator("style").count()).toBe(1);
  }
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--tav-color-accent"),
  );
  // The `oklch` accent reaches the page as its checked `hex`, not from its components (O63).
  expect(accent.trim()).toBe("#2457c5");
  await saveScreenshot(page, "031-S-008");
});

test("031/S-009 a theme that names bundled fonts gets them, from data URLs", async ({ page }) => {
  await openViewer(page);
  await showFile(page, readFixture("theme-brand.tavola.md"));
  const faces = await page.evaluate(async () => {
    // No explicit load: the page text in the theme fonts loads the faces.
    await document.fonts.ready;
    const sources = [...document.styleSheets].flatMap((sheet) =>
      [...sheet.cssRules]
        .filter((rule) => rule instanceof CSSFontFaceRule)
        .map((rule) => rule.style.getPropertyValue("src")),
    );
    return {
      loaded: [...document.fonts]
        .filter((face) => face.status === "loaded")
        .map((face) => face.family.replaceAll('"', "")),
      sources,
    };
  });
  expect(faces.loaded).toEqual(expect.arrayContaining(["Fraunces", "Inter"]));
  expect(faces.sources.length).toBe(4);
  for (const source of faces.sources) expect(source).toMatch(/^url\("data:font\/woff2;base64,/);
  // Pins §8 budgets are gzip sizes.
  expect(gzipSync(readFileSync(VIEWER_PATH)).length).toBeLessThanOrEqual(1_250 * 1024);
  await saveScreenshot(page, "031-S-009");
});

test("031/S-010 the title band, display type, status roles and radius follow the theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  await showFile(page, readFixture("theme-brand.tavola.md"));
  const band = page.locator("header.tav-title-band");
  await expect(band).toBeVisible();
  await expect(band.locator("h1")).toHaveText("Note");
  await expect(band.locator(".tav-description")).toHaveText("A short note for the case.");
  await expect(band.locator("time")).toHaveAttribute("datetime", "2026-12-29");
  const image = await readStyle(page, "header.tav-title-band", "background-image");
  expect(image).toContain("linear-gradient");
  expect(image).toContain(toComputedColour("#0f1f33"));
  expect(image).toContain(toComputedColour("#1d4e89"));
  for (const part of ["h1", ".tav-description", "time"]) {
    expect(await readStyle(page, `header.tav-title-band ${part}`, "color")).toBe(
      toComputedColour("#ffffff"),
    );
  }
  // The display font differs from the heading font, so the H1 shows that it reads `font.display`.
  expect(await readStyle(page, "header.tav-title-band h1", "font-family")).toContain(
    "Source Serif 4",
  );
  expect(await readStyle(page, "article.tav-doc h2", "font-family")).toContain("Fraunces");
  expect(await readStyle(page, "header.tav-title-band h1", "font-weight")).toBe("800");
  for (const [kind, hex] of [
    ["note", "#2457c5"],
    ["tip", "#1d7a4a"],
    ["important", "#7a3cc5"],
    ["warning", "#8a6100"],
    ["caution", "#b3261e"],
  ] as const) {
    expect(await readStyle(page, `.tav-alert-${kind}`, "border-left-color")).toBe(
      toComputedColour(hex),
    );
    expect(await readStyle(page, `.tav-alert-${kind}`, "border-top-right-radius")).toBe("4px");
  }
  await saveScreenshot(page, "031-S-010");
});

test("031/S-011 tavola-contrast reaches 7:1 for text and links, and 4.5:1 for focus", async ({
  page,
}) => {
  await openViewer(page);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await showFile(page, readFixture("theme-builtin-contrast.tavola.md"));
    const background = await readStyle(page, "body", "background-color");
    const text = await readStyle(page, "article.tav-doc p:not(.tav-description)", "color");
    const link = await readStyle(page, "article.tav-doc a", "color");
    // A keyboard focus: focus the link, then step back and forward with the Tab key.
    await page.locator("article.tav-doc a").first().focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    expect(await readStyle(page, "article.tav-doc a", "outline-style")).toBe("solid");
    const focus = await readStyle(page, "article.tav-doc a", "outline-color");
    expect(focus).toBe(toComputedColour(readFocusHex(colorScheme)));
    expect(computeRatio(text, background)).toBeGreaterThanOrEqual(7);
    expect(computeRatio(link, background)).toBeGreaterThanOrEqual(7);
    expect(computeRatio(focus, background)).toBeGreaterThanOrEqual(4.5);
    await saveScreenshot(page, `031-S-011-${colorScheme}`);
  }
});

test("031/S-012 print uses the light context of the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  await showFile(page, readFixture("theme-brand.tavola.md"));
  await page
    .getByRole("radiogroup", { name: "Colour scheme" })
    .getByRole("radio", { name: "Dark" })
    .check();
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#121417"));
  await page.emulateMedia({ media: "print" });
  expect(await readStyle(page, "body", "background-color")).toBe(toComputedColour("#fbfaf7"));
  expect(await readStyle(page, "article.tav-doc p:not(.tav-description)", "color")).toBe(
    toComputedColour("#1b1f24"),
  );
  await saveScreenshot(page, "031-S-012");
});
