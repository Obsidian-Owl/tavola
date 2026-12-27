import { COMPILED_CHECKS } from "./generated/checks.ts";
import type { SchemaName } from "./generated/schema-names.ts";

/** One way in which a value does not match a schema. */
export interface SchemaMismatch {
  /** The JSON Schema keyword that fails, such as `required`. */
  keyword: string;
  /** The JSON Pointer of the failing part of the value. The empty string is the whole value. */
  pointer: string;
}

/**
 * Check a value against one schema of docs/spec/schemas/. An empty list means that it matches.
 * A bad value never throws. A name that is not a schema throws, so it never matches by mistake.
 */
export function findSchemaMismatches(schema: SchemaName, value: unknown): SchemaMismatch[] {
  if (!Object.hasOwn(COMPILED_CHECKS, schema)) throw new RangeError(`No schema is named ${schema}`);
  const check = COMPILED_CHECKS[schema];
  if (check(value)) return [];
  return (check.errors ?? []).map(({ keyword, instancePath }) => ({
    keyword,
    pointer: instancePath,
  }));
}
