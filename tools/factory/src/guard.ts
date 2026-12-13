import type { FactoryConfig } from "./config.ts";
import type { Feature } from "./features.ts";
import { matchesAny } from "./files.ts";
import { type Commit, commits, git } from "./git.ts";

const RED_TRAILER = /^Factory-Step:\s*red\s*$/im;

export function isRedCommit(commit: Commit): boolean {
  return RED_TRAILER.test(commit.message);
}

/**
 * Scenario tests change only in red commits, unless the spec of their feature changes after
 * its red commit. A red commit changes only test files, test maps and the spec of a feature
 * whose test map it holds, for the status change (factory overview §5, rules 2 and 3).
 */
export function guardScenarioTests(
  root: string,
  config: FactoryConfig,
  features: readonly Feature[],
  base: string,
): string[] {
  const owner = new Map<string, Feature>();
  for (const f of features) for (const t of f.tests) owner.set(t.file, f);
  const list = commits(root, base);
  return list.flatMap((commit) => {
    const short = commit.sha.slice(0, 8);
    if (isRedCommit(commit)) {
      return commit.files
        .filter((file) => !allowedInRed(config, commit, file))
        .map(
          (file) => `${short}: red commit changes ${file}, which is not a test file or a test map`,
        );
    }
    return commit.files.flatMap((file) => {
      const feature = owner.get(file);
      if (feature === undefined || specChangedAfterRed(list, feature)) return [];
      return [
        `${short}: changes scenario test ${file} outside a red commit, and ${feature.dir}/spec.md did not change after its red commit`,
      ];
    });
  });
}

/** A test file, a test map, or the spec of a feature whose test map the same commit holds. */
function allowedInRed(config: FactoryConfig, commit: Commit, file: string): boolean {
  if (matchesAny(file, config.testFiles) || file.endsWith("/test-map.json")) return true;
  return (
    file.endsWith("/spec.md") && commit.files.includes(file.replace(/spec\.md$/, "test-map.json"))
  );
}

/** Whether a commit that is not red changes the feature's spec after its last red commit. */
function specChangedAfterRed(list: readonly Commit[], feature: Feature): boolean {
  const lastRed = list.findLastIndex(
    (c) => isRedCommit(c) && c.files.includes(`${feature.dir}/test-map.json`),
  );
  return list
    .slice(lastRed + 1)
    .some((c) => !isRedCommit(c) && c.files.includes(`${feature.dir}/spec.md`));
}

/**
 * The PreToolUse hook rule: after a feature's red commit, its scenario tests and test map
 * stay as they are until its spec changes (factory overview §5, rule 3).
 * Returns the reason to block the edit, or undefined to allow it.
 */
export function editBlockReason(
  root: string,
  features: readonly Feature[],
  base: string,
  file: string,
): string | undefined {
  const feature = features.find(
    (f) => file === `${f.dir}/test-map.json` || f.tests.some((t) => t.file === file),
  );
  if (feature === undefined) return undefined;
  const red = commits(root, base).findLast(
    (c) => isRedCommit(c) && c.files.includes(`${feature.dir}/test-map.json`),
  );
  if (red === undefined || specChangedSince(root, red.sha, `${feature.dir}/spec.md`)) {
    return undefined;
  }
  return [
    `${file} is a scenario test of ${feature.dir}, and its red commit ${red.sha.slice(0, 8)} exists.`,
    "The implementer never edits a scenario test. If the test is wrong, stop and change the spec",
    "with /speckit-specify first. Then the test author updates the test.",
  ].join("\n");
}

function specChangedSince(root: string, sha: string, spec: string): boolean {
  return git(root, ["diff", "--name-only", sha, "--", spec]).trim().length > 0;
}
