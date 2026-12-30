import type { Book, Item } from "./model";

export const pets = {
  cat: {
    color: "#df813d",
    height: 0.82,
    label: "Cat",
    name: "Maple",
    happy: "A very loud purr",
    snack: "Salmon bites",
  },
  dog: {
    color: "#c48c54",
    height: 0.75,
    label: "Dog",
    name: "Biscuit",
    happy: "Tail wagging",
    snack: "A crunchy biscuit",
  },
  husky: {
    color: "#62768d",
    height: 0.96,
    label: "Husky",
    name: "Koda",
    happy: "A tiny howl",
    snack: "Turkey bites",
  },
  otter: {
    color: "#885536",
    height: 0.78,
    label: "Otter",
    name: "Pebble",
    happy: "A cheerful squeak",
    snack: "Fish nuggets",
  },
  bunny: {
    color: "#efcca1",
    height: 1.04,
    label: "Rabbit",
    name: "Clover",
    happy: "Happy ear wiggles",
    snack: "A sprig of parsley",
  },
  fox: {
    color: "#de6830",
    height: 0.92,
    label: "Fox",
    name: "Ember",
    happy: "A little fox chirp",
    snack: "Blueberries",
  },
  panda: {
    color: "#fff1da",
    height: 0.82,
    label: "Panda",
    name: "Mochi",
    happy: "A sleepy cuddle",
    snack: "Bamboo shoots",
  },
  raccoon: {
    color: "#928e87",
    height: 0.82,
    label: "Raccoon",
    name: "Pip",
    happy: "A happy little trill",
    snack: "Apple slices",
  },
};
export type Species = keyof typeof pets;
export function isPet(item: Item): item is Item & { kind: Species } {
  return Object.hasOwn(pets, item.kind);
}
export type Reaction =
  "Pet" | "Treat" | "Play" | "High five" | "Dance" | "Nap" | "Wake";
export type Visit = { id: string; reaction: Reaction; tick: number };
export function pickBook(list: Book[], last?: string) {
  const pool = list.length > 1 ? list.filter((b) => b.id !== last) : list;
  const wanted = pool.filter((b) => b.status === "Want to read");
  const choices = wanted.length ? wanted : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}
