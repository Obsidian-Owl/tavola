/** The contrast gate of themes and PDF §2: WCAG 2.2 contrast of the `hex` value of each pair. */
import type { ThemeTokens } from "./theme-types.ts";

/** One pair rule: the foreground tokens, the background tokens and the minimum ratio. */
interface PairRule {
  foregrounds: string[];
  backgrounds: string[];
  minimum: number;
}

const CATEGORIES = Array.from({ length: 8 }, (_slot, at) => `chart.category-${at + 1}`);

/** The pairs of themes and PDF §2, with the FR-003 additions of feature 031. */
const PAIRS: readonly PairRule[] = [
  {
    foregrounds: ["color.text"],
    backgrounds: ["color.background", "color.surface", "color.highlight"],
    minimum: 4.5,
  },
  {
    foregrounds: ["color.text-muted", "color.link", "color.link-visited"],
    backgrounds: ["color.background", "color.surface"],
    minimum: 4.5,
  },
  {
    foregrounds: ["color.accent", "color.focus", "color.border"],
    backgrounds: ["color.background"],
    minimum: 3,
  },
  { foregrounds: CATEGORIES, backgrounds: ["color.background", "color.surface"], minimum: 3 },
  { foregrounds: ["diagram.node-text"], backgrounds: ["diagram.node-fill"], minimum: 4.5 },
  {
    foregrounds: ["color.title-band-text"],
    backgrounds: ["color.title-band", "color.title-band-end"],
    minimum: 4.5,
  },
  {
    foregrounds: ["color.positive", "color.negative", "color.caution"],
    backgrounds: ["color.background", "color.surface"],
    minimum: 3,
  },
];

/** A pair below its minimum. */
export interface ContrastFault {
  foreground: string;
  background: string;
  ratio: number;
  minimum: number;
}

function toLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** The three 0 to 255 channels of a 6-digit hex colour. */
function toChannels(hex: string): number[] {
  return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
}

/** The relative luminance of three 0 to 255 channels (WCAG 2.2). */
function getLuminance(channels: readonly number[]): number {
  const [red = 0, green = 0, blue = 0] = channels.map(toLinear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function toRatio(first: number, second: number): number {
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/** The contrast ratio of two 6-digit hex colours, from 1 to 21. */
export function getContrastRatio(first: string, second: string): number {
  return toRatio(getLuminance(toChannels(first)), getLuminance(toChannels(second)));
}

/** The steps along the title band gradient that the gate reads, ends included. */
const BAND_STEPS = 32;

/**
 * The lowest contrast of `text` on a two-stop gradient. The viewer blends the stops in sRGB
 * (themes and PDF §4), so the middle can have less contrast than either end.
 */
function getGradientRatio(text: string, start: string, end: string): number {
  const front = getLuminance(toChannels(text));
  const [from, to] = [toChannels(start), toChannels(end)];
  let lowest = Number.POSITIVE_INFINITY;
  for (let step = 0; step <= BAND_STEPS; step += 1) {
    const share = step / BAND_STEPS;
    const mixed = from.map((channel, at) => channel + ((to[at] ?? 0) - channel) * share);
    lowest = Math.min(lowest, toRatio(front, getLuminance(mixed)));
  }
  return lowest;
}

/** The title band gradient fault, when its text falls below 4.5:1 between the two stops. */
function findGradientFault(tokens: ThemeTokens): ContrastFault | undefined {
  const [text, start, end] = [
    "color.title-band-text",
    "color.title-band",
    "color.title-band-end",
  ].map((path) => tokens[path]);
  if (text?.type !== "color" || start?.type !== "color" || end?.type !== "color") return undefined;
  const ratio = getGradientRatio(text.hex, start.hex, end.hex);
  if (ratio >= 4.5) return undefined;
  return {
    foreground: "color.title-band-text",
    background: "color.title-band to color.title-band-end",
    ratio,
    minimum: 4.5,
  };
}

/**
 * Every pair of the context below its minimum. A pair with an absent token is skipped. A pair
 * with the same two colours as an earlier fault, such as a default alias, is not reported again.
 */
export function findContrastFaults(tokens: ThemeTokens): ContrastFault[] {
  const faults: ContrastFault[] = [];
  const reported = new Set<string>();
  for (const rule of PAIRS) {
    for (const foreground of rule.foregrounds) {
      for (const background of rule.backgrounds) {
        const front = tokens[foreground];
        const back = tokens[background];
        if (front?.type !== "color" || back?.type !== "color") continue;
        const ratio = getContrastRatio(front.hex, back.hex);
        const colours = `${front.hex} ${back.hex}`;
        if (ratio >= rule.minimum || reported.has(colours)) continue;
        reported.add(colours);
        faults.push({ foreground, background, ratio, minimum: rule.minimum });
      }
    }
  }
  // A band text fault at a stop already covers the gradient.
  const gradient = findGradientFault(tokens);
  if (gradient !== undefined && !faults.some((fault) => fault.foreground === gradient.foreground))
    faults.push(gradient);
  return faults;
}
