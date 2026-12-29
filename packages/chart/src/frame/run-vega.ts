/**
 * The frame bundle of `chart.js` (feature 033 FR-007): the Worker in the Scene frame. It takes one
 * checked spec at a time, runs Vega as engine config §2.3 gives, and replies with scene JSON.
 */
import { expressionInterpreter } from "vega-interpreter";
import { parse } from "vega-parser";
import { extend } from "vega-util";
import { transforms } from "vega-dataflow";
import * as encodeTransforms from "vega-encode";
import * as baseTransforms from "vega-transforms";
import { View } from "vega-view";
import * as viewTransforms from "vega-view-transforms";
import { assertLockedSpec } from "../assert-locked-spec.ts";
import type { SceneDetail } from "../scene-types.ts";
import { buildVegaSpec } from "./build-vega-spec.ts";
import { buildRoleMap, toScene } from "./to-scene.ts";

// The module build registers the transforms that the full `vega` package would register.
extend(transforms, baseTransforms, viewTransforms, encodeTransforms);

/** One request from the view: a checked spec and the detail of each spec row. */
export interface ChartRequest {
  spec: Record<string, unknown>;
  details: SceneDetail[];
}

/** The reply: scene JSON, or the reason that the chart cannot draw. */
export type ChartReply = { scene: string } | { reason: string };

/** A loader that rejects each load request, so Vega fetches nothing (engine config §2.3). */
const REJECT_ALL_LOADER = {
  load: (): Promise<never> => Promise.reject(new Error("The Scene frame loads nothing.")),
  sanitize: (): Promise<never> => Promise.reject(new Error("The Scene frame loads nothing.")),
  http: (): Promise<never> => Promise.reject(new Error("The Scene frame loads nothing.")),
  file: (): Promise<never> => Promise.reject(new Error("The Scene frame loads nothing.")),
};

function isRequest(value: unknown): value is ChartRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "spec") === "object" &&
    Array.isArray(Reflect.get(value, "details"))
  );
}

/** Draws one chart to scene JSON. Never throws: a failure gives its reason. */
export async function renderChartScene(request: unknown): Promise<ChartReply> {
  try {
    if (!isRequest(request)) return { reason: "The chart request has the wrong shape." };
    // The page checked the spec; the Worker checks it again, so no other spec reaches Vega.
    assertLockedSpec(request.spec);
    const vegaSpec = buildVegaSpec(request.spec);
    const view = new View(parse(vegaSpec, undefined, { ast: true }), {
      expr: expressionInterpreter,
      loader: REJECT_ALL_LOADER,
      renderer: "none",
    });
    await view.runAsync();
    const width = Number(request.spec.width);
    const height = Number(request.spec.height);
    const scene = toScene(
      view.scenegraph().root,
      { width, height, origin: view.origin() },
      request.details,
      buildRoleMap(request.spec.config),
    );
    view.finalize();
    return { scene: JSON.stringify(scene) };
  } catch (error) {
    return {
      reason:
        error instanceof RangeError ? error.message : "The chart engine could not draw this chart.",
    };
  }
}

async function answerMessage(event: MessageEvent): Promise<void> {
  const id: unknown = event.data?.id;
  const reply = await renderChartScene(event.data?.request);
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a dedicated Worker posts to its page and has no target origin.
  globalThis.postMessage({ id, reply });
}

// In the Worker, each message is `{ id, request }`, and each reply is `{ id, reply }`.
if (
  typeof Reflect.get(globalThis, "WorkerGlobalScope") === "function" &&
  typeof Reflect.get(globalThis, "importScripts") === "function"
) {
  globalThis.addEventListener("message", (event: MessageEvent) => {
    // Only the frame that made this Worker can post to it, and its messages have an empty origin.
    if (event.origin !== "") return;
    void answerMessage(event);
  });
}
