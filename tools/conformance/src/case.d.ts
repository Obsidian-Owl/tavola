/** A fault that stops the run: a broken case, a broken adapter or a bad option. */
export declare class RunStop extends Error {
}
export declare const CLASSES: readonly string[];
export interface ExpectedDiagnostic {
    rule: string;
    severity: string;
    location: {
        startLine: number;
        startColumn: number;
    };
}
export interface ConformanceCase {
    id: string;
    requirement: string;
    classes: string[];
    fileName: string;
    bytes: Buffer;
    tree: Record<string, unknown>;
    diagnostics: ExpectedDiagnostic[];
}
/** A case id: groups of lowercase letters and digits, joined by single hyphens. */
export declare const CASE_ID: RegExp;
/** A requirement id, such as `R-SYN-101`. */
export declare const REQUIREMENT: RegExp;
export declare function isRecord(value: unknown): value is Record<string, unknown>;
/** Each case under the cases folder of the suite, in path order. Throws RunStop on the first broken case. */
export declare function loadCases(suite: string): ConformanceCase[];
