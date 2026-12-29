/**
 * A font list for a CSS `font-family` value. The chart theme object joins font names with commas
 * and no quotes, and a name such as `Source Serif 4` is not valid CSS unquoted. So each name is
 * quoted, except a lowercase keyword such as `serif` or `system-ui`. Theme font names hold no
 * comma or quote (theme schema), and a name that is quoted already keeps its quotes.
 */
export function toCssFontList(fonts: string): string {
  return fonts
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "")
    .map((name) => (/^-?[a-z][a-z-]*$/u.test(name) || /^".*"$/u.test(name) ? name : `"${name}"`))
    .join(", ");
}
