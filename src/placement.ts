import { type Item, type Room, id, onShelf } from "./model";
import { registry } from "./scene/models";
import { world } from "./layout";
export const spec = (i: Item) =>
  registry[i.kind] ?? {
    title: "Custom model",
    w: 1,
    h: 1,
    d: 1,
    color: "#ffffff",
    small: true,
  };
const height = (i: Item) =>
  i.scale * (onShelf(i.kind) ? i.height + 0.013 : spec(i).h);
function dims(i: Item) {
  const w = onShelf(i.kind) ? i.width + 0.15 : spec(i).w,
    d = spec(i).d;
  const c = Math.abs(Math.cos((i.angle * Math.PI) / 180)),
    s = Math.abs(Math.sin((i.angle * Math.PI) / 180));
  return [((w * c + d * s) * i.scale) / 2, ((d * c + w * s) * i.scale) / 2];
}
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
export function place(
  room: Room,
  item: Item,
  snap = true,
  auto = false,
): Room | undefined {
  const i = { ...item },
    prior = room.items.find((o) => o.id === i.id);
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
    i.y = clamp(i.y || 2.1, 0.15, 5 - height(i));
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
        if (type.small) {
          const base = others.find((o) => {
            const [w, d] = dims(o);
            return (
              spec(o).surface &&
              Math.abs(o.x - x) <= w + 0.065 &&
              Math.abs(o.z - z) <= d + 0.065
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
          prior.x === i.x &&
          prior.z === i.z &&
          prior.scale >= i.scale &&
          prior.width >= i.width &&
          prior.height >= i.height &&
          prior.y === i.y &&
          i.kind === "chair"
        )
          continue;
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
    items: room.items.filter((o) => o.id !== i.id && o.parent !== i.id),
    order: room.order.map((p) =>
      p.shelf === i.id ? { ...p, shelf: "", row: -1 } : p,
    ),
  };
}
export function copyItem(i: Item) {
  const [x, , z] = world(i, [0.5, 0, 0.5]);
  return { ...i, id: id(), x, z, parent: undefined };
}
