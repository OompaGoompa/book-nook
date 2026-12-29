import { Vector2 } from "three";
import { expect, test } from "vitest";
import { anchoredPan } from "./scene/gesture";
import { withSamples, piece } from "./sample";
import { onShelf, migrate } from "./model";
import { arrange } from "./layout";
import { resetFurniture, swapStyle } from "./placement";

test("pinch tracks the off-center anchor through zoom and translation", () => {
  const origin = new Vector2(35, 49);
  const end = new Vector2(17, -31);
  const pan = new Vector2(-88, 39);
  for (const z of [45, 120, 360]) {
    const next = anchoredPan(pan, 90, z, origin, end);
    const world = pan.clone().add(origin).divideScalar(90);
    expect(world.multiplyScalar(z).sub(next).distanceTo(end)).toBeLessThan(
      1e-8,
    );
    expect(anchoredPan(next, z, 90, end, origin).distanceTo(pan)).toBeLessThan(
      1e-8,
    );
  }
});

test("reset keeps the exact placements, including pinned books and a second custom case", () => {
  for (const count of [0, 1, 2]) {
    const d = withSamples(),
      r = d.rooms[0];
    r.paper = "Stars";
    r.curtains = "#452211";
    d.books[0].notes = "a note to keep";
    d.books[0].cover = "data:image/png;base64,iVBORw0KGgo=";
    if (!count) r.items = r.items.filter((i) => !onShelf(i.kind));
    if (count === 2) {
      const case2 = piece("arch", 2.1, -2.5, "#634021");
      case2.width = 2.4;
      r.items.push(case2);
      r.order[0] = { ...r.order[0], shelf: case2.id, row: 1, pose: "Flat" };
    }
    const copy = structuredClone(d);
    const before = arrange(r, d.books);
    const result = resetFurniture(r);
    const after = migrate({ ...d, rooms: [result.room] });
    expect(d).toEqual(copy);
    expect(after.books).toEqual(copy.books);
    expect(after.rooms[0].order).toEqual(copy.rooms[0].order);
    expect(after.rooms[0].items.filter((o) => onShelf(o.kind))).toEqual(
      r.items.filter((o) => onShelf(o.kind)),
    );
    expect(arrange(after.rooms[0], d.books)).toEqual(before);
    expect(after.rooms[0].curtains).toBe(r.curtains);
    expect(after.rooms[0].paper).toBe(r.paper);
    for (const o of result.room.items)
      if (o.parent)
        expect(result.room.items.some((parent) => parent.id === o.parent)).toBe(
          true,
        );
    if (count === 1) {
      expect(result.skipped).toBe(0);
      expect(result.room.items.map((i) => i.kind)).toEqual(
        r.items.map((i) => i.kind),
      );
    }
  }
});
test("the starting plants and chair can change style without changing bookcases", () => {
  const room = withSamples().rooms[0];
  for (const orig of room.items.filter((i) =>
    ["plant", "chair"].includes(i.kind),
  )) {
    for (const style of orig.kind === "plant"
      ? ["flowers", "palm"]
      : ["sofa", "loveseat"]) {
      const updated = swapStyle(room, orig, style);
      expect(updated?.items.find((i) => i.id === orig.id)?.kind).toBe(style);
      expect(updated?.items[0]).toEqual(room.items[0]);
    }
  }
});
