import { type Library, type Room, type Item } from "./model";
import { piece } from "./sample";
import { place } from "./placement";

// A doorway is a pair of floor items. Removing either end removes its mate.
export function paired(rooms: Room[]) {
  const links = new Map(
    rooms.map((r) => [
      r.id,
      new Set(
        r.items.filter((o) => o.kind === "door").map((o) => o.destination),
      ),
    ]),
  );
  return rooms.map((r) => {
    const seen = new Set<string>();
    const items = r.items.filter((i) => {
      if (i.kind !== "door") return true;
      const to = i.destination;
      if (!to || to === r.id || seen.has(to) || !links.get(to)?.has(r.id))
        return false;
      seen.add(to);
      return true;
    });
    return items.length === r.items.length ? r : { ...r, items };
  });
}
function insert(room: Room, other: Room) {
  const door: Item = {
    ...piece(
      "door",
      3.08,
      1.52,
      other.template === "cave" ? "#513245" : "#21645c",
      -12,
    ),
    destination: other.id,
  };
  for (const [x, z, angle] of [
    [3.08, 1.52, -12],
    [-2.21, 1.68, 30],
    [2.85, -2.4, 0],
    [-2.88, -2.31, 12],
  ]) {
    const next = place(room, { ...door, x, z, angle }, false);
    if (next) return next;
  }
  return place(room, door, false, true);
}
export function link(d: Library, target: string): Library | undefined {
  const here = d.rooms.find((r) => r.id === d.active),
    there = d.rooms.find((r) => r.id === target);
  if (!here || !there || here === there) return;
  if (here.items.some((o) => o.kind === "door" && o.destination === there.id))
    return d;
  const a = insert(here, there),
    b = insert(there, here);
  if (!a || !b) return;
  return {
    ...d,
    rooms: d.rooms.map((r) => (r === here ? a : r === there ? b : r)),
  };
}
export function unlink(d: Library, target: string): Library {
  return {
    ...d,
    rooms: paired(
      d.rooms.map((r) =>
        r.id === d.active
          ? {
              ...r,
              items: r.items.filter(
                (i) => i.kind !== "door" || i.destination !== target,
              ),
            }
          : r,
      ),
    ),
  };
}
