import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { field } from "./json.ts";

/** An edited path from a hook input, with its path relative to the repository root. */
export interface EditedPath {
  readonly path: string;
  readonly deleted: boolean;
}

/** The markers that a patch uses to name a file. */
const PATCH_MARKERS = [
  { marker: "*** Add File: ", deleted: false },
  { marker: "*** Update File: ", deleted: false },
  { marker: "*** Delete File: ", deleted: true },
  { marker: "*** Move to: ", deleted: false },
] as const;

/** Reads the edited paths from a hook input, in the shape of each harness. */
export function findEditedPaths(root: string, input: unknown): EditedPath[] {
  const toolInput = field(input, "tool_input");
  const filePath = field(toolInput, "file_path");
  if (typeof filePath === "string" && filePath.length > 0) {
    return toEditedPaths(root, [pathEntry(filePath, false)]);
  }
  const filePathCamel = field(toolInput, "filePath");
  if (typeof filePathCamel === "string" && filePathCamel.length > 0) {
    return toEditedPaths(root, [pathEntry(filePathCamel, false)]);
  }
  const command = field(toolInput, "command");
  if (typeof command === "string" && command.length > 0) {
    return toEditedPaths(root, parsePatchPaths(command));
  }
  return [];
}

/** Turns a list of candidate paths into relative paths inside the root, with no duplicates. */
function toEditedPaths(root: string, entries: readonly EditedPath[]): EditedPath[] {
  const seen = new Set<string>();
  const result: EditedPath[] = [];
  const realRoot = realPath(root);
  for (const entry of entries) {
    const resolved = isAbsolute(entry.path)
      ? relative(realRoot, realPath(resolve(entry.path)))
      : entry.path;
    if (resolved.length === 0 || resolved.startsWith("..")) continue;
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    result.push({ path: resolved, deleted: entry.deleted });
  }
  return result;
}

/**
 * The path with its symbolic links resolved, so that `/var/x` and `/private/var/x` compare equal.
 * A file that does not exist yet, such as one that a patch adds, resolves through its folder.
 */
function realPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    const folder = dirname(path);
    return folder === path ? path : join(realPath(folder), basename(path));
  }
}

/** A single candidate path from a patch input, before it is resolved against the root. */
function pathEntry(path: string, deleted: boolean): EditedPath {
  return { path: path.trim(), deleted };
}

/** Reads the file paths from the file lines of a patch body. */
export function parsePatchPaths(text: string): EditedPath[] {
  const result: EditedPath[] = [];
  for (const line of text.split("\n")) {
    for (const { marker, deleted } of PATCH_MARKERS) {
      if (line.startsWith(marker)) {
        const path = line.slice(marker.length).trim();
        if (path.length > 0) result.push({ path, deleted });
      }
    }
  }
  return result;
}
