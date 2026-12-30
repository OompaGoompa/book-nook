import { test, expect } from "vitest";
import { newRoom, piece } from "./sample";
import { align, dims } from "./placement";
test("align a lamp behind a seat without moving the seat or accepting overlaps", () => {
  const chair = piece("chair"),
    lamp = piece("lamp", 2, 2);
  const room = { ...newRoom(), items: [chair, lamp] };
  const z = -dims(lamp)[1] - dims(chair)[1];
  const result = align(room, { ...lamp, x: 0.04, z: z + 0.04 }, true);
  expect(result.next?.items[0]).toEqual(chair);
  expect(result.next?.items[1]).toMatchObject({ x: 0, z });
  expect(result.guides).toHaveLength(2);
  expect(align(room, { ...lamp, x: 0, z: 0 }, true).next).toBeUndefined();
  expect(
    align(room, { ...lamp, x: 0.04, z: z - 0.04 }, false).next?.items[1].x,
  ).toBe(0.04);
});
