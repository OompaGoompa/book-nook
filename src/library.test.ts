import { displayCase, fitCase, gesturePage } from "./shelfView";
import { test, expect } from "vitest";
import { initial, withSamples, newRoom, piece } from "./sample";
import { updateBooks, blank, migrate } from "./model";
import { arrange, rowY, pitch } from "./layout";
import { place, remove } from "./placement";
import { matches } from "./filters";
import { goodreads } from "./providers";
test("every room retains a unique order through imports, deletes and round trips", () => {
  const d = withSamples();
  d.rooms.push(newRoom());
  for (let n = 0; n < 28; n++) {
    const books = d.books.slice(n, n * 2 + 1);
    const next = updateBooks(d, books);
    expect(migrate(JSON.parse(JSON.stringify(next)))).toEqual(next);
    for (const r of next.rooms)
      expect(r.order.map((o) => o.id).sort()).toEqual(
        books.map((b) => b.id).sort(),
      );
  }
});
test("migration adds preferences, invalid backups refused", () => {
  const d = withSamples();
  expect(migrate({ ...d, version: 1 })).toEqual(d);
  for (const bad of [
    { active: "bad" },
    { version: 3 },
    { rooms: [] },
    { books: [...d.books, d.books[0]] },
    { books: d.books.slice(1) },
  ])
    expect(() => migrate({ ...d, ...bad })).toThrow();
});
test("all sample spines stay on the case and clear the boards", () => {
  const d = withSamples(),
    slots = arrange(d.rooms[0], d.books);
  expect(slots.size).toBe(d.books.length);
  for (const s of slots.values()) {
    expect(Math.abs(s.position[0]) + s.size[0] / 2).toBeLessThan(
      s.shelf.width / 2,
    );
    expect(s.position[1] - s.size[1] / 2).toBeGreaterThanOrEqual(
      rowY(s.shelf, s.row) - 1e-6,
    );
    expect(s.position[1] + s.size[1] / 2).toBeLessThan(
      rowY(s.shelf, s.row) + pitch(s.shelf) - 0.08,
    );
  }
});
test("case capacity limits display, never storage, with 550 titles", () => {
  const d = withSamples(),
    books = Array.from({ length: 550 }, (_, i) => ({
      ...blank(),
      title: "Volume " + i,
      pages: i,
    }));
  const r = updateBooks(d, books).rooms[0];
  expect(arrange(r, books).size).toBeLessThan(550);
  r.items = Array.from({ length: 8 }, () => piece("shelf"));
  expect(arrange(r, books).size).toBe(550);
});
test("reject overlaps and allow surface placement, remove dependent items", () => {
  const r = newRoom(),
    table = r.items.find((i) => i.kind === "table")!;
  expect(place(r, { ...table, id: "other" })).toBeUndefined();
  const mug = piece("mug", table.x - 0.26, table.z);
  expect(place(r, mug, true)).toBeUndefined();
  const clear = { ...r, items: r.items.filter((o) => o.kind !== "puzzle") };
  const next = place(clear, mug, true)!;
  expect(next.items.at(-1)?.parent).toBe(table.id);
  expect(remove(next, table).items.some((o) => o.parent === table.id)).toBe(
    false,
  );
  const clock = piece("clock");
  clock.y = 2.1;
  expect(place(r, clock)).toBeUndefined();
});
test("Goodreads parses quoted commas, notes and combined filters", () => {
  const [b] = goodreads(
    'Title,Author,Exclusive Shelf,Bookshelves,My Rating,Date Read,My Review,Number of Pages\n"One, Two",Sam,read,"favorites, coast",4,2024/01/10,Seawall,310',
  );
  expect(
    matches(b, {
      favorite: "yes",
      year: "2024",
      min: "310",
      max: "310",
      tag: "coast",
      query: "WALL",
      rating: "4",
      author: "Sam",
      status: "Read",
    }),
  ).toBe(true);
  for (const f of [
    { rating: "5" },
    { min: "311" },
    { max: "309" },
    { author: "Sue" },
    { tag: "poetry" },
    { year: "2025" },
    { status: "Reading" },
    { genre: "Travel" },
  ])
    expect(matches(b, f)).toBe(false);
});
test("browsing a case preserves the saved poses and fits the viewport", () => {
  const d = withSamples(),
    slots = [...arrange(d.rooms[0], d.books).values()];
  const saved = JSON.stringify(slots);
  const original = slots[0].shelf;
  const { item, list } = displayCase(original, slots, {
    id: original.id,
    page: 1,
    covers: true,
  });
  expect(list.map((s) => s.book.id)).toEqual(
    slots.slice(9, 18).map((s) => s.book.id),
  );
  expect(list.every((s) => s.pose === "Facing out" && s.shelf === item)).toBe(
    true,
  );
  for (const [width, height] of [
    [320, 332],
    [390, 580],
    [1024, 600],
  ]) {
    const scale = fitCase(item, width, height);
    expect(scale * item.width).toBeLessThan(width);
    expect(scale * item.height).toBeLessThan(height);
  }
  expect(JSON.stringify(slots)).toEqual(saved);
});
test("cover swipes ignore a shaky tap or a mostly vertical pull", () => {
  expect(gesturePage(-119, 24)).toBe(1);
  expect(gesturePage(61, 16)).toBe(-1);
  expect(gesturePage(-7, 4)).toBe(0);
  expect(gesturePage(-51, 109)).toBe(0);
});
test("samples are opt-in and do not change existing notes or book positions", () => {
  const d = initial();
  expect(d.books).toEqual([]);
  expect(d.rooms[0].order).toEqual([]);
  const own = updateBooks(d, [
    { ...blank(), title: "Seaside", notes: "Beach reading" },
  ]);
  const before = structuredClone(own);
  const sample = withSamples(own);
  expect(sample.books).toHaveLength(73);
  expect(sample.rooms[0].order[6].pose).toBe("Facing out");
  expect(
    updateBooks(
      sample,
      sample.books.filter((b) => !b.sample),
    ),
  ).toEqual(before);
  expect(own).toEqual(before);
});
test("free placement is precise and carries a mug through rotation", () => {
  const r = newRoom();
  const table = piece("table", 0.123, 0.456);
  r.items = [table];
  const mug = piece("mug", 0.223, 0.456);
  const first = place(r, mug, false)!;
  expect(first.items[1].parent).toBe(table.id);
  const moved = place(first, { ...table, x: 0.148, angle: 90 }, false)!;
  expect(moved.items[1].x).toBeCloseTo(0.148);
  expect(moved.items[1].z).toBeCloseTo(0.356);
  expect(moved.items[1].angle).toBe(90);
  expect(table.x).toBe(0.123);
});
