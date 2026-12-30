import { randomFor, shuffle } from "./levels";
const maze = [
  ".........##",
  ".###.###..#",
  "...#...##.#",
  "##.###....#",
  "...#...##.#",
  ".###.#.##..",
  ".....#...#.",
  ".#######.#.",
  "...#.....#.",
  "##.#.#####.",
  ".........#.",
].join("");
export const directions = [-1, -11, 11, 1];
export type Round = ReturnType<typeof startRound>;
// Randomized depth-first walk connects all 36 rooms by carving their shared walls.
export function labyrinth(level: number) {
  if (level === 0) return maze;
  const rng = randomFor(level + 427);
  const map = Array<string>(121).fill("#");
  function dig(pos: number) {
    map[pos] = ".";
    for (const d of shuffle([...directions], rng)) {
      const n = pos + d * 2;
      if (map[n] !== "#" || Math.abs((n % 11) - (pos % 11)) > 2) continue;
      map[pos + d] = ".";
      dig(n);
    }
  }
  dig(0);
  return map.join("");
}
export function startRound(level = 0) {
  const rng = randomFor(level + 127);
  const count = level ? 5 + Math.min(2, Math.floor(level / 5)) : 4;
  return {
    level,
    map: labyrinth(level),
    buffer: 0,
    points: 0,
    ended: false,
    won: false,
    dir: 1,
    heading: 1,
    trail: [59, 58, 57],
    star: level ? Math.floor(rng() * 44) : 62,
    position: 0,
    moves: 0,
    bricks: Array.from({ length: count * 7 }, (_, k) => k).filter(
      () => level === 0 || rng() > 0.21,
    ),
    x: 50,
    y: 84,
    dx: level ? (rng() > 0.5 ? 1 : -1) * (0.45 + rng() * 0.44) : 0.67,
    dy: -1.16,
    paddle: 50,
    lives: 3,
  };
}
export function steer(s: Round, game: number, dir: number) {
  if (s.ended) return s;
  if (game === 1) {
    if (dir === s.dir || dir === -s.dir) return s;
    return s.dir !== s.heading ? { ...s, buffer: dir } : { ...s, dir };
  }
  if (game === 2)
    return {
      ...s,
      paddle: Math.max(13, Math.min(87, s.paddle + Math.sign(dir) * 10)),
    };
  const position = s.position + dir;
  if (
    s.map[position] !== "." ||
    Math.abs((position % 11) - (s.position % 11)) > 1
  )
    return s;
  const won = position === 120;
  return {
    ...s,
    position,
    moves: s.moves + 1,
    won,
    ended: won,
    points: won ? Math.max(1, 150 - (s.moves + 1)) : 0,
  };
}
export function crawl(s: Round) {
  const head = s.trail[0] + s.dir,
    ate = head === s.star;
  const trail = ate ? s.trail : s.trail.slice(0, -1);
  if (
    head < 0 ||
    head >= 121 ||
    Math.abs((head % 11) - (s.trail[0] % 11)) > 1 ||
    trail.includes(head)
  )
    return { ...s, ended: true };
  const next = [head, ...trail],
    won = next.length >= 8 + Math.min(14, s.level);
  let star = s.star;
  if (ate && !won) {
    star = (star * 13 + next.length * 7) % 121;
    while (next.includes(star)) star = (star + 1) % 121;
  }
  return {
    ...s,
    won,
    ended: won,
    heading: s.dir,
    dir: s.buffer || s.dir,
    buffer: 0,
    trail: next,
    star,
    points: s.points + Number(ate) * 10,
  };
}
export function rebound(s: Round, dt = 1) {
  let { x, y, dx, dy, bricks, lives, points } = s;
  if (x + dx * dt < 2 || x + dx * dt > 98) dx = -dx;
  if (y + dy * dt < 2) dy = -dy;
  if (
    dy > 0 &&
    y < 88 &&
    y + dy * dt >= 88 &&
    Math.abs(x + dx * dt - s.paddle) < 15
  ) {
    dy = -dy;
    dx = Math.min(1.2, Math.max(-1.2, (x + dx * dt - s.paddle) * 0.094));
  }
  if (Math.abs(dx) < 0.08) dx = dx < 0 ? -0.08 : 0.08;
  x += dx * dt;
  y += dy * dt;
  const hit = bricks.find(
    (k) =>
      Math.abs(11 + (k % 7) * 13 - x) < 7.35 &&
      Math.abs(10 + Math.floor(k / 7) * 7 - y) < 4.45,
  );
  if (hit !== undefined) {
    bricks = bricks.filter((k) => k !== hit);
    const center = 11 + (hit % 7) * 13;
    if (Math.abs(x - dx * dt - center) > 7.35) dx = -dx;
    else dy = -dy;
    points += 10;
  }
  if (y > 102) {
    lives--;
    x = s.paddle;
    y = 84;
    dy = -1.16;
    dx = x > 50 ? -0.67 : 0.67;
  }
  return {
    ...s,
    x,
    y,
    dx,
    dy,
    bricks,
    lives,
    points,
    won: !bricks.length,
    ended: !bricks.length || !lives,
  };
}
