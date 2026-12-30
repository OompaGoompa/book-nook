import { liquidLevel, randomFor, shuffle, winding, colorCount } from "./levels";
// Each trail layout is defined by a complete solution. Only its ends are shown.
const routes = [
  [
    [0, 1, 2, 7, 12],
    [5, 6, 11, 16, 17, 18],
    [3, 4, 9, 8, 13, 14, 19, 24],
    [10, 15, 20, 21, 22, 23],
  ],
  [
    [0, 5, 10, 15, 20, 21, 22, 23],
    [1, 6, 11, 16, 17, 18, 19],
    [2, 3, 4, 9, 14],
    [7, 8, 13, 12],
  ],
  [
    [0, 1, 2, 3, 4, 9, 14, 19, 24, 23, 22],
    [5, 6, 7, 8, 13, 18, 17],
    [10, 15, 20, 21, 16, 11, 12],
  ],
];
export function trails(level: number) {
  if (level >= 3) return winding(level);
  return routes[level % routes.length].map((path) =>
    path.map((cell) => {
      let x = cell % 5,
        y = Math.floor(cell / 5);
      if (Math.floor(level / routes.length) % 2) x = 4 - x;
      for (let j = 0; j < Math.floor(level / 6) % 4; j++) [x, y] = [4 - y, x];
      return y * 5 + x;
    }),
  );
}
export const ends = (p: number[]) => [p[0], p[p.length - 1]];
function neighbor(a: number, b: number) {
  return (
    Math.abs((a % 5) - (b % 5)) +
      Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) ===
    1
  );
}
export function trace(
  routes: number[][],
  paths: number[][],
  active: number,
  cell: number,
  start: boolean,
) {
  const pin = routes.findIndex((route) => ends(route).includes(cell));
  const owner = paths.findIndex((path) => path.includes(cell));
  const line = paths[active] || [];
  const replace = (id: number, p: number[]) => ({
    paths: paths.map((old, i) => (id === i ? p : old)),
    active: id,
  });
  if (active >= 0 && line.length && neighbor(line[line.length - 1], cell)) {
    if (owner === active && cell === line[line.length - 2])
      return replace(active, line.slice(0, -1));
    if (
      owner < 0 &&
      (pin < 0 || pin === active) &&
      !(line.length > 1 && ends(routes[active]).includes(line[line.length - 1]))
    )
      return replace(active, [...line, cell]);
  }
  if (start && pin >= 0) return replace(pin, [cell]);
  if (start && owner >= 0)
    return replace(
      owner,
      paths[owner].slice(0, paths[owner].indexOf(cell) + 1),
    );
  return { paths, active };
}
export const pigments = [
  [229, 65, 94],
  [255, 197, 47],
  [49, 120, 233],
];
export function blend(drops: number[]) {
  if (!drops.length) return "#fff9ee";
  return (
    "rgb(" +
    [0, 1, 2]
      .map((k) =>
        Math.round(
          drops.reduce((s, d) => s + pigments[d][k], 0) / drops.length,
        ),
      )
      .join(",") +
    ")"
  );
}
export function recipe(level: number) {
  if (level >= 9) {
    const n = Math.min(12, 4 + Math.floor(level / 10));
    const random = randomFor(level + 76);
    return [
      level % 3,
      (level + 1) % 3,
      ...Array.from({ length: n - 2 }, () => Math.floor(random() * 3)),
    ];
  }
  return [
    [0, 1],
    [1, 2],
    [0, 2],
    [1, 1, 2],
    [2, 2, 0],
    [0, 0, 1, 2],
    [1, 2, 2, 2],
    [0, 0, 0, 1, 1],
    [0, 2, 2, 1, 1],
  ][level % 9];
}
export const modes = [
  "Star trails",
  "Paint studio",
  "Postcards",
  "Gem sort",
  "Water sort",
];
export function fresh(mode: number, level: number) {
  if (mode === 4) return liquidLevel(level).board;
  if (mode === 3 && level > 2) return liquidLevel(level + 51, 3).board;
  if (mode === 0) return trails(level).map(() => [] as number[]);
  if (mode === 1) return [[]];
  if (mode === 2) {
    if (level > 0) {
      const shuffled = shuffle(
        Array.from({ length: 9 }, (_, k) => k),
        randomFor(level + 789),
      );
      if (shuffled.every((v, i) => v === i)) shuffled.reverse();
      return [shuffled];
    }
    const tiles = Array.from(
      { length: 9 },
      (_, i) => (i * [2, 4, 5, 7, 8][level % 5] + level + 4) % 9,
    );
    return [tiles];
  }
  return [
    ...[
      [
        [0, 1, 2, 0],
        [1, 2, 0, 1],
        [2, 0, 1, 2],
      ],
      [
        [2, 1, 0, 1],
        [2, 0, 2, 0],
        [1, 0, 1, 2],
      ],
      [
        [2, 2, 0, 1],
        [1, 2, 1, 0],
        [2, 1, 0, 0],
      ],
    ][level % 3].map((stack) => [...stack]),
    [],
    [],
  ];
}
export function solved(mode: number, level: number, board: number[][]) {
  if (mode === 0)
    return trails(level).every(
      (route, i) =>
        board[i].length >= 2 &&
        ends(route).every((cell) => ends(board[i]).includes(cell)),
    );
  if (mode === 1)
    return (
      board[0].length === recipe(level).length &&
      blend(board[0]) === blend(recipe(level))
    );
  if (mode === 2) return board[0].every((t, i) => t === i);
  return board.every(
    (jar) => !jar.length || (jar.length === 4 && new Set(jar).size === 1),
  );
}
export function pour(board: number[][], from: number, to: number) {
  const dest = board[to],
    origin = board[from],
    gem = origin.at(-1);
  if (
    from === to ||
    gem === undefined ||
    dest.length === 4 ||
    (dest.length && dest.at(-1) !== gem)
  )
    return board;
  return board.map((a, i) =>
    i === from ? a.slice(0, -1) : i === to ? [...a, gem] : a,
  );
}
export function valid(mode: number, level: number, board: number[][]) {
  if (board.length !== fresh(mode, level).length) return false;
  const all = board.flat();
  if (mode === 0)
    return (
      new Set(all).size === all.length &&
      board.every((p, i) => !p.length || ends(trails(level)[i]).includes(p[0]))
    );
  if (mode === 2)
    return (
      all.length === 9 && new Set(all).size === 9 && all.every((n) => n < 9)
    );
  if (mode === 4)
    return (
      board.every((j) => j.length <= 4) &&
      Array.from({ length: colorCount(level) }, (_, i) => i).every(
        (c) => all.filter((n) => n === c).length === 4,
      ) &&
      all.length === colorCount(level) * 4
    );
  if (all.some((n) => n >= 3)) return false;
  return mode === 1
    ? all.length <= recipe(level).length
    : board.every((p) => p.length <= 4) &&
        [0, 1, 2].every((k) => all.filter((n) => n === k).length === 4);
}
