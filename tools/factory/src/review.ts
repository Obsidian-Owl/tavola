import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { FactoryConfig } from "./config.ts";
import type { GitHubApi } from "./github.ts";
import { field, isRecord } from "./json.ts";
import { classify } from "./risk.ts";

/*
 * The review workflow has three jobs (docs/factory/README.md §9):
 * 1. review-bundle: an unprivileged job copies the changed files of the pull request into a folder.
 * 2. Claude reads only that folder, with read-only tools, and writes findings as JSON.
 * 3. review-post: a job with no AI checks the findings and posts one COMMENT review.
 * Model text never reaches GitHub without the checks in this file.
 */

const SHA = /^[0-9a-f]{40}$/;
const REPOSITORY = /^[\w.-]+\/[\w.-]+$/;
const MAX_FILES = 300;
const MAX_PAGES = 30;
const MAX_FILE_BYTES = 200_000;
const MAX_BUNDLE_BYTES = 3_000_000;
const MAX_FIELD = 1000;
const MARKER = "<!-- tavola-review -->";
/** A note that a run posted no findings. It does not count as a review round. */
const FAILED_MARKER = "<!-- tavola-review-failed -->";
/** The job name in .github/workflows/review-request.yml. */
const REQUEST_JOB = "review requested";

type RiskClass = "high" | "medium" | "low";

export interface BundleMeta {
  readonly repository: string;
  readonly pullRequest: number;
  readonly base: string;
  readonly head: string;
  readonly riskClass: RiskClass;
  /** 1 for the first panel run on this pull request, then one more for each earlier panel review. */
  readonly round: number;
}

export interface BundleFile {
  readonly path: string;
  readonly previous?: string;
  readonly status: string;
  readonly patch?: string;
  /** The file at the head, relative to the bundle folder, or null when the bundle has no copy. */
  readonly content: string | null;
  readonly note?: string;
}

/** A Claude Code model alias. Each alias names the latest model of its family. */
type PanelModel = "opus" | "sonnet";

/** The model of each charter: Opus for an Audit, Sonnet for Standard and Light. */
const PANEL_MODELS: Readonly<Record<RiskClass, PanelModel>> = {
  high: "opus",
  medium: "sonnet",
  low: "sonnet",
};

export type BundleResult =
  | {
      readonly run: true;
      readonly pullRequest: number;
      readonly riskClass: RiskClass;
      readonly model: PanelModel;
    }
  | { readonly run: false; readonly reason: string };

export function assertRepository(repository: string): string {
  if (!REPOSITORY.test(repository)) throw new Error(`"${repository}" is not owner/name`);
  return repository;
}

export function assertRunId(id: string): string {
  if (!/^\d{1,20}$/.test(id)) throw new Error("--request-run must be a workflow run id");
  return id;
}

export function assertSha(sha: string, name: string): string {
  if (!SHA.test(sha)) throw new Error(`${name} must be a full commit SHA`);
  return sha;
}

