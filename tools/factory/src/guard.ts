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
 * its red commit. A red commit changes only test files, test maps, and the status of the spec
 * of a feature whose test map it holds, from draft to current (factory overview §5, rules 2 and 3).
 */
export function guardScenarioTests(
  root: string,
  config: FactoryConfig,
  features: readonly Feature[],
  base: string,
): string[] {
  const owner = new Map<string, Feature>();
  for (const feature of features) for (const ref of feature.tests) owner.set(ref.file, feature);
  const list = commits(root, base);
  return list.flatMap((commit) => {
    const short = commit.sha.slice(0, 8);
    if (isRedCommit(commit)) {
      return commit.files.flatMap((file) => {
        const problem = redProblem(root, config, commit, file);
        return problem === undefined ? [] : [`${short}: red commit changes ${file}${problem}`];
      });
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

/**
 * Why a red commit may not change the file, or undefined when it may: a test file, a test map,
 * or the status of the spec of a feature whose test map the same commit holds, from draft to
 * current and with no other change.
 */
function redProblem(
  root: string,
  config: FactoryConfig,
  commit: Commit,
  file: string,
): string | undefined {
  if (matchesAny(file, config.testFiles) || file.endsWith("/test-map.json")) return undefined;
  const ownSpec =
    file.endsWith("/spec.md") && commit.files.includes(file.replace(/spec\.md$/, "test-map.json"));
  if (!ownSpec) return ", which is not a test file or a test map";
  const before = fileAt(root, `${commit.sha}^`, file);
  const after = fileAt(root, commit.sha, file);
  const promoted =
    before !== undefined &&
    after !== undefined &&
    statusOf(before) === "draft" &&
    statusOf(after) === "current" &&
    before.replace(STATUS_WORD, "$1.") === after.replace(STATUS_WORD, "$1.");
  return promoted ? undefined : " beyond the status change from draft to current";
}

const STATUS_WORD = /^(\*\*Status:\*\*\s*)([a-z]+)\./m;

function statusOf(text: string): string | undefined {
  return STATUS_WORD.exec(text)?.[2];
}

/** The file at a revision, or undefined when the revision does not hold it. */
function fileAt(root: string, rev: string, file: string): string | undefined {
  try {
    return git(root, ["show", "--end-of-options", `${rev}:${file}`]);
  } catch {
    return undefined;
  }
}

/** Whether a commit that is not red changes the feature's spec after its last red commit. */
function specChangedAfterRed(list: readonly Commit[], feature: Feature): boolean {
  const lastRed = list.findLastIndex(
    (commit) => isRedCommit(commit) && commit.files.includes(`${feature.dir}/test-map.json`),
  );
  return list
    .slice(lastRed + 1)
    .some((commit) => !isRedCommit(commit) && commit.files.includes(`${feature.dir}/spec.md`));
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
    (candidate) =>
      file === `${candidate.dir}/test-map.json` || candidate.tests.some((ref) => ref.file === file),
  );
  if (feature === undefined) return undefined;
  const red = commits(root, base).findLast(
    (commit) => isRedCommit(commit) && commit.files.includes(`${feature.dir}/test-map.json`),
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
