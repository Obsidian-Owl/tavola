const REQUIRED = [
  "## Summary",
  "## What changed",
  "## Evidence",
  "## Architecture",
  "## Security",
  "## Next step",
];
const RISK = /\*\*Risk class:\*\*\s*(high|medium|low)\b/i;

/** Checks the layout of a pull request body (factory overview §7). */
export function checkPullRequestBody(body: string): string[] {
  const problems = REQUIRED.filter((h) => !body.split("\n").some((l) => l.trim() === h)).map(
    (h) => `the body has no "${h}" heading`,
  );
  if (!RISK.test(body))
    problems.push('the Summary has no "**Risk class:** high | medium | low" line');
  if (!body.includes("```mermaid"))
    problems.push("the body has no Mermaid diagram of what changed");
  return problems;
}
