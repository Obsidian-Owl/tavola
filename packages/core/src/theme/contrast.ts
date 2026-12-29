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

/** The relative luminance of a 6-digit hex colour (WCAG 2.2). */
function getLuminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) =>
    toLinear(Number.parseInt(hex.slice(at, at + 2), 16)),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast ratio of two 6-digit hex colours, from 1 to 21. */
export function getContrastRatio(first: string, second: string): number {
  const [high, low] = [getLuminance(first), getLuminance(second)].toSorted(
    (left, right) => right - left,
  );
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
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
  return faults;
}
