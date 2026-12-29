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
} from "./blocks/parse-dataset-csv.ts";
export { toRuleUrl } from "./validate/locate.ts";
export {
  buildFileDiagnostic,
  findSettingFault,
  type Severity,
  type ValidateOptions,
  type ValidateResult,
  validate,
} from "./validate/validate.ts";
export { type Diagnostic, RULE_ROWS, type RuleRow } from "@tavola/schemas";
