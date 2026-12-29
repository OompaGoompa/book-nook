import { expect, test } from "vitest";
import { newRoom, withSamples } from "./sample";
import { migrate, updateBooks } from "./model";
import { place, resetFurniture } from "./placement";
import { arrange } from "./layout";

test("Man Cave ships with a valid layout and keeps its bookcase through reset and restore", () => {
  const original = withSamples(),
    room = newRoom("The vault", "cave");
  for (const item of room.items) {
    const others = { ...room, items: room.items.filter((i) => i !== item) };
    const placed = place(others, item, false);
    expect(placed, item.kind).toBeDefined();
    expect(placed?.items.at(-1)?.x).toBeCloseTo(item.x);
    expect(placed?.items.at(-1)?.z).toBeCloseTo(item.z);
  }
  const library = migrate(
    updateBooks(
      { ...original, rooms: [...original.rooms, room], active: room.id },
      original.books,
    ),
  );
  const cave = library.rooms[1];
  expect(library.rooms[0]).toEqual(original.rooms[0]);
  expect(cave.template).toBe("cave");
  expect(cave.paper).toBe("Stone");
  const before = arrange(cave, library.books);
  const reset = resetFurniture({ ...cave, items: cave.items.slice(0, 1) });
  expect(reset.skipped).toBe(0);
  expect(reset.room.items.map((i) => i.kind)).toEqual(
    room.items.map((i) => i.kind),
  );
  expect(before.size).toBe(library.books.length);
  expect(arrange(reset.room, library.books)).toEqual(before);
});
