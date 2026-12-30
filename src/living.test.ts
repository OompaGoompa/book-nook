import { it, expect } from "vitest";
import { initial, newRoom, piece } from "./sample";
import { migrate } from "./model";
import { addTime, dayKey } from "./sessions";
import { claim, redeem, ledger, earnWin } from "./rewards";
import { position, outing, cushion } from "./roam";
import { place } from "./placement";

it("counts combined reading and listening, and credits bonuses once", () => {
  const date = new Date(2026, 11, 29, 12),
    day = dayKey(date);
  const d = addTime(initial(), [
    { kind: "listen", book: "a", seconds: 240, end: +date },
    { kind: "read", book: "b", seconds: 60, end: +date },
  ]);
  expect(ledger(d, day)).toMatchObject({ coins: 5, ready: true });
  const bonus = claim(d, day);
  expect(claim(bonus, day)).toBe(bonus);
  expect(redeem(bonus, "comet")).toBe(bonus);
  const got = redeem(bonus, "scarf");
  expect(redeem(got, "scarf")).toBe(got);
  expect(ledger(migrate(JSON.parse(JSON.stringify(got))), day)).toMatchObject({
    coins: 5,
    owned: ["scarf"],
    claimed: true,
  });
  const win = earnWin(got, "paint", 1, day);
  expect(earnWin(win, "paint", 1, day)).toBe(win);
  expect(ledger(win, "2026-12-30")).toMatchObject({
    coins: 8,
    ready: false,
    claimed: false,
  });
});
for (const template of [undefined, "cave"] as const) {
  it(
    "reaches a cushion and displays a cover in " + (template ?? "reading room"),
    () => {
      const room = newRoom("Main", template);
      const cat = room.items.find((i) => i.kind === "cat")!;
      const seat = room.items.find((i) => ["chair", "club"].includes(i.kind))!;
      const trip = outing(room, cat, seat);
      expect(trip).toBeDefined();
      expect(position(trip!, 1).y).toBeCloseTo(cushion(seat));
      expect(position(trip!, 0).x).toBeCloseTo(cat.x);
      const stand = { ...piece("stand"), displayBook: "demo" };
      const next = place(room, stand, true, true);
      expect(next?.items.find((i) => i.id === stand.id)?.parent).toBe(
        room.items.find((i) => i.kind === "table")?.id,
      );
    },
  );
}
it("pets can use beds but won't pass through a barricade", () => {
  const pet = piece("cat", 0, 2),
    bed = piece("petbed", 0, -2);
  const room = { ...newRoom(), items: [pet, bed] };
  expect(outing(room, pet, bed)?.kind).toBe("petbed");
  room.items.push({ ...piece("shelf"), width: 7.8 });
  expect(outing(room, pet, bed)).toBeUndefined();
});
