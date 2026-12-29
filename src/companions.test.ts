import { expect, test } from "vitest";
import { isPet, pickBook } from "./companions";
import { withSamples, piece } from "./sample";
import { migrate } from "./model";

test("named pets survive a backup and old cats still work", () => {
  const d = withSamples();
  const room = d.rooms[0];
  room.items.push(
    { ...piece("dog"), petName: "Biscuit" },
    { ...piece("bunny"), petName: "Clover" },
  );
  const restored = migrate(JSON.parse(JSON.stringify(d)));
  expect(
    restored.rooms[0].items.filter(isPet).map((i) => [i.kind, i.petName]),
  ).toEqual([
    ["cat", undefined],
    ["dog", "Biscuit"],
    ["bunny", "Clover"],
  ]);
  expect(isPet(piece("lamp"))).toBe(false);
});
test("a book pick favors unread choices and avoids immediate repeats", () => {
  const [a, b] = withSamples().books;
  a.status = "Read";
  b.status = "Want to read";
  expect(pickBook([])).toBeUndefined();
  expect(pickBook([a, b])).toBe(b);
  expect(pickBook([a, b], b.id)).toBe(a);
  expect(pickBook([a], a.id)).toBe(a);
});
