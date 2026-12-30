import { type Item, type Room, id, onShelf } from "./model";
import { registry } from "./scene/models";
import { newRoom } from "./sample";
import { isPet, pets } from "./companions";
import { world } from "./layout";
export const spec = (i: Item) =>
  registry[i.kind] ?? {
    title: i.modelTitle || "Custom model",
    category: i.modelCategory || "Decor",
    w: 1,
    h: 1,
    d: 1,
    color: "#ffffff",
    small: true,
  };
const height = (i: Item) =>
  i.scale * (onShelf(i.kind) ? i.height + 0.013 : spec(i).h);
export function dims(i: Item) {
  const w = onShelf(i.kind) ? i.width + 0.15 : spec(i).w,
    d = spec(i).d;
  const c = Math.abs(Math.cos((i.angle * Math.PI) / 180)),
    s = Math.abs(Math.sin((i.angle * Math.PI) / 180));
  return [((w * c + d * s) * i.scale) / 2, ((d * c + w * s) * i.scale) / 2];
}
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
// Test edge/center matches first. A blocked alignment must never make a
// nearby free spot unreachable. The same solver drives the plan and 3D drag.
export function align(room: Room, item: Item, snap: boolean) {
  const solve = (i: Item) => place(room, i, false);
  if (!snap || spec(item).wall)
    return { next: place(room, item, snap), guides: [] as number[][] };
  const half = dims(item);
  const axes = (["x", "z"] as const).map((axis, j) => {
    const candidates = [{ value: 0, line: 0 }];
    const edge = j ? 3 : 4;
    for (const side of [-1, 1])
      candidates.push({ value: side * (edge - half[j]), line: side * edge });
    for (const o of room.items) {
      if (o.id === item.id || o.parent === item.id || spec(o).wall) continue;
      const d = dims(o)[j];
      candidates.push({ value: o[axis], line: o[axis] });
      for (const side of [-1, 1]) {
        const line = o[axis] + side * d;
        for (const sign of [-1, 1])
          candidates.push({ value: line + sign * half[j], line });
      }
    }
    const distance = (v: number) => Math.abs(v - item[axis]);
    const hit = candidates
      .filter((c) => distance(c.value) < 0.105)
      .sort((a, b) => distance(a.value) - distance(b.value))[0];
    return { hit, grid: Math.round(item[axis] * 8) / 8 };
  });
  const [x, z] = axes;
  for (const [a, b] of [
    [x.hit?.value ?? x.grid, z.hit?.value ?? z.grid],
    [x.hit?.value ?? item.x, item.z],
    [item.x, z.hit?.value ?? item.z],
    [item.x, item.z],
  ]) {
    const next = solve({ ...item, x: a, z: b });
    if (!next) continue;
    const result = next.items.find((o) => o.id === item.id)!;
    const guides: number[][] = [];
    for (const [j, value] of [result.x, result.z].entries()) {
      const h = axes[j].hit;
      if (h && Math.abs(value - h.value) < 0.001) guides.push([j, h.line]);
    }
    return { next, guides };
  }
  return { next: undefined, guides: [] as number[][] };
}

