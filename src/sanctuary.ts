import type { Item, Room, Book } from "./model";
import { isPet } from "./companions";
import { progress } from "./media/Journal";

export const seating = (i: Item) =>
  ["chair", "sofa", "loveseat", "club"].includes(i.kind);
export function favoritePet(room: Room) {
  return room.items
    .filter(isPet)
    .sort((a, b) => (b.affection ?? 0) - (a.affection ?? 0))[0];
}
export type Seat = {
  id: string;
  pet?: string;
  reaction: number;
  gaze: { x: number; y: number; zoom: number };
};
export function sit(item: Item, room: Room): Seat {
  return {
    id: item.id,
    pet: favoritePet(room)?.id,
    reaction: 0,
    gaze: { x: 0, y: 0, zoom: 1 },
  };
}
export function readingOrder(books: Book[]) {
  return books
    .map((b) => {
      const reading = progress(b, false),
        audio = progress(b, true);
      return {
        book: b,
        reading,
        audio,
        stamp: Math.max(reading?.stamp ?? 0, audio?.stamp ?? 0),
        priority:
          Number(!!(b.audio || b.ebook)) * 2 + Number(b.status === "Reading"),
      };
    })
    .sort((a, b) => b.stamp - a.stamp || b.priority - a.priority);
}
