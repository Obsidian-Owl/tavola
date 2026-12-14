// The browser entry of EXP-06. As a page script it defines `runSamples`.
// As a Worker it answers one message with the samples (research row "Worker").
import { parse } from "./parse.ts";
import { measureCall } from "./samples.ts";

function runSamples(bytes: Uint8Array, count?: number): number[] {
  return measureCall(() => parse(bytes), count);
}

const scope = globalThis as unknown as {
  runSamples: typeof runSamples;
  document?: unknown;
  onmessage: ((event: { data: { bytes: Uint8Array; count?: number } }) => void) | null;
  postMessage: (value: unknown) => void;
};

scope.runSamples = runSamples;
if (scope.document === undefined) {
  scope.onmessage = (event) => scope.postMessage(runSamples(event.data.bytes, event.data.count));
}
