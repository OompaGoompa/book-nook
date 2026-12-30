import { it, expect } from "vitest";
import { newRoom, initial, piece } from "./sample";
import { link, unlink, paired } from "./doors";
import { migrate } from "./model";
import { remove } from "./placement";
it("keeps paired doorways after backup and removes only the selected link", () => {
  const d = initial(),
    a = d.rooms[0],
    b = newRoom("Stone", "cave"),
    c = newRoom("Guest");
  d.rooms.push(b, c);
  const first = link(d, b.id)!;
  expect(link(first, b.id)).toBe(first);
  const together = migrate(link(first, c.id));
  const routes = together.rooms.map((r) =>
    r.items.filter((i) => i.kind === "door"),
  );
  expect(routes.map((r) => r.length)).toEqual([2, 1, 1]);
  const rooms = paired(
    together.rooms.map((r) => (r.id === a.id ? remove(r, routes[0][0]) : r)),
  );
  expect(rooms).toEqual(unlink(together, b.id).rooms);
  expect(rooms[1]).toEqual(b);
  expect(rooms[2]).toEqual(together.rooms[2]);
  expect(unlink({ ...together, rooms }, c.id).rooms).toEqual(d.rooms);
});
it("leaves both layouts unchanged when one has no space", () => {
  const d = initial(),
    blocked = { ...newRoom(), items: [{ ...piece("shelf"), scale: 10 }] };
  d.rooms.push(blocked);
  const before = JSON.stringify(d);
  expect(link(d, blocked.id)).toBeUndefined();
  expect(JSON.stringify(d)).toBe(before);
});
