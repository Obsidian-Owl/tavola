/**
 * EXP-23 exploratory rungs X1 and X2: the proposed theme additions of SL-22 options (items 1 to 6).
 * Nothing here runs in T1 or T2: every call site is behind `EXP_X`, which build.mjs defines as false
 * for the T tiers, so esbuild drops this module from their bundle.
 *
 * Item 1: the viewer ships one fixed font set (Inter, Source Serif 4, Fraunces, JetBrains Mono). The
 *         @font-face rules come from build.mjs; a theme only names fonts, as before.
 * Item 2: font.display, size.display (32 to 96 px), weight.heading and weight.display (number).
 * Item 3: roles color.title-band and color.title-band-text (4.5:1), optional color.title-band-end.
 * Item 4: roles color.positive, color.negative, color.caution (3:1 on background, 4.5:1 on surface).
 * Item 5: size.radius (0 to 16 px).
 * Item 6: a front matter key `cover` that names a raster asset, drawn in the title band.
 */
import type { BuildContext } from "../doc/build-context.ts";
import { contrast, cssFontList, type Theme, type Tokens } from "./theme.ts";

interface RawToken {
  type: string | undefined;
  value: unknown;
}

export interface Expressive {
  displayFont: string[];
  displaySize: number;
  headingWeight: number;
  displayWeight: number;
  radius: number;
}

/** EXP-23 exploratory item 2 and 5: defaults when a theme leaves a token out (viewer default). */
export const EXPRESSIVE_DEFAULTS: Omit<Expressive, "displayFont"> = { displaySize: 48, headingWeight: 700, displayWeight: 700, radius: 8 };

const FONT_NAME = /^[A-Za-z0-9 -]{1,64}$/;

function px(tokens: Map<string, RawToken>, path: string, fallback: number, range: [number, number], errors: string[]): number {
  const token = tokens.get(path);
  if (token === undefined) return fallback;
  const value = token.value as { value?: unknown; unit?: unknown };
  if (token.type !== "dimension" || value?.unit !== "px" || typeof value.value !== "number") {
    errors.push(`theme.value: ${path} is not a px dimension`);
    return fallback;
  }
  if (value.value < range[0] || value.value > range[1]) errors.push(`theme.value: ${path} is outside ${range[0]} to ${range[1]} px`);
  return value.value;
}

function weight(tokens: Map<string, RawToken>, path: string, fallback: number, errors: string[]): number {
  const token = tokens.get(path);
  if (token === undefined) return fallback;
  // EXP-23 exploratory item 2: a number weight, 100 to 900 (the CSS font-weight range the shipped fonts cover).
  if (token.type !== "number" || typeof token.value !== "number" || token.value < 100 || token.value > 900) {
    errors.push(`theme.value: ${path} is not a weight from 100 to 900`);
    return fallback;
  }
  return token.value;
}

/** Read the non-colour tokens of items 2 and 5 from the resolved light context. */
export function readExpressive(tokens: Map<string, RawToken>, heading: string[], errors: string[]): Expressive {
  let displayFont = heading;
  const font = tokens.get("font.display");
  if (font !== undefined) {
    const list = Array.isArray(font.value) ? font.value : [font.value];
    for (const name of list) if (typeof name !== "string" || !FONT_NAME.test(name)) errors.push("theme.value: font.display has a bad font name");
    displayFont = list.filter((name): name is string => typeof name === "string");
  }
  return {
    displayFont,
    displaySize: px(tokens, "size.display", EXPRESSIVE_DEFAULTS.displaySize, [32, 96], errors),
    headingWeight: weight(tokens, "weight.heading", EXPRESSIVE_DEFAULTS.headingWeight, errors),
    displayWeight: weight(tokens, "weight.display", EXPRESSIVE_DEFAULTS.displayWeight, errors),
    radius: px(tokens, "size.radius", EXPRESSIVE_DEFAULTS.radius, [0, 16], errors),
  };
}

/** Items 3 and 4: role defaults, then the contrast pairs, for one context. */
export function checkExpressiveColours(t: Tokens, context: string, errors: string[]): void {
  // EXP-23 exploratory item 3: with no band roles, the band uses surface and text (already gated at 4.5:1).
  t["color.title-band"] ??= t["color.surface"] ?? "";
  t["color.title-band-text"] ??= t["color.text"] ?? "";
  const pair = (fg: string, bg: string, minimum: number): void => {
    const a = t[fg];
    const b = t[bg];
    if (a === undefined || b === undefined || a === "" || b === "") return;
    const ratio = contrast(a, b);
    if (ratio < minimum) errors.push(`theme.contrast (${context}): ${fg} on ${bg} is ${ratio.toFixed(2)}:1, below ${minimum}:1`);
  };
  // Item 3: the band text reaches 4.5:1 on each stop of the band.
  pair("color.title-band-text", "color.title-band", 4.5);
  pair("color.title-band-text", "color.title-band-end", 4.5);
  // Item 4: a status colour is a mark on the page (3:1 on background) and text on a panel (4.5:1 on surface).
  for (const role of ["positive", "negative", "caution"]) {
    if (t[`color.${role}`] === undefined) continue;
    pair(`color.${role}`, "color.background", 3);
    pair(`color.${role}`, "color.surface", 4.5);
  }
}

