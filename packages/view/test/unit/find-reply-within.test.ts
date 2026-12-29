import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { findReplyWithin } from "../../src/chart/find-reply-within.ts";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("a frame that never replies gives no reply once the chart time limit passes", async () => {
  const pending = findReplyWithin(new Promise(() => {}), 2_000);
  let settled = false;
  void pending.finally(() => {
    settled = true;
  });
  await vi.advanceTimersByTimeAsync(1_999);
  expect(settled).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await expect(pending).resolves.toBeUndefined();
});

test("a reply within the limit comes through, and the timer stops", async () => {
  const reply = findReplyWithin(Promise.resolve({ scene: "{}" }), 2_000);
  await expect(reply).resolves.toEqual({ scene: "{}" });
  expect(vi.getTimerCount()).toBe(0);
});

test("a failed request rejects, and the timer stops", async () => {
  const reply = findReplyWithin(Promise.reject(new Error("frame gone")), 2_000);
  await expect(reply).rejects.toThrow("frame gone");
  expect(vi.getTimerCount()).toBe(0);
});
