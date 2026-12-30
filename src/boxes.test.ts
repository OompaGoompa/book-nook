import { expect, test } from "vitest";
import { initial, sampleBooks } from "./sample";
import { migrate, updateBooks, type Collection, type Slipcase } from "./model";
import { arrange, emptyCase, restoreCase } from "./layout";
import { putCollection, deleteCollection } from "./collections";
import { placeBox } from "./boxes";

function setup(length = 5) {
  const books = sampleBooks().slice(0, length);
  const plain = updateBooks(initial(), books);
  const group: Collection = {
    id: "cycle",
    kind: "Series",
    name: "The Cycle",
    members: books.map((b) => b.id).reverse(),
  };
  const box: Slipcase = {
    id: group.id,
    finish: "Midnight",
    shelf: "",
    row: -1,
  };
  const data = placeBox(putCollection(plain, group), group, box);
  const room = data.rooms[0];
  return { books, group, box, data, room };
}
test("box order comes from membership across moves, edits, restores and deletion", () => {
  const { books, group, box, data, room } = setup();
  const first = group.members[0],
    shelf = arrange(room, books, data.collections).get(first)!.shelf;
  const moved = placeBox(data, group, { ...box, shelf: shelf.id, row: 3 });
  const edited = { ...group, members: [...group.members].reverse() };
  const copy = migrate(
    JSON.parse(JSON.stringify(putCollection(moved, edited))),
  );
  const slots = arrange(copy.rooms[0], books, copy.collections);
  expect([...slots.keys()]).toEqual(edited.members);
  for (const s of slots.values()) {
    expect(s.row).toBe(3);
    expect(s.box?.name).toBe(group.name);
  }
  const empty = emptyCase(
    copy.rooms[0],
    books,
    shelf.id,
    false,
    copy.collections,
  );
  expect(arrange(empty, books, copy.collections).size).toBe(0);
  const restored = restoreCase(empty, books, shelf.id, copy.collections);
  expect([...arrange(restored, books, copy.collections).keys()]).toEqual(
    edited.members,
  );
  const unboxed = deleteCollection(copy, group.id);
  expect(unboxed.books).toEqual(books);
  expect(unboxed.rooms[0].boxes).toEqual([]);
});
test("long sets fill consecutive runs, fit their shelves, and never duplicate a shared book", () => {
  const { books, group, box, data, room } = setup(50);
  const slots = arrange(room, books, data.collections);
  expect([...slots.keys()]).toEqual(group.members);
  let last = -1,
    right = 0;
  for (const s of slots.values()) {
    if (last !== s.row) {
      expect(s.row).toBe(last + 1);
      last = s.row;
      right = -s.shelf.width / 2;
    }
    expect(s.position[0] - s.size[0] / 2).toBeGreaterThanOrEqual(right);
    right = s.position[0] + s.size[0] / 2;
    expect(s.box!.left + s.box!.width).toBeLessThan(s.shelf.width / 2);
  }
  const other = {
    ...group,
    id: "gilt",
    name: "Gilt",
    members: group.members.slice(0, 3),
  };
  const swap = placeBox(putCollection(data, other), other, {
    ...box,
    id: other.id,
  });
  expect(swap.rooms[0].boxes?.map((b) => b.id)).toEqual([other.id]);
  expect(swap.collections).toHaveLength(2);
  expect(arrange(swap.rooms[0], books, swap.collections).size).toBe(50);
  const shelf = slots.get(group.members[0])!.shelf;
  expect(() =>
    placeBox(data, group, { ...box, shelf: shelf.id, row: shelf.rows - 1 }),
  ).toThrow(/space/);
});
