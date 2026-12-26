import { COMPILED_CHECKS } from "./generated/checks.ts";
import type { SchemaName } from "./generated/schema-names.ts";

/** One way in which a value does not match a schema. */
export interface SchemaMismatch {
  /** The JSON Schema keyword that fails, such as `required`. */
  keyword: string;
  /** The JSON Pointer of the failing part of the value. The empty string is the whole value. */
  instancePath: string;
}

/** Check a value against one schema of docs/spec/schemas/. An empty list means that it matches. */
export function findSchemaMismatches(schema: SchemaName, value: unknown): SchemaMismatch[] {
  const check = COMPILED_CHECKS[schema];
  if (check(value)) return [];
  return (check.errors ?? []).map(({ keyword, instancePath }) => ({ keyword, instancePath }));
}
