import { labyrinth, crawl, startRound, steer } from "./arcade";
import { test, expect } from "vitest";
import { waterPour, liquidLevel } from "./levels";
import { fresh, valid, solved, trails, trace } from "./puzzles";
test("The first 2,000 water sort boards can be completed with legal grouped pours", () => {
  const seen = new Set();
  for (let level = 0; level < 2000; level++) {
    const { board, solution } = liquidLevel(level);
    let b = board;
    seen.add(JSON.stringify(board));
    if (!valid(4, level, b) || solved(4, level, b))
      throw new Error("invalid " + level);
    for (const [from, to] of solution) {
      const next = waterPour(b, from, to);
      if (next === b)
        throw new Error("stuck " + JSON.stringify({ level, from, to, b }));
      b = next;
    }
    if (!solved(4, level, b)) throw new Error("unsolved " + level);
  }
  expect(seen.size).toBe(2000);
});
test("pour stops at capacity and does not mix colors", () => {
  const b = [[0, 0, 1, 1], [1, 1, 1], [0], []];
  expect(waterPour(b, 0, 1)).toEqual([[0, 0, 1], [1, 1, 1, 1], [0], []]);
  expect(waterPour(b, 0, 2)).toBe(b);
  expect(waterPour(b, 0, 3)).toEqual([[0, 0], [1, 1, 1], [0], [1, 1]]);
});
test("a thousand mazes stay connected and quick turns are buffered", () => {
  const unique = new Set();
  for (let level = 0; level < 1000; level++) {
    const map = labyrinth(level);
    unique.add(map);
    const seen = new Set([0]);
    for (const cell of seen) {
      for (const dir of [1, -1, 11, -11]) {
        const next = cell + dir;
        if (map[next] === "." && Math.abs((next % 11) - (cell % 11)) <= 1)
          seen.add(next);
      }
    }
    if (!seen.has(120)) throw Error("no route " + level);
  }
  expect(unique.size).toBe(1000);
  const queued = steer(steer(startRound(), 1, -11), 1, -1);
  expect(crawl(crawl(queued)).trail.slice(0, 3)).toEqual([47, 48, 59]);
});
test("generated routes can all be drawn", () => {
  const unique = new Set();
  for (let level = 0; level < 1000; level++) {
    const r = trails(level);
    unique.add(JSON.stringify(r.map((p) => [p[0], p.at(-1)])));
    let b = fresh(0, level);
    r.forEach((line, i) =>
      line.forEach((cell, k) => {
        b = trace(r, b, i, cell, k === 0).paths;
      }),
    );
    if (!solved(0, level, b)) throw new Error("unsolved " + level);
  }
  expect(unique.size).toBeGreaterThan(950);
});
