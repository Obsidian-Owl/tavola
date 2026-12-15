import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, matchesGlob, relative, sep } from "node:path";

const SKIP_DIRS = new Set([".git", "node_modules", ".cache"]);

/** Lists the files under `root` that match one of `globs`, as `/`-separated relative paths. */
export function findFiles(root: string, globs: readonly string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (matchesAny(toPosix(relative(root, full)), globs)) {
        out.push(toPosix(relative(root, full)));
      }
    }
  };
  if (existsSync(root)) walk(root);
  return out.toSorted();
}

/**
 * Whether `path` matches one of `globs`. As in CODEOWNERS, `**` and `*` also match a folder or
 * file whose name starts with a dot. Node's matcher skips those, so each leading dot becomes a
 * stand-in character in both the path and the glob.
 */
export function matchesAny(path: string, globs: readonly string[]): boolean {
  const target = undot(path);
  return globs.some((glob) => matchesGlob(target, undot(glob)));
}

const DOT = "\u2024";

function undot(path: string): string {
  return path
    .split("/")
    .map((segment) =>
      segment.startsWith(".") && segment !== "." && segment !== ".."
        ? `${DOT}${segment.slice(1)}`
        : segment,
    )
    .join("/");
}

export function readText(root: string, path: string): string | undefined {
  const full = join(root, path);
  return existsSync(full) ? readFileSync(full, "utf8") : undefined;
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}
