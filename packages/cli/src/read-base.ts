/**
 * `--base <git-ref>` (SL-27 FR-011): the bytes of a file at a Git revision. Git runs through
 * `execFile` with an argument list, so no shell reads the path or the revision. The checked
 * tree is hostile, so git comes from an absolute PATH entry, never from the current folder,
 * and the tree's config cannot start an fsmonitor or open a bare repository (SEC-01).
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, delimiter, dirname, isAbsolute, join } from "node:path";
import { UsageError } from "./usage-error.ts";

const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024;

/**
 * No transport may run: a promisor remote in the tree's config could otherwise fetch a missing
 * object and start a credential helper or an ssh command. A `protocol.<name>.allow` key in the
 * tree's config beats `protocol.allow`, so each transport is also set here, where `-c` wins.
 */
const TRANSPORTS = ["ssh", "http", "https", "git", "file", "ext"];
const GIT_SETTINGS = [
  "-c",
  "safe.bareRepository=explicit",
  "-c",
  "core.fsmonitor=false",
  "-c",
  "protocol.allow=never",
  ...TRANSPORTS.flatMap((name) => ["-c", `protocol.${name}.allow=never`]),
];

/** The absolute path of git in an absolute PATH entry. */
function findGit(): string {
  const name = process.platform === "win32" ? "git.exe" : "git";
  for (const entry of (process.env.PATH ?? "").split(delimiter)) {
    if (!isAbsolute(entry)) continue;
    const candidate = join(entry, name);
    if (existsSync(candidate)) return candidate;
  }
  throw new UsageError("--base needs git in an absolute folder of PATH");
}

function runGit(folder: string, args: string[]): Buffer {
  return execFileSync(findGit(), [...GIT_SETTINGS, "-C", folder, ...args], {
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: GIT_OUTPUT_LIMIT,
    // An allow list that names no transport beats every protocol key, from git 2.12 on.
    // Git 2.45.1 and its May 2024 backports also refuse every lazy fetch.
    env: { ...process.env, GIT_ALLOW_PROTOCOL: "none", GIT_NO_LAZY_FETCH: "1" },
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
