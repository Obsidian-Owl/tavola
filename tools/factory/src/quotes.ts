import { field } from "./json.ts";
import { git } from "./git.ts";

/**
 * Checks that each finding's evidence quote is in its file at the revision
 * (review standard §11). White space differences do not count.
 */
export function quoteProblems(root: string, findings: readonly unknown[], rev: string): string[] {
  return findings.flatMap((finding) => {
    const rawId = field(finding, "id");
    const id = typeof rawId === "string" ? rawId : "finding";
    const location = field(finding, "location");
    const evidence = field(finding, "evidence");
    if (typeof evidence !== "string" || evidence.trim() === "") return [`${id}: no evidence quote`];
    const path = typeof location === "string" ? location.replace(/:\d+(-\d+)?$/, "") : "";
    const text = fileAt(root, rev, path);
    if (text === undefined) return [`${id}: ${path} does not exist at ${rev}`];
    return squash(text).includes(squash(evidence))
      ? []
      : [`${id}: ${path} at ${rev} does not hold the quote`];
  });
}

function fileAt(root: string, rev: string, path: string): string | undefined {
  try {
    return git(root, ["show", "--end-of-options", `${rev}:${path}`]);
  } catch {
    return undefined;
  }
}

function squash(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
