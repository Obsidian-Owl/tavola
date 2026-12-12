import { execFileSync } from "node:child_process";

export interface Commit {
  readonly sha: string;
  readonly message: string;
  readonly files: readonly string[];
}

export function git(root: string, args: readonly string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Files that differ between the merge base of `base` and `head`, and `head`. */
export function changedFiles(root: string, base: string, head = "HEAD"): string[] {
  return lines(git(root, ["diff", "--name-only", `${base}...${head}`]));
}

/** Commits in `base..head`, oldest first, with the files that each one changes. */
export function commits(root: string, base: string, head = "HEAD"): Commit[] {
  const shas = lines(git(root, ["rev-list", "--reverse", `${base}..${head}`]));
  return shas.map((sha) => ({
    sha,
    message: git(root, ["log", "-1", "--format=%B", sha]),
    files: lines(git(root, ["diff-tree", "--no-commit-id", "--name-only", "-r", "--root", sha])),
  }));
}

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}
