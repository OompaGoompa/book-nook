import type { Book, Item } from "./model";

export const pets = {
  cat: {
    label: "Cat",
    name: "Maple",
    happy: "A very loud purr",
    snack: "Salmon bites",
  },
  dog: {
    label: "Dog",
    name: "Biscuit",
    happy: "Tail wagging",
    snack: "A crunchy biscuit",
  },
  bunny: {
    label: "Rabbit",
    name: "Clover",
    happy: "Happy ear wiggles",
    snack: "A sprig of parsley",
  },
};
export type Species = keyof typeof pets;
export function isPet(item: Item): item is Item & { kind: Species } {
  return Object.hasOwn(pets, item.kind);
}
export type Reaction = "Pet" | "Treat" | "Play" | "Nap" | "Wake";
export type Visit = { id: string; reaction: Reaction; tick: number };
export function pickBook(list: Book[], last?: string) {
  const pool = list.length > 1 ? list.filter((b) => b.id !== last) : list;
  const wanted = pool.filter((b) => b.status === "Want to read");
  const choices = wanted.length ? wanted : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}
