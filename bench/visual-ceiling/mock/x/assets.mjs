// EXP-23 exploratory rungs: rewrite the asset section of a Tavola file (assets-section R-PKG-005 producer form).
import { createHash } from "node:crypto";

/** Parse the asset section into entries; returns the text before it and the entries. */
export function readAssets(text) {
  const start = text.lastIndexOf("\n<!-- tavola-assets\n");
  if (start < 0) return { head: text.endsWith("\n") ? text : text + "\n", entries: new Map() };
  const head = text.slice(0, start + 1);
  const body = text.slice(start + "\n<!-- tavola-assets\n".length).replace(/-->\s*$/, "");
  const entries = new Map();
  let current;
  for (const line of body.split("\n")) {
    if (line.startsWith("asset ")) {
      const [, path, mediaType] = line.split(" ");
      current = { path, mediaType, b64: "" };
      entries.set(path, current);
    } else if (line.trim() !== "" && current) current.b64 += line.trim();
  }
  for (const e of entries.values()) e.bytes = Buffer.from(e.b64, "base64");
  return { head, entries };
}

/** Write the file again with `changes` (path -> { mediaType, bytes }) applied, entries sorted by path. */
export function writeAssets(text, changes) {
  const { head, entries } = readAssets(text);
  for (const [path, v] of changes) entries.set(path, { path, mediaType: v.mediaType, bytes: Buffer.from(v.bytes) });
  const parts = [...entries.values()].sort((a, b) => (a.path < b.path ? -1 : 1)).map((e) => {
    const sha = createHash("sha256").update(e.bytes).digest("hex");
    const b64 = e.bytes.toString("base64").match(/.{1,64}/g) ?? [];
    return [`asset ${e.path} ${e.mediaType} ${e.bytes.length} sha256:${sha}`, ...b64].join("\n");
  });
  return `${head.replace(/\n*$/, "\n")}\n<!-- tavola-assets\n${parts.join("\n\n")}\n-->\n`;
}
