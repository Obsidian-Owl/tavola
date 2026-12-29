import { COMPILED_CHECKS } from "./generated/checks.ts";
import type { SchemaName } from "./generated/schema-names.ts";

/** One way in which a value does not match a schema. */
export interface SchemaMismatch {
  /** The JSON Schema keyword that fails, such as `required`. */
  keyword: string;
  /** The JSON Pointer of the failing part of the value. The empty string is the whole value. */
  pointer: string;
  /** The property that `required` misses, or that `additionalProperties` refuses. */
  property?: string;
}

/** The keywords whose branch errors only repeat their own failure. */
const BRANCH_KEYWORDS = new Set(["anyOf", "oneOf"]);
/** The keywords that list the values a branch allows. */
const VALUE_LISTS = new Set(["enum", "const"]);

interface CheckError {
  keyword: string;
  instancePath: string;
  schemaPath: string;
  params?: {
    missingProperty?: unknown;
    additionalProperty?: unknown;
    error?: unknown;
    tag?: unknown;
    tagValue?: unknown;
  };
}

/** The property that one error names, if any. */
function findProperty(error: CheckError): string | undefined {
  const name = error.params?.missingProperty ?? error.params?.additionalProperty;
  return typeof name === "string" ? name : undefined;
}

/**
 * The error that a `discriminator` error stands for. The build gives a tagged union of objects
 * a discriminator, so ajv checks only the branch that its tag picks. A missing tag is `required`,
 * a tag of the wrong type is `type`, and a tag that no branch lists is `enum`.
 */
function fromTag(error: CheckError): CheckError {
  if (error.keyword !== "discriminator") return error;
  const tag = typeof error.params?.tag === "string" ? error.params.tag : "";
  if (error.params?.error === "tag" && error.params.tagValue === undefined) {
    return { ...error, keyword: "required", params: { missingProperty: tag } };
  }
  const keyword = error.params?.error === "mapping" ? "enum" : "type";
  const at = `${error.instancePath}/${tag.replaceAll("~", "~0").replaceAll("/", "~1")}`;
  return { keyword, instancePath: at, schemaPath: error.schemaPath };
}

/** True when `path` is `base` or a place inside it. */
function isWithin(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

/**
 * The errors that stand for each failing `anyOf` or `oneOf`. ajv lists the errors of its branches
 * just before it, so inner keywords come first. A branch that only misses a property gives that
 * `required` error. Else a branch with errors deeper in the value is the branch that the author
 * meant, so its deeper errors stand. Else a branch of the value's type that fails only on its
 * listed values gives that `enum` or `const` error. Else the keyword stands alone.
 */
function joinBranches(errors: readonly CheckError[]): CheckError[] {
  const kept: (CheckError | undefined)[] = [...errors];
  for (const [index, error] of errors.entries()) {
    if (!BRANCH_KEYWORDS.has(error.keyword)) continue;
    const base = error.instancePath;
    const live = findBranch(errors, index).filter((at) => kept[at] !== undefined);
    const required = live.find(
      (at) => kept[at]?.keyword === "required" && kept[at]?.instancePath === base,
    );
    const deeper = live.filter((at) => kept[at]?.instancePath !== base);
    const stand =
      required === undefined ? (deeper.length > 0 ? deeper : findShaped(live, kept)) : [required];
    for (const at of live) if (!stand.includes(at)) kept[at] = undefined;
    if (stand.length > 0) kept[index] = undefined;
  }
  return kept.filter((error) => error !== undefined);
}

/** The value-list errors of branches that match the value's type, when the other branches fail on type. */
function findShaped(live: readonly number[], kept: readonly (CheckError | undefined)[]): number[] {
  const shaped = live.filter((at) => kept[at]?.keyword !== "type");
  const isListed = shaped.every((at) => VALUE_LISTS.has(kept[at]?.keyword ?? ""));
  return shaped.length < live.length && isListed ? shaped : [];
}

/** The indexes of the errors just before a branch keyword, at its place or inside it. */
function findBranch(errors: readonly CheckError[], index: number): number[] {
  const base = errors[index]?.instancePath ?? "";
  const branch: number[] = [];
  for (let at = index - 1; at >= 0 && isWithin(errors[at]?.instancePath ?? "\0", base); at -= 1) {
    branch.push(at);
  }
  return branch;
}

/**
 * Check a value against one schema of docs/spec/schemas/. An empty list means that it matches.
 * The check reports every failure, and joins the branch failures of `anyOf` and `oneOf`. A bad
 * value never throws. A name that is not a schema throws, so it never matches by mistake.
 */
export function findSchemaMismatches(schema: SchemaName, value: unknown): SchemaMismatch[] {
  if (!Object.hasOwn(COMPILED_CHECKS, schema)) throw new RangeError(`No schema is named ${schema}`);
  const check = COMPILED_CHECKS[schema];
  if (check(value)) return [];
  return joinBranches((check.errors ?? []).map(fromTag)).map((error) => {
    const mismatch: SchemaMismatch = { keyword: error.keyword, pointer: error.instancePath };
    const property = findProperty(error);
    if (property !== undefined) mismatch.property = property;
    return mismatch;
  });
}
