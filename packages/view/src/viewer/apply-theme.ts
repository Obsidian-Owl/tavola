/**
 * Puts a compiled theme on the viewer page (feature 031 FR-007). Values go through one constructed
 * style sheet with one `:root` rule and `setProperty`, so no theme text is ever parsed as CSS.
 */
import { makeElement } from "../doc/read-node.ts";
import type { CompiledTheme } from "../theme/compile-theme.ts";

const sheet = new CSSStyleSheet();
document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];

/** Replace the theme sheet with the custom properties of `theme`. */
export function applyTheme(theme: CompiledTheme): void {
  sheet.replaceSync(":root {}");
  const rule = sheet.cssRules[0];
  if (!(rule instanceof CSSStyleRule)) return;
  for (const [name, value] of Object.entries(theme.properties)) {
    // Only `--tav-` names reach the sheet; the compiler makes no other.
    if (/^--tav-[a-z0-9-]+$/.test(name)) rule.style.setProperty(name, value);
  }
  const root = document.documentElement;
  if (theme.colorScheme === "light") root.dataset.tavDark = "none";
  else delete root.dataset.tavDark;
  darkChoice.hidden = theme.colorScheme === "light";
}

const MODES = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
] as const;

/** The reader's colour scheme switch (FR-008): Light, Dark or System. */
export const schemeSwitch: HTMLElement = makeElement("div", "tav-scheme");
schemeSwitch.role = "radiogroup";
schemeSwitch.ariaLabel = "Colour scheme";
let darkChoice: HTMLElement = schemeSwitch;
for (const [mode, label] of MODES) {
  const choice = makeElement("label", "tav-scheme-choice");
  const radio = makeElement("input");
  radio.type = "radio";
  radio.name = "tav-scheme";
  radio.value = mode;
  radio.checked = mode === "system";
  radio.addEventListener("change", () => {
    if (mode === "system") delete document.documentElement.dataset.tavMode;
    else document.documentElement.dataset.tavMode = mode;
  });
  choice.append(radio, label);
  schemeSwitch.append(choice);
  if (mode === "dark") darkChoice = choice;
}
