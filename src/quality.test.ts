import { test, expect } from "vitest";
import { arrange, emptyCase, restoreCase } from "./layout";
import { withSamples, piece } from "./sample";
import { migrate, updateBooks, blank } from "./model";
import { pixelRatio, photoSize } from "./scene/quality";

test("high-density phones use native pixels and large screens stay within budget", () => {
  expect(pixelRatio(390, 844, 3, true)).toBe(3);
  expect(pixelRatio(440, 956, 3, true)).toBe(3);
  expect(pixelRatio(956, 440, 3, true)).toBe(3);
  expect(pixelRatio(3840, 2160, 1, false)).toBe(1);
  expect(
    pixelRatio(1366, 1024, 3, true) ** 2 * 1366 * 1024,
  ).toBeLessThanOrEqual(3400001);
  expect(photoSize(true, true)).toEqual([1080, 1920]);
  expect(photoSize(false, false)).toEqual([3840, 2160]);
});

test("all books stay safe when clearing one case, even with overflow", () => {
  for (const n of [1, 9, 24, 57, 72, 100, 205]) {
    const data = withSamples();
    const books = data.books.slice(0, n);
    while (books.length < n)
      books.push({ ...blank(), title: "Extra " + books.length });
    const next = updateBooks(data, books);
    const room = next.rooms[0];
    const first = room.items.find((i) => i.kind === "shelf")!;
    first.rows = 3;
    first.width = 2.4;
    room.items.push(piece("shelf", 1, 1, "#965936"));
    const before = arrange(room, books);
    const cleared = emptyCase(room, books, first.id);
    expect(cleared.items).toEqual(room.items);
    expect(
      emptyCase(room, books, first.id, true).items.some(
        (o) => o.parent === first.id,
      ),
    ).toBe(false);
    const backup = migrate(
      JSON.parse(JSON.stringify({ ...next, rooms: [cleared] })),
    );
    expect(backup.books).toEqual(books);
    const remaining = arrange(backup.rooms[0], books);
    expect([...remaining.values()]).toEqual(
      [...before.values()].filter((s) => s.shelf.id !== first.id),
    );
    const restored = restoreCase(backup.rooms[0], books, first.id);
    expect([...arrange(restored, books).values()]).toEqual([
      ...before.values(),
    ]);
  }
});
test("new books can occupy an emptied shelf without bringing back stored books", () => {
  const data = withSamples(),
    room = data.rooms[0];
  const shelf = room.items.find((o) => o.kind === "shelf")!;
  data.rooms[0] = emptyCase(room, data.books, shelf.id);
  const book = { ...blank(), title: "New arrival" };
  const next = updateBooks(data, [book, ...data.books]);
  expect([...arrange(next.rooms[0], next.books).keys()]).toEqual([book.id]);
});