/** Item 1 to 5: write the new custom properties through the CSSOM (never CSS text from the file). */
export function applyExpressiveCss(theme: Theme, root: HTMLElement): void {
  const x = theme.x;
  if (x === undefined) return;
  const style = root.style;
  const dark = theme.dark ?? theme.light;
  const colour = (cssName: string, token: string, fallback?: string): void => {
    const a = theme.light[token] ?? (fallback === undefined ? undefined : theme.light[fallback]);
    const b = dark[token] ?? (fallback === undefined ? undefined : dark[fallback]);
    if (a !== undefined && b !== undefined && a !== "" && b !== "") style.setProperty(cssName, `light-dark(${a}, ${b})`);
  };
  colour("--tav-color-title-band", "color.title-band");
  // Item 3: with no end stop, the gradient has two equal stops (a flat band).
  colour("--tav-color-title-band-end", "color.title-band-end", "color.title-band");
  colour("--tav-color-title-band-text", "color.title-band-text");
  // Item 4: a theme without status roles keeps the T1 look (text-muted dots, accent rules).
  colour("--tav-color-positive", "color.positive", "color.text-muted");
  colour("--tav-color-negative", "color.negative", "color.text-muted");
  colour("--tav-color-caution", "color.caution", "color.text-muted");
  style.setProperty("--tav-font-display", cssFontList(x.displayFont));
  style.setProperty("--tav-size-display", `${x.displaySize}px`);
  style.setProperty("--tav-weight-heading", String(x.headingWeight));
  style.setProperty("--tav-weight-display", String(x.displayWeight));
  style.setProperty("--tav-size-radius", `${x.radius}px`);
  root.dataset.tavX = "true";
}

/** Item 3: the metadata line of the band, from the front matter (authors, then the date). */
export function bandMeta(fields: Record<string, unknown>, lang: string): string | undefined {
  const authors = Array.isArray(fields.authors)
    ? (fields.authors as { name?: unknown }[]).map((a) => (typeof a?.name === "string" ? a.name : "")).filter(Boolean)
    : [];
  let date = "";
  if (typeof fields.date === "string") {
    const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fields.date);
    date = parsed === null ? fields.date : new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(Number(parsed[1]), Number(parsed[2]) - 1, Number(parsed[3]))));
  }
  const parts = [authors.join(", "), date].filter((s) => s !== "");
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

/** Item 6: the checked blob: URL of the cover asset that the front matter names, if any. */
export function coverUrl(fields: Record<string, unknown>, imageUrls: ReadonlyMap<string, string>): string | undefined {
  return typeof fields.cover === "string" ? imageUrls.get(fields.cover) : undefined;
}

/** Item 6: a decorative cover image (no alt text: the band's title says what the page is). */
export function coverElement(url: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "tav-title-band-cover";
  const img = document.createElement("img");
  img.src = url;
  img.alt = "";
  img.decoding = "sync";
  wrap.append(img);
  return wrap;
}

/**
 * Item 3: the doc view title band. It takes the top H1 and the description out of the article and
 * sets them, with the metadata line, in a full-width band above the layout.
 */
export function buildTitleBand(layout: HTMLElement, article: HTMLElement, fields: Record<string, unknown>, lang: string, cover: string | undefined, hasPanel: boolean): void {
  const h1 = article.querySelector(":scope > h1");
  const description = article.querySelector(":scope > .tav-description");
  if (h1 === null && typeof fields.title !== "string") return;
  const band = document.createElement("header");
  band.className = "tav-title-band";
  if (hasPanel) band.dataset.panel = "true";
  const row = document.createElement("div");
  row.className = "tav-title-band-row";
  const text = document.createElement("div");
  text.className = "tav-title-band-text";
  if (h1 !== null) text.append(h1);
  else {
    const made = document.createElement("h1");
    made.textContent = String(fields.title);
    text.append(made);
  }
  if (description !== null) text.append(description);
  const meta = bandMeta(fields, lang);
  if (meta !== undefined) {
    const p = document.createElement("p");
    p.className = "tav-title-band-meta";
    p.textContent = meta;
    text.append(p);
  }
  row.append(text);
  if (cover !== undefined) {
    band.dataset.cover = "true";
    row.append(coverElement(cover));
  }
  band.append(row);
  layout.before(band);
}

/** Items 3 and 6 in the deck view: mark the title slide as the band and, in X2, draw the cover on its right half. Returns the title, subtitle and meta boxes. */
export function drawTitleBandSlide(
  slide: HTMLElement,
  canvas: HTMLElement,
  fields: Record<string, unknown>,
  context: BuildContext,
  region: (cls: string, box: [number, number, number, number]) => HTMLElement,
): [number, number, number, number][] {
  slide.classList.add("tav-title-band-slide");
  const cover = context.rich.tier === "X2" ? coverUrl(fields, context.imageUrls) : undefined;
  let width = 1088;
  if (cover !== undefined) {
    const c = region("tav-region-cover", [768, 0, 512, 720]);
    c.append(coverElement(cover));
    canvas.append(c);
    width = 608;
  }
  // The band layout: a taller title region for size.display, then the subtitle and the metadata.
  return [[96, 96, width, 330], [96, 450, width, 120], [96, 600, width, 48]];
}

/** Item 2 in the deck view: the title slide title starts at size.display, then the pins §14 steps. */
export function displaySteps(theme: Theme): number[] {
  const display = theme.x?.displaySize ?? theme.deckTitle;
  return [display, Math.round(display * 0.875), Math.round(display * 0.75), theme.deckTitle];
}
