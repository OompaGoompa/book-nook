import type { Room, Item } from "./model";
import { isPet, pets } from "./companions";
import { outing, perch, type Outing } from "./roam";

export const friendLevel = (count: number) =>
  count >= 7
    ? "Best pals"
    : count >= 3
      ? "Close friends"
      : count
        ? "New friends"
        : "First meeting";
export function historyOf(room: Room, a: string, b: string) {
  return (
    room.friendships?.find(
      (f) => (f.a === a && f.b === b) || (f.a === b && f.b === a),
    )?.visits ?? 0
  );
}
export function rememberVisit(room: Room, trip: Outing): Room {
  if (
    trip.target === trip.pet ||
    ![trip.target, trip.pet].every((id) =>
      room.items.some((p) => p.id === id && isPet(p)),
    )
  )
    return room;
  const [a, b] = [trip.pet, trip.target].sort();
  const visits = historyOf(room, a, b) + 1;
  return {
    ...room,
    friendships: [
      ...(room.friendships ?? []).filter(
        (f) => !((f.a === a && f.b === b) || (f.a === b && f.b === a)),
      ),
      { a, b, visits },
    ],
  };
}
export function routine(room: Room, pet: Item, hour = new Date().getHours()) {
  const best = room.items
    .filter(isPet)
    .filter((o) => o !== pet && !o.parent)
    .sort(
      (a, b) => historyOf(room, pet.id, b.id) - historyOf(room, pet.id, a.id),
    )[0];
  if (hour >= 21 || hour < 6)
    return { target: "petbed", label: "Bedtime snuggles" };
  if (hour < 9) return { target: "bowl", label: "Breakfast time" };
  if (best && historyOf(room, pet.id, best.id) >= 3)
    return {
      target: best.id,
      label: "Loves playing with " + (best.petName || pets[best.kind].name),
    };
  if (pet.nature === "Sleepy")
    return { target: "petbed", label: "Loves a warm bed" };
  if (pet.nature === "Playful" || pet.kind === "husky")
    return { target: "toy", label: "Chases yarn" };
  if (pet.kind === "otter")
    return { target: "mouse", label: "Loves the felt mouse" };
  return { target: "bowl", label: "Follows the treats" };
}
export function listeningSpot(room: Room) {
  const residents = room.items
    .filter(isPet)
    .sort((a, b) => (b.affection ?? 0) - (a.affection ?? 0));
  const stops = room.items
    .filter((o) => perch(o.kind))
    .sort((a, b) => Number(b.kind === "petbed") - Number(a.kind === "petbed"));
  for (const pet of residents)
    for (const dest of stops) {
      const plan = outing(room, pet, dest);
      if (plan) return { ...plan, stay: true };
    }
}
