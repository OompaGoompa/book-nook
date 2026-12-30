import { test, expect } from "vitest";
import { sessionGate } from "./sessions";
test("qualify once after 20 active seconds and discard short previews", () => {
  const gate = sessionGate();
  expect(gate.take(19.9)).toBe(0);
  gate.reset();
  expect(gate.take(1)).toBe(0);
  expect(gate.take(19)).toBe(20);
  expect(gate.take(3)).toBe(3);
  gate.reset();
  expect(gate.take(3)).toBe(0);
});
