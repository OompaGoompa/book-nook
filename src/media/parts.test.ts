import { expect, test } from "vitest";
import { blank, type Library } from "../model";
import { reorderParts } from "./parts";

test("only removed tracks lose notes and different books are unaffected", () => {
  const [one, two, three] = ["one", "two", "three"].map((key) => ({
    key,
    name: key + ".mp3",
    size: 42,
  }));
  const book = { ...blank(), audio: [one, two, three] };
  const other = {
    id: "else",
    key: "other",
    index: 0,
    note: "other",
    position: 40,
  };
  const data: Library = {
    books: [book],
    rooms: [],
    version: 2,
    active: "",
    presets: [],
    low: false,
    journal: [
      { ...other, key: "one", id: "a", index: 1 },
      { ...other, key: "one", id: "b", index: 2 },
      other,
    ],
  };
  const { next, removed, locate } = reorderParts(data, book, [three, one]);
  expect(removed).toBe(1);
  expect(next.journal).toEqual([
    { ...other, key: "three", id: "b", index: 0 },
    other,
  ]);
  expect(locate(0)).toBe(1);
  expect(locate(1)).toBeUndefined();
  expect(locate(2)).toBe(0);
  expect(book.audio).toEqual([one, two, three]);
  expect(() => reorderParts(data, book, [])).toThrow();
  expect(() => reorderParts(data, book, [one, one])).toThrow();
});
