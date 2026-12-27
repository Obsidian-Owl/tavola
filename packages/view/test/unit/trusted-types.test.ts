import { afterEach, beforeEach, expect, test, vi } from "vitest";

type Rules = Record<string, (html: string) => string>;

// Node has no DOM, so a plain object stands in for the frame.
function fakeFrame(): HTMLIFrameElement {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the code under test sets only `srcdoc`.
  return { srcdoc: "" } as unknown as HTMLIFrameElement;
}

async function load() {
  const { assignFrameSource } = await import("../../src/frames/trusted-types.ts");
  const { buildFramePage } = await import("../../src/frames/frame-page.ts");
  return { assignFrameSource, buildFramePage };
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("the tavola-frame policy rejects HTML that buildFramePage did not build", async () => {
  const policies = new Map<string, Rules>();
  vi.stubGlobal("trustedTypes", {
    createPolicy(name: string, rules: Rules) {
      policies.set(name, rules);
      return { createHTML: (html: string) => ({ trusted: rules.createHTML?.(html) }) };
    },
  });
  const { assignFrameSource, buildFramePage } = await load();
  const frame = fakeFrame();
  assignFrameSource(frame, await buildFramePage("diagram"));
  expect([...policies.keys()]).toEqual(["tavola-frame"]);
  expect(() => policies.get("tavola-frame")?.createHTML?.("<p>file content</p>")).toThrow(
    TypeError,
  );
  expect(() => assignFrameSource(frame, "<p>file content</p>")).toThrow(TypeError);
  expect(frame.srcdoc).toEqual({ trusted: await buildFramePage("diagram") });
});

test("with no Trusted Types, the guard still rejects HTML that buildFramePage did not build", async () => {
  vi.stubGlobal("trustedTypes", undefined);
  const { assignFrameSource, buildFramePage } = await load();
  const frame = fakeFrame();
  expect(() => assignFrameSource(frame, "<p>file content</p>")).toThrow(TypeError);
  expect(frame.srcdoc).toBe("");
  const page = await buildFramePage("scene");
  assignFrameSource(frame, page);
  expect(frame.srcdoc).toBe(page);
});
