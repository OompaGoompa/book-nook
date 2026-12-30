import { test, expect } from "vitest";
import { blank, id, updateBooks, migrate } from "../model";
import { initial } from "../sample";
import { combine } from "./mergeEntries";
import { matchingBook, attached } from "./files";
test("part matching is suggestive, and ambiguous titles stay separate", () => {
  const a = { ...blank(), title: "North Wind" },
    b = { ...blank(), title: "North Wind - Part 2" };
  expect(matchingBook([a], b)).toBe(a);
  expect(matchingBook([a, { ...a, id: id() }], b)).toBeUndefined();
});
test("combining books consolidates placements, history, membership and both listening positions", () => {
  const file = (name: string) => ({ name, key: id(), size: 12 });
  const a = {
    ...blank(),
    title: "One",
    ebook: file("A.epub"),
    audio: [file("A.mp3")],
    notes: "First",
  };
  const b = {
    ...blank(),
    title: "Two",
    ebook: file("B.pdf"),
    audio: [file("B.mp3")],
    notes: "Second",
  };
  const d = updateBooks(initial(), [a, b]);
  d.journal = [
    { id: id(), index: 0, key: b.audio[0].key, position: 19, note: "Bookmark" },
  ];
  d.collections = [
    { id: id(), kind: "Series", members: [a.id, b.id], name: "Series" },
  ];
  d.activity = [a, b].map((book) => ({
    book: book.id,
    day: "2026-12-30",
    read: 30,
    listen: 45,
    last: 1,
  }));
  const merged = migrate(combine(d, a, b, { index: 0, time: 28 }));
  expect(merged.books).toHaveLength(1);
  expect(
    merged.rooms.every((r) => r.order.length === 1 && r.order[0].id === a.id),
  ).toBe(true);
  expect(merged.collections?.[0].members).toEqual([a.id]);
  expect(merged.activity).toMatchObject([{ book: a.id, read: 60, listen: 90 }]);
  expect(merged.books[0].notes).toBe("First\n\nSecond");
  expect(attached(merged.books[0])).toHaveLength(4);
  expect(merged.journal?.map((m) => [m.key, m.index, m.position])).toEqual([
    [a.audio[0].key, 1, 19],
    [a.audio[0].key, 1, 28],
  ]);
});
