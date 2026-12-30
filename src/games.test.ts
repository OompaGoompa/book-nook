import { expect, test } from "vitest";
import { initial, newRoom, piece } from "./sample";
import { place } from "./placement";
import { migrate } from "./model";
import { trace, trails, fresh, solved, pour, valid, recipe } from "./puzzles";
import { startRound, crawl, rebound, steer } from "./arcade";
import { initialRack } from "./scene/relics";
test("old tables accept puzzle boxes and carry them when moved", () => {
  const r = newRoom();
  const table = r.items.find((i) => i.kind === "table")!;
  r.items = r.items
    .filter((i) => i.kind !== "puzzle")
    .map((i) =>
      i.kind === "mug" ? { ...i, x: table.x + 0.128, scale: 0.83 } : i,
    );
  const next = place(r, piece("puzzle"), true, true)!;
  const box = next.items.at(-1)!;
  expect(box.parent).toBe(table.id);
  expect(box.y).toBeCloseTo(table.scale * 0.87);
  const moved = place(next, { ...table, x: table.x - 0.55 }, false)!;
  expect(moved.items.at(-1)?.x).toBeCloseTo(box.x - 0.55);
});
test("game data survives backup migration and old libraries still open", () => {
  const d = initial(),
    cave = newRoom("Man Cave", "cave");
  d.rooms.push(cave);
  const legacy = migrate(JSON.parse(JSON.stringify(d)));
  expect(
    legacy.rooms[1].items.find((i) => i.kind === "armory")?.rack,
  ).toBeUndefined();
  cave.items.find((i) => i.kind === "armory")!.rack = [
    initialRack[2],
    null,
    { design: 4, finish: 3 },
  ];
  cave.items.find((i) => i.kind === "nova")!.favoriteGame = 3;
  d.scores = { "Moon maze": 130 };
  d.puzzles = { "box-1": { board: [[0, 1]], level: 1 } };
  d.puzzleMode = { box: 1 };
  expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d);
});
test("all trail layouts solve with no intersections and allow backtracking", () => {
  for (let level = 0; level < 24; level++) {
    const routes = trails(level);
    let board = fresh(0, level);
    routes.forEach((path, i) =>
      path.forEach((cell, k) => {
        board = trace(routes, board, i, cell, k === 0).paths;
      }),
    );
    expect(solved(0, level, board)).toBe(true);
    expect(valid(0, level, board)).toBe(true);
  }
  const r = trails(0),
    paths = [[0, 1], [5, 6], [], []];
  expect(trace(r, paths, 0, 6, false).paths).toBe(paths);
  expect(trace(r, paths, 0, 0, false).paths[0]).toEqual([0]);
});
test("all paint targets and image pieces can be completed", () => {
  for (let i = 0; i < 45; i++) {
    expect(solved(1, i, [[...recipe(i)].reverse()])).toBe(true);
    const board = fresh(2, i);
    expect(valid(2, i, board)).toBe(true);
    expect(solved(2, i, board)).toBe(false);
    board[0].sort();
    expect(solved(2, i, board)).toBe(true);
  }
});
test("gem sort starts with solvable jars", () => {
  for (let level = 0; level < 3; level++) {
    const seen = new Set<string>();
    const queue = [fresh(3, level)];
    let win = false;
    while (queue.length && !win) {
      const b = queue.shift()!;
      if (solved(3, level, b)) {
        win = true;
        break;
      }
      const key = b
        .map((j) => j.join(""))
        .sort()
        .join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 5; k++) {
          const next = pour(b, j, k);
          if (next !== b) queue.push(next);
        }
    }
    expect(win).toBe(true);
  }
});
test("cabinet controls respect walls, collisions and scores", () => {
  let round = startRound();
  expect(steer(round, 1, -1)).toBe(round);
  for (let i = 0; i < 3; i++) round = crawl(round);
  expect(round.points).toBe(10);
  expect(round.trail).toHaveLength(4);
  round = startRound();
  for (let i = 0; i < 50; i++) round = rebound(round);
  expect(round.points).toBeGreaterThan(0);
  expect(rebound({ ...round, y: 102, dy: 1, lives: 1 }).ended).toBe(true);
  round = startRound();
  expect(steer(round, 3, -1)).toBe(round);
  for (const step of "RRRRDDRRDRRRDDRDDDDD")
    round = steer(round, 3, step === "R" ? 1 : 11);
  expect(round.won).toBe(true);
  expect(round.points).toBe(130);
});
