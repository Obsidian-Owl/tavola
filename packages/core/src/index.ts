/**
 * `@tavola/core`: the parser, validator, fixes, agent view and canonical writer of Tavola
 * documents. SL-09 adds `parse`: file bytes to the Tavola tree for base syntax. SL-54 adds the
 * Tavola YAML parser.
 */
export { FILE_LIMIT, type ParseOptions, type ParseResult, parse } from "./parse/parse.ts";
export * from "./yaml/index.ts";
export {
  type CsvDiagnostic,
  type CsvReadResult,
  type DatasetCell,
  type DatasetColumn,
  type DatasetTable,
  type FieldType,
  type NumberFormat,
  parseDatasetCsv,
  toNumberFormat,
} from "./blocks/parse-dataset-csv.ts";
export { CHART_LIMIT } from "./validate/limit-rules.ts";
export { toRuleUrl } from "./validate/locate.ts";
export {
  buildFileDiagnostic,
  findSettingFault,
  type Severity,
  type ValidateOptions,
  type ValidateResult,
  validate,
} from "./validate/validate.ts";
export type * from "./theme/theme-types.ts";
export {
  BUILT_IN_THEMES,
  getThemeSource,
  readThemeKey,
  type ThemeSource,
} from "./theme/get-theme-source.ts";
export { validateTheme } from "./theme/validate-theme.ts";
export { type Diagnostic, RULE_ROWS, type RuleRow } from "@tavola/schemas";
