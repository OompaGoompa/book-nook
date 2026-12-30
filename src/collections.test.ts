import { expect, test } from "vitest";
import { initial } from "./sample";
import {
  blank,
  updateBooks,
  migrate,
  type Collection,
  type Book,
} from "./model";
import { deleteCollection, putCollection, readingOrder } from "./collections";
import { collectionBooks } from "./filters";
import { pageNumber } from "./media/pagination";
test("group edits preserve books, files and room layout across backups and deletion", () => {
  const a = {
      ...blank(),
      title: "A",
      audio: [{ key: crypto.randomUUID(), name: "A.mp3", size: 920 }],
    },
    b = { ...blank(), title: "B", status: "Reading" as const };
  const data = updateBooks(initial(), [a, b]);
  const series: Collection = {
    id: "s",
    kind: "Series",
    members: [b.id, a.id],
    name: "Cycle",
  };
  const set: Collection = {
    ...series,
    id: "c",
    kind: "Collector set",
    name: "Gilt",
  };
  const saved = putCollection(putCollection(data, series), set);
  const copy = migrate(JSON.parse(JSON.stringify(saved)));
  expect(copy.collections).toEqual([set, series]);
  expect(
    collectionBooks(
      copy.books,
      { collection: "s", status: "Reading" },
      copy.collections,
    ),
  ).toEqual([b]);
  expect(
    readingOrder(
      series,
      new Map<string, Book>([
        [a.id, a],
        [b.id, b],
      ]),
    ).next,
  ).toEqual(b);
  expect(() =>
    putCollection(copy, { ...set, members: [b.id, b.id] }),
  ).toThrow();
  expect(() => putCollection(copy, { ...set, total: 1 })).toThrow();
  expect(() =>
    putCollection(copy, { ...set, id: "other", name: " gilt " }),
  ).toThrow();
  expect(deleteCollection(copy, "s")).toMatchObject({
    books: data.books,
    rooms: data.rooms,
    collections: [set],
  });
  expect(
    migrate(updateBooks(copy, [b])).collections?.map((g) => g.members),
  ).toEqual([[b.id], [b.id]]);
  expect(migrate(data).collections).toBeUndefined();
});
test("whole book counters offset and clamp chapter positions", () => {
  const pages = { layout: "test", sizes: [3, 15, 1] };
  expect(pageNumber(pages, 1, 0)).toEqual({ page: 4, total: 19 });
  expect(pageNumber(pages, 1, 1)).toEqual({ page: 18, total: 19 });
  expect(pageNumber(pages, 2, 0)).toEqual({ page: 19, total: 19 });
});
