import type { Collection, Library, Room, Slipcase } from "./model";
import { arrange } from "./layout";

export const cloth = {
  Forest: "#145347",
  Bordeaux: "#842f46",
  Midnight: "#203962",
  Honey: "#945329",
};
export function conflicting(
  groups: Collection[],
  room: Room,
  group: Collection,
) {
  const keys = new Set(group.members);
  return groups.filter(
    (g) =>
      g.id !== group.id &&
      room.boxes?.some((b) => b.id === g.id) &&
      g.members.some((k) => keys.has(k)),
  );
}
export function placeBox(data: Library, group: Collection, box?: Slipcase) {
  const room = data.rooms.find((r) => r.id === data.active)!;
  const clashes = box ? conflicting(data.collections ?? [], room, group) : [];
  // Editing a finish or changing the reading order keeps the box in place.
  const boxes = (room.boxes ?? []).flatMap((b) =>
    b.id === group.id
      ? box
        ? [box]
        : []
      : clashes.some((g) => g.id === b.id)
        ? []
        : [b],
  );
  if (box && !boxes.includes(box)) boxes.push(box);
  const ids = new Set(group.members);
  const next = {
    ...room,
    boxes,
    order: box
      ? room.order.map((p) =>
          ids.has(p.id) ? { ...p, stored: undefined, skip: undefined } : p,
        )
      : room.order,
  };
  if (box) {
    const slots = arrange(next, data.books, data.collections);
    if (group.members.some((id) => slots.get(id)?.box?.id !== group.id))
      throw Error(
        "This box needs more space. Choose another row, add a bookcase or turn off the box.",
      );
  }
  return { ...data, rooms: data.rooms.map((r) => (r === room ? next : r)) };
}
