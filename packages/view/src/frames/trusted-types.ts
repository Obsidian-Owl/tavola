import { isBuiltFramePage } from "./frame-page.ts";

// The security lead maintains this file. It is the only place that sets `srcdoc` (engineering §3).

// The DOM library of TypeScript has no Trusted Types yet, so this file names the parts that it uses.
// The platform spells the methods `createHTML` and `createScriptURL`, so constant keys hold those names.
const CREATE_HTML = "createHTML";
const CREATE_SCRIPT_URL = "createScriptURL";
type PolicyRules = Record<typeof CREATE_HTML | typeof CREATE_SCRIPT_URL, (value: string) => string>;
type HtmlPolicy = Record<typeof CREATE_HTML | typeof CREATE_SCRIPT_URL, (value: string) => unknown>;
interface TrustedTypesFactory {
  createPolicy(name: string, rules: PolicyRules): HtmlPolicy;
}

let policy: HtmlPolicy | undefined;
// The `blob:` URLs that `startWorker` made from a Worker bundle of the viewer build (SL-21 FR-010).
const workerUrls = new Set<string>();
/** The `blob:` URL of each Worker bundle, made once. */
const bundleUrls = new Map<string, string>();

function getPolicy(): HtmlPolicy | undefined {
  const factory: TrustedTypesFactory | undefined = Reflect.get(globalThis, "trustedTypes");
  if (policy === undefined && factory !== undefined) {
    policy = factory.createPolicy("tavola-frame", {
      [CREATE_HTML]: (html: string) => {
        if (!isBuiltFramePage(html)) throw new TypeError("tavola-frame accepts only a frame page");
        return html;
      },
      [CREATE_SCRIPT_URL]: (url: string) => {
        if (!workerUrls.has(url))
          throw new TypeError("tavola-frame accepts only a viewer Worker URL");
        return url;
      },
    });
  }
  return policy;
}

/**
 * Start a Worker from a bundle that the build made, through a `blob:` URL. With Trusted Types,
 * the URL goes in through the policy `tavola-frame`, which accepts only URLs made here.
 */
export function startWorker(bundle: string): Worker {
  // One URL serves each restart of the same bundle, so a restart leaks no `blob:` URL.
  let url = bundleUrls.get(bundle);
  if (url === undefined) {
    url = URL.createObjectURL(new Blob([bundle], { type: "text/javascript" }));
    bundleUrls.set(bundle, url);
    workerUrls.add(url);
  }
  const trusted = getPolicy();
  const source: unknown = trusted === undefined ? url : trusted[CREATE_SCRIPT_URL](url);
  // The DOM library types the URL as a string, so the trusted value goes in through `Reflect`.
  const worker: unknown = Reflect.construct(Worker, [source]);
  if (!(worker instanceof Worker)) throw new TypeError("no Worker");
  return worker;
}

/** Set the `srcdoc` of a frame to a frame page, through the Trusted Types policy `tavola-frame`. */
export function assignFrameSource(frame: HTMLIFrameElement, html: string): void {
  const trusted = getPolicy();
  if (trusted === undefined) {
    if (!isBuiltFramePage(html)) throw new TypeError("tavola-frame accepts only a frame page");
    frame.srcdoc = html;
    return;
  }
  // The DOM library types `srcdoc` as a string, so the trusted value goes in through `Reflect`.
  Reflect.set(frame, "srcdoc", trusted[CREATE_HTML](html));
}
