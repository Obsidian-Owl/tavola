import { buildFramePage, type FrameKind } from "./frame-page.ts";
import { assignFrameSource } from "./trusted-types.ts";

/** A frame in the page. Its bundle gets `{ id, request }` and replies `{ id, reply }`. */
export interface MountedFrame {
  /** Send one request to the frame bundle, and wait for its reply. */
  request(body: unknown): Promise<unknown>;
  /** Take the frame out of the page. Each waiting request stays unanswered. */
  remove(): void;
}

const TITLES: Record<FrameKind, string> = {
  diagram: "Tavola diagram frame",
  scene: "Tavola scene frame",
};

/** Mount a Diagram frame or a Scene frame in `parent`, and start the frame bundle in its Worker. */
export async function mountFrame(
  parent: Element | ShadowRoot,
  kind: FrameKind,
  bundle: string,
): Promise<MountedFrame> {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("referrerpolicy", "no-referrer");
  frame.setAttribute("allow", "");
  frame.setAttribute("title", TITLES[kind]);
  assignFrameSource(frame, await buildFramePage(kind));
  const loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  parent.append(frame);
  await loaded;
  // Replies come only on this port, so no other script can forge one (FR-005).
  const channel = new MessageChannel();
  const waiting = new Map<number, (reply: unknown) => void>();
  let nextId = 0;
  channel.port1.addEventListener("message", (event: MessageEvent) => {
    const id: unknown = event.data?.id;
    if (typeof id !== "number") return;
    const resolve = waiting.get(id);
    if (resolve === undefined) return;
    waiting.delete(id);
    resolve(event.data.reply);
  });
  channel.port1.start();
  // An opaque origin has no name, so the target origin is "*". The frame window is new and holds no other code.
  frame.contentWindow?.postMessage({ bundle }, "*", [channel.port2]);
  return {
    request(body: unknown): Promise<unknown> {
      const id = nextId++;
      return new Promise((resolve) => {
        waiting.set(id, resolve);
        channel.port1.postMessage({ id, request: body });
      });
    },
    remove(): void {
      channel.port1.close();
      frame.remove();
    },
  };
}
