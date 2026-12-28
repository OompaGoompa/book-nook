import { onShelf, type Item, type Book, type Room } from "./model";
export type Vector = [number, number, number];
export const pitch = (s: Item) => (s.height - 0.28) / s.rows;
export const rowY = (s: Item, row: number) => 0.18 + pitch(s) * row;
export type Slot = {
  book: Book;
  shelf: Item;
  row: number;
  position: Vector;
  size: Vector;
  pose: Room["order"][number]["pose"];
};
export function arrange(room: Room, books: Book[]) {
  const library = new Map(books.map((b) => [b.id, b]));
  const slots = new Map<string, Slot>();
  const pending = new Set(room.order.filter((p) => !p.stored));
  for (const s of room.items.filter((i) => onShelf(i.kind))) {
    for (let row = 0; row < s.rows; row++) {
      let x = -s.width / 2 + 0.14,
        top = 0,
        start = 0;
      const step = pitch(s),
        limit = s.width / 2 - 0.14;
      const entries = Array.from(pending).sort(
        (a, b) =>
          Number(b.shelf === s.id && b.row === row) -
          Number(a.shelf === s.id && a.row === row),
      );
      for (const p of entries) {
        if (p.skip?.includes(s.id)) continue;
        if (p.shelf && (p.shelf !== s.id || p.row !== row)) continue;
        const book = library.get(p.id)!;
        const h =
          Math.min(0.69, step - 0.096) *
          (0.78 + ((book.title.length * 7 + book.pages) % 17) / 80);
        const w = h * 0.68,
          t = Math.min(
            h * 0.47,
            0.109 + Math.min(900, book.pages || 240) * 0.000255,
          );
        const flat = p.pose === "Flat",
          face = p.pose === "Facing out";
        const size: Vector = flat ? [h, t, w] : face ? [w, h, t] : [t, h, w];
        const stack = flat && top > 0 && top + t < step - 0.1;
        const left = stack ? start : x;
        if (left + size[0] > limit) continue;
        if (!stack) {
          top = 0;
          start = x;
        }
        const position: Vector = [
          left + size[0] / 2,
          rowY(s, row) + top + size[1] / 2,
          0.238 - size[2] / 2,
        ];
        slots.set(book.id, {
          book,
          shelf: s,
          row,
          position,
          size,
          pose: p.pose,
        });
        top = flat ? top + t : 0;
        x = Math.max(x, left + size[0] + 0.012);
        pending.delete(p);
      }
    }
  }
  return slots;
}

// Keep the original automatic order and manual rows. Exclude this case
// from existing overflow and other books, so only new arrivals fill it.
export function emptyCase(
  room: Room,
  books: Book[],
  id: string,
  clearTop = false,
): Room {
  if (!room.items.some((item) => item.id === id && onShelf(item.kind)))
    return room;
  const slots = arrange(room, books);
  const order = room.order.map((p) => {
    if (p.stored === id || slots.get(p.id)?.shelf.id === id || p.shelf === id)
      return { ...p, stored: id };
    return p.shelf || p.skip?.includes(id)
      ? p
      : { ...p, skip: [...(p.skip ?? []), id] };
  });
  return {
    ...room,
    order,
    items: clearTop ? room.items.filter((o) => o.parent !== id) : room.items,
  };
}

export function restoreCase(room: Room, books: Book[], id: string): Room {
  const before = arrange(room, books);
  const next = {
    ...room,
    order: room.order.map((p) =>
      p.stored === id ? { ...p, stored: undefined } : p,
    ),
  };
  const after = arrange(next, books);
  // Don't displace new arrivals or spill restored books into another case.
  if (
    [...before].some(
      ([key, slot]) => after.get(key)?.shelf.id !== slot.shelf.id,
    )
  )
    return room;
  const order = room.order.map((p) => {
    if (p.stored !== id) return p;
    const slot = after.get(p.id);
    if (!slot || slot.shelf.id !== id) return p;
    return { ...p, stored: undefined };
  });
  const result = { ...room, order };
  const placed = arrange(result, books);
  if (
    order.some(
      (p, k) =>
        !p.stored &&
        room.order[k].stored === id &&
        placed.get(p.id)?.shelf.id !== id,
    )
  )
    return room;
  return result;
}

export function world(s: Item, [x, y, z]: Vector): Vector {
  const a = (s.angle * Math.PI) / 180;
  return [
    s.x + (Math.cos(a) * x + Math.sin(a) * z) * s.scale,
    s.y + y * s.scale,
    s.z + (Math.cos(a) * z - Math.sin(a) * x) * s.scale,
  ];
}
