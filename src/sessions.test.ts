import { expect, test } from "vitest";
import {
  dayKey,
  totals,
  addTime,
  history,
  playedSeconds,
  period,
  sum,
} from "./sessions";

import { initial } from "./sample";
import { migrate } from "./model";

test("start in 1.9, split midnight and replay a native receipt after relaunch", () => {
  const d = { ...initial(), minutes: { "2027-01-01": 3 } };
  const end = new Date(2027, 0, 2, 0, 0, 15).getTime();
  const entry = { book: "novel", kind: "listen" as const, seconds: 45, end };
  const next = migrate(addTime(d, [entry], undefined, "native-id"));
  expect(addTime(next, [entry], undefined, "native-id")).toBe(next);
  expect(sum(history(next))).toEqual({ read: 180, listen: 45, seconds: 225 });
  expect(sum(period(history(next), "Today", new Date(end))).listen).toBe(15);
  expect(sum(period(history(next), "Month", new Date(end))).seconds).toBe(225);
});
test("audio time uses real movement and excludes jumps and stalls", () => {
  expect(playedSeconds(10, 20, 2)).toBe(10);
  expect(playedSeconds(10, 6, 1)).toBe(6);
  expect(playedSeconds(10, 0, 1)).toBe(0);
  expect(playedSeconds(1, 16, 1)).toBe(0);
  expect(playedSeconds(3, -15, 1)).toBe(0);
});
test("five minutes across a paper book and recording count once toward friendship", () => {
  const d = initial(),
    pet = d.rooms[0].items.find((i) => i.kind === "cat")!;
  const end = Date.now();
  const result = addTime(
    d,
    [
      { book: "a", kind: "read", end: end - 100000, seconds: 200 },
      { book: "b", kind: "listen", end, seconds: 100 },
    ],
    pet.id,
  );
  expect(result.rooms[0].items.find((i) => i.id === pet.id)?.affection).toBe(
    (pet.affection ?? 0) + 1,
  );
});

test("reading streak crosses a year boundary without counting last month's minutes", () => {
  const morning = new Date(2027, 0, 2, 0, 5);
  expect(dayKey(morning)).toBe("2027-01-02");
  const entries = { "2026-12-31": 25, "2027-01-01": 10 };
  expect(totals(entries, morning)).toEqual({ today: 0, streak: 2, month: 10 });
  expect(totals({ ...entries, "2027-01-02": 5 }, morning)).toEqual({
    today: 5,
    streak: 3,
    month: 15,
  });
  expect(totals(entries, new Date(2027, 0, 3)).streak).toBe(0);
});
