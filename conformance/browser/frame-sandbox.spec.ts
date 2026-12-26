import { expect, test } from "@playwright/test";
import type { FrameKind } from "../../packages/view/dist/index.js";
import { ECHO_BUNDLE } from "./support/hostile-bundle.ts";
import { getBootScriptHash, openHostPage } from "./support/host-page.ts";

const KINDS: FrameKind[] = ["diagram", "scene"];

// The frame CSP of browser §5.1, with the boot script hash in place of HASH.
function getFramePolicy(kind: FrameKind, hash: string): string {
  const scriptSource = kind === "scene" ? `'${hash}' 'wasm-unsafe-eval'` : `'${hash}'`;
  return `default-src 'none'; script-src ${scriptSource}; style-src 'unsafe-inline'; img-src data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'`;
}

test("009/S-001 each frame mounts with its attributes, its own CSP and an opaque origin", async ({
  page,
}) => {
  await openHostPage(page, "none");
  await page.evaluate(async (kinds) => {
    const host = window.tavolaHost;
    for (const kind of kinds) {
      // The order of the frames in the page must follow KINDS, so each mount waits for the one before.
      // oxlint-disable-next-line no-await-in-loop
      await host.mountFrame(document.body, kind, "onmessage = () => {};");
    }
  }, KINDS);
  const frames = await page.locator("iframe").evaluateAll((elements) =>
    elements.map((element) => ({
      sandbox: element.getAttribute("sandbox"),
      referrerpolicy: element.getAttribute("referrerpolicy"),
      allow: element.getAttribute("allow"),
      title: element.getAttribute("title"),
      srcdoc: element.getAttribute("srcdoc") ?? "",
    })),
  );
  expect(frames).toHaveLength(2);
  for (const [index, frame] of frames.entries()) {
    const kind = KINDS[index] ?? "diagram";
    expect(frame.sandbox).toBe("allow-scripts");
    expect(frame.referrerpolicy).toBe("no-referrer");
    expect(frame.allow).toBe("");
    expect(frame.title?.length ?? 0).toBeGreaterThan(0);
    const hash = getBootScriptHash(frame.srcdoc);
    const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${getFramePolicy(kind, hash)}">`;
    expect(frame.srcdoc.startsWith(head), `${kind} frame page head`).toBe(true);
    expect(frame.srcdoc.split("<script").length - 1, `${kind} frame page holds one script`).toBe(1);
  }
  const origins = await Promise.all(
    page
      .frames()
      .slice(1)
      .map((frame) => frame.evaluate(() => origin)),
  );
  expect(origins).toEqual(["null", "null"]);
  await page.screenshot({ path: test.info().outputPath("009-S-001.png") });
});

test("009/S-002 each frame replies from its Worker, and the view drops a forged reply", async ({
  page,
}) => {
  await openHostPage(page, "none");
  const replies = await page.evaluate(
    async ({ kinds, bundle }) => {
      const host = window.tavolaHost;
      const frames = await Promise.all(
        kinds.map((kind) => host.mountFrame(document.body, kind, bundle)),
      );
      const elements = document.getElementsByTagName("*").length;
      // Each request is a string of HTML, which the view must return as text and never parse.
      const waiting = frames.map((frame, index) => frame.request(`<b>${kinds[index]}</b>`));
      // A script in the page forges a reply for each request id while the requests wait.
      window.postMessage({ id: 0, reply: "forged" }, location.origin);
      window.postMessage({ id: 1, reply: "forged" }, location.origin);
      const answers = await Promise.all(waiting);
      return { answers, added: document.getElementsByTagName("*").length - elements };
    },
    { kinds: KINDS, bundle: ECHO_BUNDLE },
  );
  expect(replies.answers).toEqual([
    { echo: "<b>diagram</b>", worker: true },
    { echo: "<b>scene</b>", worker: true },
  ]);
  expect(replies.added, "elements added to the host page by a reply").toBe(0);
  await page.screenshot({ path: test.info().outputPath("009-S-002.png") });
});

test("009/S-004 a strict host page with Trusted Types mounts both frames with no violation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openHostPage(page, "strict");
  const replies = await page.evaluate(
    async ({ kinds, bundle }) => {
      const host = window.tavolaHost;
      const frames = await Promise.all(
        kinds.map((kind) => host.mountFrame(document.body, kind, bundle)),
      );
      return Promise.all(frames.map((frame, index) => frame.request(kinds[index])));
    },
    { kinds: KINDS, bundle: ECHO_BUNDLE },
  );
  expect(replies).toEqual([
    { echo: "diagram", worker: true },
    { echo: "scene", worker: true },
  ]);
  expect(await page.evaluate(() => window.tavolaHost.violations)).toEqual([]);
  expect(errors).toEqual([]);
  const outsidePolicy = await page.evaluate(() => {
    const frame = document.createElement("iframe");
    try {
      frame.srcdoc = "<p>not a frame page</p>";
      return "set";
    } catch {
      return "threw";
    }
  });
  expect(outsidePolicy).toBe("threw");
  // No other script in the page can make a second policy with the name tavola-frame.
  const secondPolicy = await page.evaluate(() => {
    try {
      Reflect.get(window, "trustedTypes").createPolicy("tavola-frame", {
        createHTML: (html: string) => html,
      });
      return "made";
    } catch {
      return "threw";
    }
  });
  expect(secondPolicy).toBe("threw");
  await page.screenshot({ path: test.info().outputPath("009-S-004.png") });
});
