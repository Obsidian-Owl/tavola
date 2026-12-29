/* oxlint-disable id-length -- scene format §2 names the coordinates x and y */
import { expect, test } from "vitest";
import { PathContext } from "../../src/frame/path-context.ts";

test("a full circle becomes two half arcs that end where they start", () => {
  const context = new PathContext();
  context.arc(10, 10, 5, 0, Math.PI * 2);
  expect(context.commands).toEqual([
    { op: "moveTo", to: { x: 15, y: 10 } },
    { op: "arcTo", rx: 5, ry: 5, rotation: 0, large: true, sweep: true, to: { x: 5, y: 10 } },
    { op: "arcTo", rx: 5, ry: 5, rotation: 0, large: true, sweep: true, to: { x: 15, y: 10 } },
  ]);
});

test("a quarter arc is one small arc, and a counter-clockwise arc sweeps the other way", () => {
  const clockwise = new PathContext();
  clockwise.arc(0, 0, 10, 0, Math.PI / 2);
  const last = clockwise.commands.at(-1);
  expect(last).toMatchObject({ op: "arcTo", large: false, sweep: true });
  expect(last?.op === "arcTo" ? last.to.y : 0).toBeCloseTo(10);
  const counter = new PathContext();
  counter.arc(0, 0, 10, 0, Math.PI / 2, true);
  expect(counter.commands.at(-1)).toMatchObject({ op: "arcTo", large: true, sweep: false });
});

test("a translate moves each point, and a lone rect is a plain rect", () => {
  const context = new PathContext();
  context.translate(100, 50);
  context.rect(1, 2, 30, 40);
  expect(context.plainRect).toEqual({ x: 101, y: 52, width: 30, height: 40 });
  expect(context.commands[0]).toEqual({ op: "moveTo", to: { x: 101, y: 52 } });
  expect(context.commands.at(-1)).toEqual({ op: "close" });
});

test("a rotated rect or a second rect is a path, not a plain rect", () => {
  const rotated = new PathContext();
  rotated.rotate(Math.PI / 4);
  rotated.rect(0, 0, 10, 10);
  expect(rotated.plainRect).toBeUndefined();
  const twice = new PathContext();
  twice.rect(0, 0, 10, 10);
  twice.rect(20, 0, 10, 10);
  expect(twice.plainRect).toBeUndefined();
});

test("fill and stroke record the paint state at the time of the call", () => {
  const context = new PathContext();
  context.fillStyle = "#2457c5";
  context.globalAlpha = 0.5;
  context.fill();
  context.strokeStyle = "#ffffff";
  context.lineWidth = 2;
  context.setLineDash([4, 2]);
  context.stroke();
  expect(context.fills).toEqual([{ style: "#2457c5", alpha: 0.5, width: 0, dash: [] }]);
  expect(context.strokes).toEqual([{ style: "#ffffff", alpha: 0.5, width: 2, dash: [4, 2] }]);
});
