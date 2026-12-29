import { expect, test, vi } from "vitest";
import { dayKey, totals } from "./sessions";

vi.mock("./storage", () => ({}));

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
