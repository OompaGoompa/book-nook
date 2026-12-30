import { expect, test } from "vitest";
import { palette } from "./binding";
import { foldShape } from "./media/leaf";
test("cover hinge color and contrasting accent survive text and transparency", () => {
  const pixels = new Uint8ClampedArray([
    5, 23, 39, 255, 231, 198, 78, 255, 255, 255, 255, 0, 242, 221, 199, 255,
  ]);
  expect(palette(pixels, 4)).toEqual({ color: "#051727", accent: "#e7c64e" });
  expect(palette(new Uint8ClampedArray(16), 4)).toBeUndefined();
});
test("a page lies flat at rest and bends towards the grip", () => {
  expect(foldShape(0, 1, 360).radius).toBe(0);
  expect(foldShape(1, 1, 360).radius).toBeCloseTo(0);
  const half = foldShape(0.5, 0.8, 360);
  expect(half.x).toBe(180);
  expect(half.bow).toBeGreaterThan(0);
  expect(half.slope).toBeCloseTo(-foldShape(0.5, 0.2, 360).slope);
});
