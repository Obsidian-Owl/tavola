/** The typed design tokens of a checked theme file (themes and PDF §2). */

/** A colour in any DTCG colour space, with its 6-digit `hex` fallback. */
export interface ThemeColor {
  type: "color";
  colorSpace: string;
  components: (number | "none")[];
  hex: string;
}

/** A dimension in px. */
export interface ThemeDimension {
  type: "dimension";
  value: number;
}

/** A list of font names, first choice first. */
export interface ThemeFontFamily {
  type: "fontFamily";
  names: string[];
}

export interface ThemeNumber {
  type: "number";
  value: number;
}

export type ThemeValue = ThemeColor | ThemeDimension | ThemeFontFamily | ThemeNumber;

/** The resolved design tokens of one `mode` context, by path, such as `color.text`. */
export type ThemeTokens = Record<string, ThemeValue>;

/** The resolved contexts. `dark` is absent when the theme has no dark context. */
export interface ThemeContexts {
  light: ThemeTokens;
  dark?: ThemeTokens;
}

/** One problem of a theme file, with the JSON Pointer of its part of the theme. */
export interface ThemeDiagnostic {
  rule: "theme.value" | "theme.required-token" | "theme.contrast";
  message: string;
  help: string;
  pointer: string;
}

export interface ThemeResult {
  /** The resolved contexts, only when the theme passes every check. */
  contexts?: ThemeContexts;
  diagnostics: ThemeDiagnostic[];
}
