import { isBuiltFramePage } from "./frame-page.ts";

// The security lead maintains this file. It is the only place that sets `srcdoc` (engineering §3).

// The DOM library of TypeScript has no Trusted Types yet, so this file names the parts that it uses.
// The platform spells the method `createHTML`, so a constant key holds that name.
const CREATE_HTML = "createHTML";
type HtmlPolicy = Record<typeof CREATE_HTML, (html: string) => unknown>;
interface TrustedTypesFactory {
  createPolicy(
    name: string,
    rules: Record<typeof CREATE_HTML, (html: string) => string>,
  ): HtmlPolicy;
}

let policy: HtmlPolicy | undefined;

function getPolicy(): HtmlPolicy | undefined {
  const factory: TrustedTypesFactory | undefined = Reflect.get(globalThis, "trustedTypes");
  if (policy === undefined && factory !== undefined) {
    policy = factory.createPolicy("tavola-frame", {
      [CREATE_HTML]: (html: string) => {
        if (!isBuiltFramePage(html)) throw new TypeError("tavola-frame accepts only a frame page");
        return html;
      },
    });
  }
  return policy;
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
