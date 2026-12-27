/** One header line of the asset section: the grammar of asset section §2 and the path rules of R-PKG-004. */

/** The media types of asset section §4. */
const MEDIA_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
  "text/csv",
  "application/json",
  "text/plain",
] as const;

const HEADER = new RegExp(
  `^asset (assets/[a-z0-9_./-]+) (${MEDIA_TYPES.join("|")}) (0|[1-9][0-9]*) sha256:([0-9a-f]{64})$`,
);

/** Names that Windows reserves for devices, before the first `.` of a segment. */
const DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/;

const PATH_LIMIT = 255;

export interface HeaderLine {
  path: string;
  mediaType: string;
  /** The declared size. A longer number reads as `Number.MAX_SAFE_INTEGER`, which is still over the limit. */
  size: number;
  sha256: string;
}

/** True when a segment of a path keeps R-PKG-004. An empty segment comes from `//` or a final `/`. */
function isSafeSegment(segment: string): boolean {
  if (segment === "" || segment === "." || segment === ".." || segment === ".git") return false;
  if (segment.endsWith(".") || segment.includes("--")) return false;
  return !DEVICE_NAME.test(segment.split(".")[0] ?? "");
}

/** The fields of a header line, or `undefined` when the line breaks the grammar or R-PKG-004. */
export function parseHeaderLine(line: string): HeaderLine | undefined {
  const match = HEADER.exec(line);
  if (match === null) return undefined;
  const [, path = "", mediaType = "", digits = "", sha256 = ""] = match;
  if (path.length > PATH_LIMIT) return undefined;
  if (!path.split("/").slice(1).every(isSafeSegment)) return undefined;
  return { path, mediaType, size: Math.min(Number(digits), Number.MAX_SAFE_INTEGER), sha256 };
}
