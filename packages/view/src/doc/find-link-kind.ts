/** The link kinds of security §3, plus `none` for a target that shows as text. */
export type LinkKind = "anchor" | "library" | "web" | "mail" | "none";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
// A web link names its host straight after `//`. The URL parser would also read `https:///a` or `https:\\a`.
const WEB_START = /^https?:\/\/[^/\\?#]/i;

/** The kind of a target with no scheme: a library link, or none. */
function findPathKind(target: string): LinkKind {
  if (target.startsWith("//")) return "none";
  const isLibrary =
    target.endsWith(".md") ||
    target.startsWith("/") ||
    target.startsWith("./") ||
    target.startsWith("../");
  return isLibrary ? "library" : "none";
}

/** The kind of a target with a scheme: web, mail or none. */
function findUrlKind(target: string): LinkKind {
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return "none";
  }
  if (url.username !== "" || url.password !== "") return "none";
  if (url.protocol === "https:" || url.protocol === "http:")
    return WEB_START.test(target) ? "web" : "none";
  return url.protocol === "mailto:" ? "mail" : "none";
}

/** The kind of a link target, by the table of security §3 (SEC-05). */
export function findLinkKind(target: string): LinkKind {
  if (target.startsWith("#")) return target.length > 1 ? "anchor" : "none";
  return SCHEME.test(target) ? findUrlKind(target) : findPathKind(target);
}