export function place(
  room: Room,
  item: Item,
  snap = true,
  auto = false,
): Room | undefined {
  const i = { ...item },
    prior = room.items.find((o) => o.id === i.id);
  // Find room on an existing table before trying free floor space.
  if (auto && !prior && ["puzzle", "stand", "firefly"].includes(i.kind)) {
    for (const base of room.items.filter(
      (o) => o.kind === "table" || o.kind === "desk",
    )) {
      for (const scale of [i.scale, i.scale * 0.8])
        for (const dx of [0, -0.28, 0.28])
          for (const dz of [0, -0.26, 0.26, -0.41, 0.41]) {
            const next = place(
              room,
              { ...i, scale, x: base.x + dx, z: base.z + dz },
              false,
            );
            if (next?.items.some((o) => o.id === i.id && o.parent === base.id))
              return next;
          }
    }
  }
  const others = room.items.filter((o) => o.id !== i.id && o.parent !== i.id);
  const [a, b] = dims(i),
    type = spec(i);
  if (
    a > 4 ||
    b > 3 ||
    height(i) > 5 ||
    (onShelf(i.kind) && (i.height - 0.28) / i.rows < 0.32)
  )
    return;
  if (type.wall) {
    i.angle = 0;
    i.z = -2.877;
    const y = i.y || 2.1;
    i.y = clamp(
      snap && prior && item.y !== prior.y ? Math.round(y * 8) / 8 : y,
      0.15,
      5 - height(i),
    );
  }
  function attempt(x: number, z: number) {
    const grid = (v: number) =>
      snap && (!prior || item.x !== prior.x || item.z !== prior.z)
        ? Math.round(v * 4) / 4
        : v;
    i.x = clamp(grid(x), a - 4, 4 - a);
    if (!type.wall) {
      i.z = clamp(grid(z), b - 3, 3 - b);
      i.y = 0;
      i.parent = undefined;
      if (snap) {
        if (i.x - a < -3.72) i.x = a - 4;
        if (i.z - b < -2.72) i.z = b - 3;
      }
      if (type.small) {
        const base = others.find((o) => {
          const [w, d] = dims(o);
          return (
            spec(o).surface &&
            Math.abs(o.x - x) <= w + (snap ? 0.065 : 0) &&
            Math.abs(o.z - z) <= d + (snap ? 0.065 : 0)
          );
        });
        if (base) {
          const [w, d] = dims(base);
          i.x = clamp(
            x,
            base.x - Math.max(0, w - a),
            base.x + Math.max(0, w - a),
          );
          i.z = clamp(
            z,
            base.z - Math.max(0, d - b),
            base.z + Math.max(0, d - b),
          );
          i.parent = base.id;
          i.y = height(base);
        }
      }
    }
    if (i.y + height(i) > 5) return;
    for (const o of others) {
      if (
        o.id === i.parent ||
        o.parent === i.id ||
        (o.kind === "rug" && i.kind !== "rug") ||
        (i.kind === "rug" && o.kind !== "rug")
      )
        continue;
      const [w, d] = dims(o);
      if (
        Math.abs(o.x - i.x) < a + w - 0.024 &&
        Math.abs(o.z - i.z) < b + d - 0.024 &&
        i.y < o.y + height(o) - 0.028 &&
        o.y < i.y + height(i) - 0.028
      ) {
        if (
          prior &&
          prior.kind === i.kind &&
          prior.x === i.x &&
          prior.z === i.z &&
          prior.scale >= i.scale &&
          prior.width >= i.width &&
          prior.height >= i.height &&
          prior.y === i.y &&
          i.angle === prior.angle
        )
          continue;
        if ((i.angle || o.angle) && !intersectFootprints(i, o)) continue;
        return;
      }
    }
    const moved = room.items.map((o) => {
      if (o.id === i.id) return i;
      if (o.parent !== i.id || !prior) return o;
      const ratio =
        (i.scale / prior.scale) * (onShelf(i.kind) ? i.width / prior.width : 1);
      const angle = ((i.angle - prior.angle) * Math.PI) / 180,
        dx = (o.x - prior.x) * ratio,
        dz = (o.z - prior.z) * ratio;
      return {
        ...o,
        x: i.x + Math.cos(angle) * dx + Math.sin(angle) * dz,
        z: i.z + Math.cos(angle) * dz - Math.sin(angle) * dx,
        y: height(i),
        angle: o.angle + i.angle - prior.angle,
      };
    });
    if (!prior) moved.push(i);
    return { ...room, items: moved };
  }
  let result = attempt(i.x, i.z);
  if (!result && auto) {
    for (let j = 0; j < 14 && !result; j++)
      for (let k = 0; k < 19 && !result; k++) {
        if (type.wall) i.y = Math.min(5 - height(i), 4.72 - j * 0.32);
        result = attempt((k - 9) * 0.431, 2.75 - j * 0.42);
      }
  }
  return result;
}
export function remove(room: Room, i: Item): Room {
  return {
    ...room,
    friendships: room.friendships?.filter((f) => f.a !== i.id && f.b !== i.id),
    items: room.items.filter((o) => o.id !== i.id && o.parent !== i.id),
    boxes: room.boxes?.map((b) =>
      b.shelf === i.id ? { ...b, shelf: "", row: -1 } : b,
    ),
    order: room.order.map((p) =>
      p.shelf === i.id || p.stored === i.id
        ? { ...p, shelf: "", row: -1, stored: undefined }
        : p.skip?.includes(i.id)
          ? { ...p, skip: p.skip.filter((id) => id !== i.id) }
          : p,
    ),
  };
}
export function copyItem(i: Item) {
  const [x, , z] = world(i, [0.5, 0, 0.5]);
  return { ...i, id: id(), x, z, parent: undefined };
}
// The box check above is conservative when a sofa is diagonal.
function intersectFootprints(i: Item, o: Item) {
  const rad = (n: number) => (n * Math.PI) / 180;
  for (const axis of [i.angle, i.angle + 90, o.angle, o.angle + 90]) {
    const project = (a: Item) => {
      const t = rad(a.angle - axis);
      const w = onShelf(a.kind) ? a.width + 0.15 : spec(a).w;
      return (
        (Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * spec(a).d) *
        a.scale *
        0.5
      );
    };
    if (
      Math.abs(
        (o.x - i.x) * Math.cos(rad(axis)) - (o.z - i.z) * Math.sin(rad(axis)),
      ) >=
      project(o) + project(i) - 0.024
    )
      return false;
  }
  return true;
}
export function swapStyle(room: Room, item: Item, kind: string) {
  const alt = { ...item, kind };
  if (isPet(alt) && isPet(item) && item.color === pets[item.kind].color)
    alt.color = pets[alt.kind].color;
  // Prefer staying at the same spot, then look for a nearby free space.
  for (const ratio of [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7]) {
    const next = place(room, { ...alt, scale: item.scale * ratio }, true);
    if (next) return next;
  }
  for (let radius = 0.25; radius <= 3.5; radius += 0.25) {
    for (let step = 0; step < 16; step++) {
      const a = (step * Math.PI) / 8;
      const next = place(
        room,
        {
          ...alt,
          x: item.x + Math.cos(a) * radius,
          z: item.z + Math.sin(a) * radius,
        },
        true,
      );
      if (next) return next;
    }
  }
}
export function resetFurniture(room: Room) {
  room = { ...room, friendships: undefined };
  const starter = newRoom(room.name, room.template);
  const base = starter.items.find((i) => onShelf(i.kind))!;
  const cases = room.items.filter((i) => onShelf(i.kind));
  const only = cases[0];
  if (
    cases.length === 1 &&
    only.kind === base.kind &&
    only.x === base.x &&
    only.z === base.z &&
    only.angle === base.angle &&
    only.scale === base.scale &&
    only.width === base.width &&
    only.height === base.height
  ) {
    const items = starter.items.map((i) =>
      i === base ? only : i.parent === base.id ? { ...i, parent: only.id } : i,
    );
    return { room: { ...room, items }, skipped: 0 };
  }
  let result: Room = { ...room, items: cases };
  let skipped = 0;
  for (const original of starter.items) {
    if (onShelf(original.kind)) continue;
    let item = original;
    if (original.parent === base.id) {
      const s = cases[0];
      if (!s) {
        skipped++;
        continue;
      }
      const [x, , z] = world(s, [
        ((original.x - base.x) * s.width) / base.width,
        0,
        0,
      ]);
      item = { ...original, parent: s.id, x, z, y: height(s), angle: s.angle };
    }
    // Keep the original coordinates, including the starter room's angled seat.
    const parent =
      item.parent && result.items.find((o) => o.id === item.parent);
    if (item.parent && !parent) {
      skipped++;
      continue;
    }
    const untouched =
      parent && item.parent !== cases[0]?.id
        ? { ...item, y: height(parent) }
        : item;
    const probe = place(result, untouched, !!parent);
    const positioned =
      probe ?? (!parent ? place(result, untouched, true, true) : undefined);
    const placed = positioned?.items.at(-1);
    if (!positioned || (parent && placed?.parent !== item.parent)) {
      skipped++;
      continue;
    }
    result = positioned;
  }
  return { room: result, skipped };
}