/** Writes the bundle of the open pull request whose head is `head` into `out`. */
export async function writeBundle(
  api: GitHubApi,
  config: FactoryConfig,
  repository: string,
  head: string,
  out: string,
): Promise<BundleResult> {
  const pullRequest = await findPullRequest(api, repository, head);
  if (typeof pullRequest === "string") return { run: false, reason: pullRequest };
  const listed = await listFiles(api, repository, pullRequest.number);
  mkdirSync(join(out, "files"), { recursive: true });
  const files = await copyFiles(api, repository, head, listed, out);
  const paths = listed.flatMap((file) =>
    file.previous === undefined ? [file.path] : [file.path, file.previous],
  );
  const { riskClass } = classify(config, paths);
  const earlier = await earlierReviews(api, repository, pullRequest.number);
  const last = earlier.at(-1);
  if (last !== undefined) writeFileSync(join(out, "previous-review.md"), last);
  const meta: BundleMeta = {
    repository,
    pullRequest: pullRequest.number,
    base: pullRequest.base,
    head,
    riskClass,
    round: earlier.length + 1,
  };
  writeFileSync(join(out, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  writeFileSync(join(out, "files.json"), `${JSON.stringify(files, null, 2)}\n`);
  return { run: true, pullRequest: pullRequest.number, riskClass, model: PANEL_MODELS[riskClass] };
}

/** Whether the request job of the run that triggered the review passed. Skipped means no request. */
export async function reviewRequested(
  api: GitHubApi,
  repository: string,
  runId: string,
): Promise<boolean> {
  const jobs = field(await api.json(`/repos/${repository}/actions/runs/${runId}/jobs`), "jobs");
  return (
    Array.isArray(jobs) &&
    jobs.some((j) => field(j, "name") === REQUEST_JOB && field(j, "conclusion") === "success")
  );
}

/** The bodies of the earlier panel reviews: posted by a bot, with the marker. */
async function earlierReviews(
  api: GitHubApi,
  repository: string,
  pullRequest: number,
): Promise<string[]> {
  const reviews = await api.json(`/repos/${repository}/pulls/${pullRequest}/reviews?per_page=100`);
  return (Array.isArray(reviews) ? reviews : []).flatMap((review) => {
    const body = field(review, "body");
    const bot = field(field(review, "user"), "type") === "Bot";
    return bot && typeof body === "string" && body.startsWith(MARKER) ? [body] : [];
  });
}

/** The open, ready pull request from this repository whose head is `head`, or why none qualifies. */
async function findPullRequest(
  api: GitHubApi,
  repository: string,
  head: string,
): Promise<{ number: number; base: string } | string> {
  const pulls = await api.json(`/repos/${repository}/commits/${head}/pulls`);
  const pullRequest = (Array.isArray(pulls) ? pulls : []).find(
    (pull) => field(pull, "state") === "open" && field(field(pull, "head"), "sha") === head,
  );
  const number = field(pullRequest, "number");
  if (typeof number !== "number") return `no open pull request has the head ${head}`;
  if (field(pullRequest, "draft") === true) return "the pull request is a draft";
  if (field(field(field(pullRequest, "head"), "repo"), "full_name") !== repository) {
    return "the pull request comes from another repository";
  }
  return { number, base: assertSha(String(field(field(pullRequest, "base"), "sha")), "the base") };
}

interface Listed {
  readonly path: string;
  readonly previous: string | undefined;
  readonly status: string;
  readonly patch: string | undefined;
}

/** Each page of the changed files, one request after another, up to MAX_PAGES. */
async function listFiles(
  api: GitHubApi,
  repository: string,
  pullRequest: number,
  page = 1,
): Promise<Listed[]> {
  const batch = await api.json(
    `/repos/${repository}/pulls/${pullRequest}/files?per_page=100&page=${page}`,
  );
  const items = Array.isArray(batch) ? batch : [];
  const listed = items.flatMap(toListed);
  if (items.length < 100 || page >= MAX_PAGES) return listed;
  return [...listed, ...(await listFiles(api, repository, pullRequest, page + 1))];
}

function toListed(entry: unknown): Listed[] {
  const path = field(entry, "filename");
  if (typeof path !== "string") return [];
  const previous = field(entry, "previous_filename");
  const patch = field(entry, "patch");
  return [
    {
      path,
      previous: typeof previous === "string" ? previous : undefined,
      status: String(field(entry, "status")),
      patch: typeof patch === "string" && patch.length <= MAX_FILE_BYTES ? patch : undefined,
    },
  ];
}

/**
 * Copies each file at the head into `files/INDEX.txt`. An index, not the path, names each copy,
 * so a path cannot write outside the bundle. One request at a time, in order: the size budget
 * goes to the first files, and GitHub limits bursts of requests.
 */
function copyFiles(
  api: GitHubApi,
  repository: string,
  head: string,
  listed: readonly Listed[],
  out: string,
): Promise<BundleFile[]> {
  let budget = MAX_BUNDLE_BYTES;
  return listed.reduce<Promise<BundleFile[]>>(async (done, entry, index) => {
    const files = await done;
    const copy =
      index < MAX_FILES
        ? await fetchFile(api, repository, head, entry, budget)
        : { note: "over the file limit" };
    const name = `files/${index}.txt`;
    if (copy.text !== undefined) {
      writeFileSync(join(out, name), copy.text);
      budget -= Buffer.byteLength(copy.text);
    }
    files.push({
      path: entry.path,
      ...(entry.previous === undefined ? {} : { previous: entry.previous }),
      status: entry.status,
      ...(entry.patch === undefined ? {} : { patch: entry.patch }),
      content: copy.text === undefined ? null : name,
      ...(copy.note === undefined ? {} : { note: copy.note }),
    });
    return files;
  }, Promise.resolve([]));
}

async function fetchFile(
  api: GitHubApi,
  repository: string,
  head: string,
  entry: Listed,
  budget: number,
): Promise<{ text?: string; note?: string }> {
  if (entry.status === "removed") return { note: "removed" };
  const encoded = entry.path.split("/").map(encodeURIComponent).join("/");
  const text = await api.text(`/repos/${repository}/contents/${encoded}?ref=${head}`);
  if (text === undefined) return { note: "not found at the head" };
  if (text.includes("\u0000")) return { note: "binary" };
  const bytes = Buffer.byteLength(text);
  if (bytes > MAX_FILE_BYTES) return { note: "over the file size limit" };
  if (bytes > budget) return { note: "over the bundle size limit" };
  return { text };
}

export function readBundle(dir: string): { meta: BundleMeta; files: BundleFile[] } {
  const meta: unknown = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const files: unknown = JSON.parse(readFileSync(join(dir, "files.json"), "utf8"));
  const pullRequest = field(meta, "pullRequest");
  const round = field(meta, "round");
  const riskClass = field(meta, "riskClass");
  if (
    typeof pullRequest !== "number" ||
    typeof round !== "number" ||
    (riskClass !== "high" && riskClass !== "medium" && riskClass !== "low") ||
    !Array.isArray(files)
  ) {
    throw new Error(`${dir} is not a review bundle`);
  }
  return {
    meta: {
      repository: assertRepository(String(field(meta, "repository"))),
      pullRequest,
      base: assertSha(String(field(meta, "base")), "the base"),
      head: assertSha(String(field(meta, "head")), "the head"),
      riskClass,
      round,
    },
    files: files.map(toBundleFile),
  };
}

/** One entry of files.json. A content path must be `files/INDEX.txt`, so it stays in the bundle. */
function toBundleFile(entry: unknown): BundleFile {
  const patch = field(entry, "patch");
  const content = field(entry, "content");
  const file: BundleFile = {
    path: String(field(entry, "path")),
    status: String(field(entry, "status")),
    content: typeof content === "string" && /^files\/\d+\.txt$/.test(content) ? content : null,
  };
  return typeof patch === "string" ? { ...file, patch } : file;
}

// ---------------------------------------------------------------- findings

/** The fields of one finding, in the order of `tools/review-runner/findings.schema.json`. */
export const FINDING_FIELDS = [
  "id",
  "location",
  "type",
  "severity",
  "confidence",
  "expectation",
  "evidence",
  "consequence",
  "fix",
] as const;

type Finding = Record<(typeof FINDING_FIELDS)[number], string>;

const ENUMS: Readonly<Partial<Record<keyof Finding, readonly string[]>>> = {
  type: ["defect", "question", "suggestion"],
  severity: ["blocking", "should", "nit"],
  confidence: ["high", "medium", "low"],
};
const ID = /^R\d{1,2}-[A-Z]{3}-\d{2}$/;
const LOCATION = /^(?<path>[^:\n]+?)(?::(?<line>\d+)(?:-\d+)?)?$/;

export interface Review {
  readonly findings: readonly unknown[];
  readonly refuted: readonly unknown[];
  readonly exit: string;
}

/** The review in the JSON output of `claude -p --output-format json`, or an error message. */
export function parseOutput(text: string): Review | string {
  let output: unknown;
  try {
    output = JSON.parse(text);
  } catch {
    return "the review output is not valid: it is not JSON";
  }
  if (field(output, "is_error") === true) return "the review run failed";
  let review = field(output, "structured_output");
  if (review === undefined) {
    try {
      review = JSON.parse(String(field(output, "result")));
    } catch {
      review = undefined;
    }
  }
  const findings = field(review, "findings");
  const refuted = field(review, "refuted");
  const exit = field(review, "exit");
  if (!Array.isArray(findings) || !Array.isArray(refuted) || typeof exit !== "string") {
    return "the review output is not valid: it needs findings, refuted and exit";
  }
  return { findings, refuted, exit };
}

const SECRETS: readonly (readonly [string, RegExp])[] = [
  ["Anthropic key", /sk-ant-[\w-]{20,}/],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["GitHub fine-grained token", /github_pat_\w{30,}/],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["JSON web token", /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/],
];

/** The names of the secret patterns that `text` matches. The caller must never print the match. */
export function secretPatterns(text: string): string[] {
  return SECRETS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

interface Checked {
  readonly kept: readonly { finding: Finding; path: string; line: number | undefined }[];
  readonly dropped: readonly string[];
}

/** Keeps each finding whose fields are valid and whose quote is in the bundle. */
export function checkFindings(
  dir: string,
  files: readonly BundleFile[],
  findings: readonly unknown[],
): Checked {
  const byPath = new Map(files.map((file) => [file.path, file]));
  const kept: Checked["kept"][number][] = [];
  const dropped: string[] = [];
  for (const [index, raw] of findings.entries()) {
    const rawId = field(raw, "id");
    const label = typeof rawId === "string" && ID.test(rawId) ? rawId : `finding ${index + 1}`;
    const result = checkFinding(dir, byPath, raw);
    if (typeof result === "string") dropped.push(`${label}: ${result}`);
    else kept.push(result);
  }
  return { kept, dropped };
}

/** The finding with its path and line, or why the post step drops it. */
function checkFinding(
  dir: string,
  byPath: ReadonlyMap<string, BundleFile>,
  raw: unknown,
): Checked["kept"][number] | string {
  const problem = fieldProblem(raw);
  if (problem !== undefined) return problem;
  if (!isFinding(raw)) return "it is not valid";
  const where = LOCATION.exec(raw.location)?.groups;
  const path = where?.["path"] ?? "";
  const file = byPath.get(path);
  if (file === undefined) return `${path} is not a file of this pull request`;
  if (!quoteFound(dir, file, raw.evidence)) return `the quote is not in ${path}`;
  const line = where?.["line"] === undefined ? undefined : Number(where["line"]);
  return { finding: raw, path, line };
}

function isFinding(raw: unknown): raw is Finding {
  return FINDING_FIELDS.every((name) => typeof field(raw, name) === "string");
}

function fieldProblem(raw: unknown): string | undefined {
  if (!isRecord(raw)) return "it is not an object";
  for (const name of FINDING_FIELDS) {
    const value = raw[name];
    if (typeof value !== "string") return `${name} is missing`;
    if (value.length > MAX_FIELD) return `${name} is longer than ${MAX_FIELD} characters`;
    const allowed = ENUMS[name];
    if (allowed !== undefined && !allowed.includes(value)) return `${name} is not valid`;
  }
  if (!ID.test(String(raw["id"]))) return "id is not valid";
  if (String(raw["evidence"]).trim() === "") return "evidence is empty";
  return undefined;
}

function quoteFound(dir: string, file: BundleFile, evidence: string): boolean {
  const quote = squash(evidence);
  if (
    file.content !== null &&
    squash(readFileSync(join(dir, file.content), "utf8")).includes(quote)
  ) {
    return true;
  }
  const patch = (file.patch ?? "")
    .split("\n")
    .filter((line) => !line.startsWith("@@"))
    .map((line) => line.slice(1))
    .join("\n");
  return squash(patch).includes(quote);
}

function squash(text: string): string {
  return text.replace(/\s+/g, "");
}

// ---------------------------------------------------------------- rendering

const CHARTERS: Readonly<Record<RiskClass, string>> = {
  low: "Light",
  medium: "Standard",
  high: "Audit",
};

/** Plain text on one line: no Markdown, HTML, links or mentions. */
function plain(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/[\\`*_[\]()!|#~{}]/g, (character) => `\\${character}`)
    .replace(/^([+-]|\d+[.)])/, "\\$1")
    .replaceAll("@", "@​");
}

function fenced(text: string): string {
  const longest = Math.max(0, ...[...text.matchAll(/~+/g)].map((match) => match[0].length));
  const fence = "~".repeat(Math.max(4, longest + 1));
  return `${fence}text\n${text.replace(/\n+$/, "")}\n${fence}`;
}

function renderFinding(finding: Finding): string {
  return [
    `**${plain(finding.id)}** · ${finding.severity} · ${finding.type} · ${finding.confidence} confidence · ${plain(finding.location)}`,
    "",
    ...(finding.expectation === "" ? [] : [`**Expectation:** ${plain(finding.expectation)}`, ""]),
    "**Evidence:**",
    "",
    fenced(finding.evidence),
    "",
    ...(finding.consequence === "" ? [] : [`**Consequence:** ${plain(finding.consequence)}`, ""]),
    ...(finding.fix === "" ? [] : [`**Fix:** ${plain(finding.fix)}`, ""]),
  ].join("\n");
}

export interface ReviewPost {
  readonly body: string;
  readonly comments: readonly { path: string; line: number; side: "RIGHT"; body: string }[];
}

export function renderReview(meta: BundleMeta, review: Review, checked: Checked): ReviewPost {
  const count = (severity: string): number =>
    checked.kept.filter((kept) => kept.finding.severity === severity).length;
  const refuted = review.refuted.map(
    (refutation) =>
      `- ${plain(String(field(refutation, "id")))}: ${plain(String(field(refutation, "reason")))}`,
  );
  const body = [
    MARKER,
    "## Factory review",
    "",
    `**Risk class:** ${meta.riskClass} · **Charter:** ${CHARTERS[meta.riskClass]} · **Head:** ${meta.head}`,
    "",
    `Blocking: ${count("blocking")} · Should: ${count("should")} · Nit: ${count("nit")} · Dropped by the post check: ${checked.dropped.length}`,
    "",
    "### Findings",
    "",
    ...(checked.kept.length === 0
      ? ["No findings.", ""]
      : checked.kept.map((kept) => renderFinding(kept.finding))),
    ...(refuted.length === 0 ? [] : ["### Refuted", "", ...refuted, ""]),
    ...(checked.dropped.length === 0
      ? []
      : [
          "### Dropped by the post check",
          "",
          ...checked.dropped.map((reason) => `- ${plain(reason)}`),
          "",
        ]),
    `**Exit:** ${plain(review.exit)}`,
    "",
    "AI review: each finding is a proposal. A person decides.",
  ].join("\n");
  const comments = checked.kept.flatMap((kept) =>
    (kept.finding.severity === "blocking" || kept.finding.severity === "should") &&
    kept.line !== undefined
      ? [
          {
            path: kept.path,
            line: kept.line,
            side: "RIGHT" as const,
            body: renderFinding(kept.finding),
          },
        ]
      : [],
  );
  return { body, comments };
}

/** A fixed note with no model text, for a run that posts no findings. */
export function failureNote(meta: BundleMeta, reason: string, runUrl?: string): ReviewPost {
  const run =
    runUrl === undefined ? "the review workflow run" : `[the review workflow run](${runUrl})`;
  const body = [
    FAILED_MARKER,
    "## Factory review",
    "",
    `**Risk class:** ${meta.riskClass} · **Charter:** ${CHARTERS[meta.riskClass]} · **Head:** ${meta.head}`,
    "",
    `No findings were posted: ${reason}. Read the log of ${run}.`,
  ].join("\n");
  return { body, comments: [] };
}

/** Posts one review with the event COMMENT. It never approves or requests changes. */
export async function postReview(
  api: GitHubApi,
  meta: BundleMeta,
  post: ReviewPost,
): Promise<void> {
  const path = `/repos/${meta.repository}/pulls/${meta.pullRequest}/reviews`;
  const send = (comments: ReviewPost["comments"]): Promise<unknown> =>
    api.post(path, { commit_id: meta.head, event: "COMMENT", body: post.body, comments });
  try {
    await send(post.comments);
  } catch (error) {
    // GitHub rejects an inline comment on a line outside the diff. The body holds every finding.
    if (post.comments.length === 0) throw error;
    await send([]);
  }
}
