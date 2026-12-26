// Prints the report tables from the result lines. Throw-away harness for SL-06: this branch never merges.
type Row = { check: string; tool: string; version: string; view: string; input: string; verdict: string; evidence: Record<string, unknown> };

function renderTable(header: string[], body: string[][]): string {
  return [`| ${header.join(" | ")} |`, `|${header.map(() => "---").join("|")}|`, ...body.map((cells) => `| ${cells.join(" | ")} |`)].join("\n");
}

function countBy(rows: Row[], keyOf: (row: Row) => string): Map<string, Row[]> {
  const groups = new Map<string, Row[]>();
  for (const row of rows) groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), row]);
  return groups;
}

export function renderReport(rows: Row[]): string {
  const parts: string[] = [];
  const display = rows.filter((row) => row.check === "display");
  parts.push("## Display", renderTable(["Tool", "Version", "View", "Files hidden", "Shown probes"],
    [...countBy(display, (row) => `${row.tool}|${row.version}|${row.view}`)].map(([key, group]) => [
      ...key.split("|"), `${group.filter((row) => row.verdict === "hidden").length} of ${group.length}`,
      String(group.reduce((sum, row) => sum + ((row.evidence.shownProbes as string[]) ?? []).length, 0)),
    ])));
  const save = rows.filter((row) => row.check === "save");
  parts.push("## Save", renderTable(["Tool", "Version", "File", "Verdict", "Other changed lines"],
    save.map((row) => [row.tool, row.version, row.input, row.verdict, String((row.evidence.otherChangedLines as unknown[]).length)])));
  const slugs = rows.filter((row) => row.check === "slug");
  parts.push("## Slugs", renderTable(["Heading", "Tavola slug", "GitHub slug", "Verdict"],
    slugs.map((row) => [`\`${row.input.replaceAll("|", "\\|")}\``, `\`${row.evidence.tavolaSlug}\``, `\`${row.evidence.gitHubSlug}\``, row.verdict])));
  const values = rows.filter((row) => row.check === "yaml-values");
  parts.push("## YAML values", renderTable(["Reader", "Version", "Cases the same", "Differing paths"],
    [...countBy(values, (row) => `${row.tool}|${row.version}`)].map(([key, group]) => {
      const paths = countBy(group.filter((row) => row.verdict === "differs"), (row) => `${String(row.evidence.path).replace(/\/\d+/gu, "/N")} = ${JSON.stringify(row.evidence.expected)} gives ${JSON.stringify(row.evidence.actual)}`);
      return [...key.split("|"), `${group.length - paths.size === group.length ? group.length : group.filter((row) => row.verdict === "same").length} of ${group.length}`,
        [...paths].sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(([path, list]) => `${path.replaceAll("|", "\\|")} (${list.length})`).join("; ") || "none"];
    })));
  const fixed = rows.filter((row) => row.check === "yaml-values-fixed");
  parts.push("## YAML values with timestamps quoted", renderTable(["Reader", "Cases the same"],
    [...countBy(fixed, (row) => row.tool)].map(([tool, group]) => [tool, `${group.filter((row) => row.verdict === "same").length} of ${group.length}`])));
  const format = rows.filter((row) => row.check === "format");
  parts.push("## Format stability", renderTable(["Inputs", "Stable on the second run", "Changed by the first run"],
    [[String(format.length), String(format.filter((row) => row.verdict === "stable").length), String(format.filter((row) => row.evidence.firstRunChangedInput).length)]]));
  return `${parts.join("\n\n")}\n`;
}
