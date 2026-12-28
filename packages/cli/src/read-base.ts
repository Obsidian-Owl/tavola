/**
 * `--base <git-ref>` (SL-27 FR-011): the bytes of a file at a Git revision. Git runs through
 * `execFile` with an argument list, so no shell reads the path or the revision.
 */
import { execFileSync } from "node:child_process";
import { basename, dirname } from "node:path";
import { UsageError } from "./usage-error.ts";

const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024;

function runGit(folder: string, args: string[]): Buffer {
  return execFileSync("git", ["-C", folder, ...args], {
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: GIT_OUTPUT_LIMIT,
  });
}

/** The file at `ref`, or undefined when the file is new since then. */
export function readBase(path: string, ref: string): Uint8Array | undefined {
  if (ref.startsWith("-")) throw new UsageError(`--base ${ref} is not a Git revision`);
  const folder = dirname(path);
  try {
    runGit(folder, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
  } catch {
    throw new UsageError(`--base ${ref} is not a Git revision of the folder of ${path}`);
  }
  try {
    return new Uint8Array(runGit(folder, ["show", `${ref}:./${basename(path)}`]));
  } catch {
    return undefined;
  }
}
