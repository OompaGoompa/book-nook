import { isPet } from "./companions";
import { spec } from "./placement";
import { onShelf, type Item, type Room } from "./model";

export type Stop = { x: number; z: number; y: number };
export type Outing = {
  pet: string;
  target: string;
  kind: string;
  points: Stop[];
  distance: number;
  stay?: boolean;
};
export const perch = (kind: string) =>
  ["petbed", "chair", "sofa", "club", "loveseat"].includes(kind);
export const cushion = (o: Item) =>
  (o.kind === "petbed"
    ? 0.254
    : o.kind === "chair"
      ? 0.84
      : o.kind === "club"
        ? 0.76
        : 0.716) * o.scale;
export function front(o: Item, d: number) {
  const a = (o.angle * Math.PI) / 180;
  return { x: o.x + Math.sin(a) * d, z: o.z + Math.cos(a) * d };
}
const distance = (a: Stop, b: Stop) => Math.hypot(a.x - b.x, a.z - b.z);
// Short, obstacle-checked excursions. They never mutate the user's saved layout.
export function outing(room: Room, pet: Item, dest: Item): Outing | undefined {
  if (
    pet.parent ||
    pet === dest ||
    dest.parent ||
    room.items.some((o) => o.parent === dest.id)
  )
    return;
  const up = perch(dest.kind),
    social = isPet(dest);
  if (up && pet.scale > dest.scale * 1.55) return;
  const r = 0.384 * pet.scale;
  const obstacles = room.items
    .filter((o) => o !== pet && !o.parent && o.kind !== "rug" && !spec(o).wall)
    .map((o) => {
      const a = (o.angle * Math.PI) / 180;
      return {
        o,
        c: Math.cos(a),
        s: Math.sin(a),
        w: ((onShelf(o.kind) ? o.width : spec(o).w) * o.scale) / 2,
        d: (spec(o).d * o.scale) / 2,
      };
    });
  function free(p: Stop, last = false) {
    if (Math.abs(p.x) > 4 - r || Math.abs(p.z) > 3 - r) return false;
    for (const { o, c, s, w, d } of obstacles) {
      if (o === dest && (last || !up)) continue;
      const dx = p.x - o.x,
        dz = p.z - o.z;
      const edge =
        o.kind === "table"
          ? Math.hypot(dx, dz) - w
          : Math.hypot(
              Math.max(0, Math.abs(dx * c - dz * s) - w),
              Math.max(0, Math.abs(dx * s + dz * c) - d),
            );
      if (edge < r) return false;
    }
    return true;
  }
  const start = { x: pet.x, z: pet.z, y: 0 };
  const approach = Math.atan2(pet.x - dest.x, pet.z - dest.z);
  const range = r + (social ? 0.61 : spec(dest).d * 0.53) * dest.scale;
  const landing = front(dest, (spec(dest).d * dest.scale) / 2 + r + 0.06),
    angle = (dest.angle * Math.PI) / 180;
  const goals = up
    ? [0, 0.22, -0.22, 0.42, -0.42].map((k) => ({
        x: landing.x + Math.cos(angle) * k * dest.scale,
        z: landing.z - Math.sin(angle) * k * dest.scale,
        y: 0,
      }))
    : [0, 1, -1, 2, -2, 3, -3, 4].map((k) => ({
        x: dest.x + Math.sin(approach + (k * Math.PI) / 4) * range,
        z: dest.z + Math.cos(approach + (k * Math.PI) / 4) * range,
        y: 0,
      }));
  function clear(a: Stop, b: Stop, hop = false) {
    const n = Math.ceil(distance(a, b) / 0.1);
    for (let j = 1; j <= n; j++)
      if (
        !free(
          {
            x: a.x + ((b.x - a.x) * j) / n,
            z: a.z + ((b.z - a.z) * j) / n,
            y: 0,
          },
          hop,
        )
      )
        return false;
    return true;
  }
  for (const goal of goals) {
    if (!free(goal)) continue;
    const finish = {
      ...front(
        dest,
        (dest.kind === "petbed" ? 0 : dest.kind === "chair" ? 0.49 : 0.29) *
          dest.scale,
      ),
      y: cushion(dest),
    };
    if (up && !clear(goal, finish, true)) continue;
    const paths: Stop[][] = [[start, goal]];
    if (!clear(start, goal)) {
      paths.length = 0;
      for (let x = -3.4; x <= 3.5; x += 0.5)
        for (let z = -2.4; z <= 2.5; z += 0.5) {
          const bend = { x, y: 0, z };
          if (free(bend) && clear(start, bend) && clear(bend, goal))
            paths.push([start, bend, goal]);
        }
    }
    const length = (p: Stop[]) =>
      p.slice(1).reduce((d, v, i) => d + distance(p[i], v), 0);
    const points = paths.sort((a, b) => length(a) - length(b))[0];
    if (!points) continue;
    if (up) points.push(finish);
    return {
      pet: pet.id,
      target: dest.id,
      kind: dest.kind,
      points,
      distance: length(points),
    };
  }
}
export function position(trip: Outing, fraction: number) {
  let rest = trip.distance * fraction;
  for (let i = 1; i < trip.points.length; i++) {
    const from = trip.points[i - 1],
      to = trip.points[i],
      d = distance(from, to);
    if (rest <= d || i === trip.points.length - 1) {
      const u = d ? Math.min(1, rest / d) : 1;
      return {
        x: from.x + (to.x - from.x) * u,
        z: from.z + (to.z - from.z) * u,
        y: to.y * u + (to.y ? Math.sin(u * Math.PI) * 0.52 : 0),
      };
    }
    rest -= d;
  }
  return trip.points[0];
}
