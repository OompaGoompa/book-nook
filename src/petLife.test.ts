import { it, expect } from "vitest";
import { piece, newRoom } from "./sample";
import { routine, rememberVisit, historyOf, listeningSpot } from "./petLife";
import { outing } from "./roam";
import { remove } from "./placement";
it("remembers both friends, learns a favorite and forgets removed pets", () => {
  const cat = piece("cat", 0, 1),
    dog = piece("husky", -2, 0);
  let r = { ...newRoom(), items: [cat, dog] };
  const plan = outing(r, cat, dog)!;
  for (let n = 0; n < 3; n++) r = rememberVisit(r, plan);
  expect(historyOf(r, dog.id, cat.id)).toBe(3);
  expect(routine(r, cat, 13).target).toBe(dog.id);
  expect(routine(r, cat, 22).target).toBe("petbed");
  expect(remove(r, dog).friendships).toEqual([]);
});
it("listening chooses an accessible seat without moving furniture", () => {
  const room = newRoom(),
    snapshot = JSON.stringify(room);
  expect(listeningSpot(room)).toMatchObject({ kind: "chair", stay: true });
  expect(JSON.stringify(room)).toBe(snapshot);
});
