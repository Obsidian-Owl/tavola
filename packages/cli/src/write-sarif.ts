/** The `sarif` format of `tavola check`: SARIF 2.1.0, as diagnostic §SARIF maps it. */
import { type Diagnostic, RULE_ROWS, type RuleRow, toRuleUrl } from "@tavola/core";
import { type FileReport, toShownJson, toShownText } from "./report.ts";

const SCHEMA = "https://json.schemastore.org/sarif-2.1.0.json";

/** The SARIF rule entry of one registry row. */
export function toSarifRule(row: RuleRow): object {
  return {
    id: row.id,
    shortDescription: { text: row.trigger },
    helpUri: toRuleUrl(row.id),
    defaultConfiguration: { level: row.severity },
  };
}

/** The block of a diagnostic as SARIF logical locations, which belong on a location. */
function toLogicalLocations(location: Diagnostic["location"]): object {
  if (location.block === undefined) return {};
  const fullyQualifiedName = `${location.block}${location.pointer ?? ""}`;
  return { logicalLocations: [{ name: location.block, fullyQualifiedName }] };
}

export function writeSarif(files: readonly FileReport[], version: string): string {
  const used = new Set(files.flatMap((file) => file.diagnostics.map((each) => each.rule)));
  const rows = RULE_ROWS.filter((row) => used.has(row.id));
  const index = new Map(rows.map((row, position) => [row.id, position]));
  const results = files.flatMap((file) =>
    file.diagnostics.map((diagnostic) => {
      const { location } = diagnostic;
      const result: Record<string, unknown> = {
        ruleId: diagnostic.rule,
        ruleIndex: index.get(diagnostic.rule) ?? -1,
        level: diagnostic.severity,
        // Code scanning shows the message text to people, so hidden code points show as markers.
        message: {
          text: toShownText(
            diagnostic.help === undefined
              ? diagnostic.message
              : `${diagnostic.message} ${diagnostic.help}`,
          ),
        },
        locations: [
          {
            ...toLogicalLocations(location),
            physicalLocation: {
              artifactLocation: { uri: file.uri },
              region: {
                byteOffset: location.byteStart,
                byteLength: location.byteEnd - location.byteStart,
                startLine: location.startLine,
                startColumn: location.startColumn,
                endLine: location.endLine,
                endColumn: location.endColumn,
                snippet: { text: location.snippet ?? "" },
              },
            },
          },
        ],
      };
      if (diagnostic.fingerprint !== undefined) {
        result.partialFingerprints = { "tavolaFingerprint/v1": diagnostic.fingerprint };
      }
      return result;
    }),
  );
  const log = {
    $schema: SCHEMA,
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "tavola-check",
            version,
            informationUri: "https://obsidian-owl.github.io/tavola/",
            rules: rows.map(toSarifRule),
          },
        },
        columnKind: "unicodeCodePoints",
        results,
      },
    ],
  };
  return `${toShownJson(JSON.stringify(log, undefined, 2))}\n`;
}
