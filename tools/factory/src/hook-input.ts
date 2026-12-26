import { realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { field } from "./json.ts";

/** An edited path from a hook input, with its path relative to the repository root. */
export interface EditedPath {
  readonly path: string;
  readonly deleted: boolean;
}

/** The markers that a patch body uses to name a file. */
const PATCH_MARKERS = [
  { marker: "*** Add File: ", deleted: false },
  { marker: "*** Update File: ", deleted: false },
  { marker: "*** Delete File: ", deleted: true },
  { marker: "*** Move to: ", deleted: false },
] as const;

/**
 * Reads the edited paths from a hook input, in the shape of each harness. A relative path is
 * relative to the `cwd` of the input, which can be below the root, or else to the root. A string
 * input is the JSON text of standard input. Text that does not parse gives no path, so the hook
 * fails open.
 */
export function findEditedPaths(root: string, input: unknown): EditedPath[] {
  if (typeof input === "string") {
    try {
      return findEditedPaths(root, JSON.parse(input));
    } catch {
      return [];
    }
  }
  const inputFolder = field(input, "cwd");
  const folder = typeof inputFolder === "string" && isAbsolute(inputFolder) ? inputFolder : root;
  const toolInput = field(input, "tool_input");
  const antigravityArgs = field(field(input, "toolCall"), "args");
  const filePath = [
    field(toolInput, "file_path"),
    field(toolInput, "filePath"),
    field(antigravityArgs, "Path"),
  ].find((value): value is string => typeof value === "string" && value.length > 0);
  if (filePath !== undefined) {
    return toEditedPaths(root, folder, [{ path: filePath.trim(), deleted: false }]);
  }
  const command = field(toolInput, "command");
  if (typeof command === "string" && command.length > 0) {
    return toEditedPaths(root, folder, parsePatchPaths(command));
  }
  return [];
}

/**
 * Turns a list of candidate paths into normalised paths relative to the root, with no
 * duplicates. `folder` is the folder that a relative path starts from.
 */
function toEditedPaths(root: string, folder: string, entries: readonly EditedPath[]): EditedPath[] {
  const seen = new Set<string>();
  const result: EditedPath[] = [];
  const realRoot = realPath(root);
  for (const entry of entries) {
    const resolved = relative(realRoot, realPath(resolve(folder, entry.path)));
    if (resolved.length === 0 || resolved.startsWith("..")) continue;
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    result.push({ path: resolved, deleted: entry.deleted });
  }
  return result;
}

/**
 * The path with its symbolic links resolved, so that `/var/x` and `/private/var/x` compare equal.
 * The native call also gives the case on disk, so a wrongly cased path on macOS still matches.
 * A file that does not exist yet, such as one that a patch adds, resolves through its folder.
 */
function realPath(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    const folder = dirname(path);
    return folder === path ? path : join(realPath(folder), basename(path));
  }
}

/**
 * Reads the file paths from the file lines of a patch body. Codex trims the padding around an
 * Add, Update or Delete line. The reader accepts padding before every marker.
 */
export function parsePatchPaths(text: string): EditedPath[] {
  const result: EditedPath[] = [];
  for (const line of text.split("\n").map((each) => each.trimStart())) {
    for (const { marker, deleted } of PATCH_MARKERS) {
      if (line.startsWith(marker)) {
        const path = line.slice(marker.length).trim();
        if (path.length > 0) result.push({ path, deleted });
      }
    }
  }
  return result;
}
