import {
  onShelf,
  type Item,
  type Book,
  type Collection,
  type Slipcase,
  type Room,
} from "./model";
export type Vector = [number, number, number];
export const pitch = (s: Item) => (s.height - 0.28) / s.rows;
export const rowY = (s: Item, row: number) => 0.18 + pitch(s) * row;
export type CaseSpan = {
  id: string;
  name: string;
  finish: Slipcase["finish"];
  left: number;
  width: number;
  height: number;
  first: number;
  last: number;
};
export type Slot = {
  box?: CaseSpan;
  book: Book;
  shelf: Item;
  row: number;
  position: Vector;
  size: Vector;
  pose: Room["order"][number]["pose"];
};
export function arrange(room: Room, books: Book[], groups: Collection[] = []) {
  const library = new Map(books.map((b) => [b.id, b]));
  const slots = new Map<string, Slot>();
  const pending = new Set(room.order.filter((p) => !p.stored));
  // Each room owns the finish and destination. Membership and sequence always
  // come from the collection so a rename or reorder cannot leave a stale copy.
  const byId = new Map([...pending].map((p) => [p.id, p]));
  const cases = (room.boxes ?? []).flatMap((box) => {
    const group = groups.find((g) => g.id === box.id);
    if (!group) return [];
    const members = group.members.flatMap((id) => {
      const p = byId.get(id);
      return p && pending.delete(p) ? [p] : [];
    });
    return [{ box, group, members, at: 0 }];
  });
  for (const s of room.items.filter((i) => onShelf(i.kind))) {
    for (let row = 0; row < s.rows; row++) {
      let x = -s.width / 2 + 0.14,
        top = 0,
        start = 0;
      const step = pitch(s),
        limit = s.width / 2 - 0.14;
      // A slipcase is one packing unit. Long series continue in numbered
      // sections, never filling an earlier gap with a later volume.
      for (const c of [...cases].sort(
        (a, b) =>
          Number(b.box.shelf === s.id && b.box.row === row) -
          Number(a.box.shelf === s.id && a.box.row === row),
      )) {
        const { box, group, members } = c;
        if (c.at === members.length || members[c.at].skip?.includes(s.id))
          continue;
        if (
          !c.at &&
          box.shelf &&
          (box.shelf !== s.id || box.row !== row) &&
          room.items.some((o) => o.id === box.shelf && box.row < o.rows)
        )
          continue;
        const h = Math.min(0.715, step - 0.112);
        const height = h - 0.052;
        const start = c.at;
        const widths: number[] = [];
        let width = 0.174;
        for (let j = start; j < members.length; j++) {
          if (members[j].skip?.includes(s.id)) break;
          const book = library.get(members[j].id)!;
          const t = Math.min(
            height * 0.46,
            0.104 + Math.min(900, book.pages || 240) * 0.000207,
          );
          if (width + t + 0.006 > limit - x) break;
          width += t + 0.006;
          widths.push(t);
        }
        if (
          !widths.length ||
          (start + widths.length < members.length && x > -s.width / 2 + 0.141)
        )
          continue;
        const span = {
          id: box.id,
          name: group.name,
          finish: box.finish,
          left: x,
          width,
          height: h,
          first: start + 1,
          last: start + widths.length,
        };
        let left = x + 0.143;
        for (const t of widths) {
          const p = members[c.at++];
          const depth = height * 0.68;
          slots.set(p.id, {
            book: library.get(p.id)!,
            shelf: s,
            row,
            pose: "Upright",
            size: [t, height, depth],
            position: [
              left + t / 2,
              rowY(s, row) + 0.025 + height / 2,
              0.24 - depth / 2,
            ],
            box: span,
          });
          left += t + 0.006;
        }
        x += width + 0.018;
      }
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
  groups: Collection[] = [],
): Room {
  if (!room.items.some((item) => item.id === id && onShelf(item.kind)))
    return room;
  const slots = arrange(room, books, groups);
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

export function restoreCase(
  room: Room,
  books: Book[],
  id: string,
  groups: Collection[] = [],
): Room {
  const before = arrange(room, books, groups);
  const next = {
    ...room,
    order: room.order.map((p) =>
      p.stored === id ? { ...p, stored: undefined } : p,
    ),
  };
  const after = arrange(next, books, groups);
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
  const placed = arrange(result, books, groups);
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
