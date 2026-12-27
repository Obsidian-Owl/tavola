/**
 * The source text of the boot script of each frame page: the only script that runs in the frame window (U45).
 * It waits for the frame bundle and a port from the view. Then it starts the bundle in a Worker
 * and joins the port to the Worker. It is a fixed string, so its SHA-256 hash in the frame CSP is fixed.
 */
export const BOOT_SCRIPT: string = `"use strict";
addEventListener("message", function onInit(event) {
  const port = event.ports[0];
  const bundle = event.data && event.data.bundle;
  if (event.source !== parent || port === undefined || typeof bundle !== "string") return;
  removeEventListener("message", onInit);
  const url = URL.createObjectURL(new Blob([bundle], { type: "text/javascript" }));
  const policy = self.trustedTypes && trustedTypes.createPolicy("tavola-frame", { createScriptURL: () => url });
  const worker = new Worker(policy ? policy.createScriptURL(url) : url);
  port.onmessage = (message) => worker.postMessage(message.data);
  worker.onmessage = (message) => port.postMessage(message.data);
});`;
