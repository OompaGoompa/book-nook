export const maze = [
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
export function startRound() {
  return {
    points: 0,
    ended: false,
    won: false,
    dir: 1,
    heading: 1,
    trail: [59, 58, 57],
    star: 62,
    position: 0,
    moves: 0,
    bricks: Array.from({ length: 28 }, (_, k) => k),
    x: 50,
    y: 84,
    dx: 0.67,
    dy: -1.16,
    paddle: 50,
    lives: 3,
  };
}
export function steer(s: Round, game: number, dir: number) {
  if (s.ended) return s;
  if (game === 1) return dir !== -s.heading ? { ...s, dir } : s;
  if (game === 2)
    return {
      ...s,
      paddle: Math.max(13, Math.min(87, s.paddle + Math.sign(dir) * 10)),
    };
  const position = s.position + dir;
  if (
    maze[position] !== "." ||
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
    won = next.length === 121;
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
    trail: next,
    star,
    points: s.points + Number(ate) * 10,
  };
}
export function rebound(s: Round) {
  let { x, y, dx, dy, bricks, lives, points } = s;
  if (x + dx < 2 || x + dx > 98) dx = -dx;
  if (y + dy < 2) dy = -dy;
  if (dy > 0 && y < 88 && y + dy >= 88 && Math.abs(x + dx - s.paddle) < 15) {
    dy = -dy;
    dx = Math.min(1.2, Math.max(-1.2, (x + dx - s.paddle) * 0.094));
  }
  x += dx;
  y += dy;
  const hit = bricks.find(
    (k) =>
      Math.abs(11 + (k % 7) * 13 - x) < 7.35 &&
      Math.abs(10 + Math.floor(k / 7) * 7 - y) < 4.45,
  );
  if (hit !== undefined) {
    bricks = bricks.filter((k) => k !== hit);
    dy = -dy;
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
