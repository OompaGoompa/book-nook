import type { Library, Room } from "./model";
import { history, sum, dayKey } from "./sessions";
export const gifts: {
  id: string;
  title: string;
  cost: number;
  hint: string;
  symbol: string;
  theme?: Partial<Room>;
}[] = [
  {
    id: "scarf",
    title: "Mariner scarf",
    cost: 5,
    hint: "Choose it under Accessory when you visit a pet.",
    symbol: "✦",
  },
  {
    id: "celestial",
    title: "Celestial lounge",
    cost: 10,
    hint: "A midnight reading room with blue walls and golden stars.",
    symbol: "☾",
  },
  {
    id: "lantern",
    title: "Firefly lamp",
    cost: 15,
    hint: "A globe of floating fireflies. Place it on a desk or shelf.",
    symbol: "✺",
  },
  {
    id: "comet",
    title: "Comet blade",
    cost: 20,
    hint: "A crystal collectible for the weapons wall.",
    symbol: "✧",
  },
  {
    id: "solstice",
    title: "Solstice cabin",
    cost: 25,
    hint: "Warm oak, amber linen and a snowy Alpine window.",
    symbol: "❄",
  },
  {
    id: "fern",
    title: "Rain garden",
    cost: 8,
    hint: "A mossy conservatory looking out on rain.",
    symbol: "☂",
    theme: {
      wall: "#578076",
      paper: "Botanical",
      floor: "Birch",
      curtains: "#f0ce99",
      light: "Morning",
      scenery: "Evergreen",
      weather: "Rain",
    },
  },
  {
    id: "peach",
    title: "Peach orchard",
    cost: 12,
    hint: "Soft linen with a view of spring blossom.",
    symbol: "❀",
    theme: {
      wall: "#d99680",
      paper: "Plain",
      floor: "Honey oak",
      curtains: "#fbdcbd",
      light: "Morning",
      scenery: "Cherry blossom",
      weather: "Clear",
    },
  },
  {
    id: "loft",
    title: "Storm loft",
    cost: 18,
    hint: "Dark slate, copper drapes and distant lightning.",
    symbol: "ϟ",
    theme: {
      wall: "#4b5673",
      paper: "Stone",
      floor: "Slate",
      curtains: "#ce844a",
      light: "Night",
      scenery: "Alpine",
      weather: "Storm",
    },
  },
  {
    id: "tea",
    title: "Maple tea house",
    cost: 30,
    hint: "Lacquered wood and autumn leaves at dusk.",
    symbol: "❦",
    theme: {
      wall: "#9f6551",
      paper: "Botanical",
      floor: "Walnut",
      curtains: "#f6c964",
      light: "Evening",
      scenery: "Autumn",
      weather: "Clear",
    },
  },
  {
    id: "snow",
    title: "Polar dawn",
    cost: 45,
    hint: "An ice-blue study in the morning snow.",
    symbol: "❅",
    theme: {
      wall: "#9cbcc9",
      paper: "Stone",
      floor: "Birch",
      curtains: "#407f92",
      light: "Morning",
      scenery: "Alpine",
      weather: "Snow",
    },
  },
  {
    id: "indigo",
    title: "Indigo observatory",
    cost: 65,
    hint: "A violet star ceiling and rain over the treetops.",
    symbol: "✶",
    theme: {
      wall: "#59517e",
      paper: "Stars",
      floor: "Slate",
      curtains: "#bb98cd",
      light: "Night",
      scenery: "Evergreen",
      weather: "Rain",
    },
  },
  {
    id: "hibiscus",
    title: "Lantern festival",
    cost: 95,
    hint: "Wine-red walls and a golden cherry sunset.",
    symbol: "✿",
    theme: {
      wall: "#9d4b54",
      paper: "Stars",
      floor: "Walnut",
      curtains: "#ffb349",
      light: "Evening",
      scenery: "Cherry blossom",
      weather: "Clear",
    },
  },
  {
    id: "forest",
    title: "Ancient grove",
    cost: 150,
    hint: "Deep spruce walls and snow at midnight.",
    symbol: "♧",
    theme: {
      wall: "#26534d",
      paper: "Botanical",
      floor: "Honey oak",
      curtains: "#edaf62",
      light: "Night",
      scenery: "Evergreen",
      weather: "Snow",
    },
  },
];
export function ledger(d: Library, day = dayKey(new Date())) {
  const rows = history(d),
    minutes = Math.floor(sum(rows).seconds / 60);
  const read = Math.floor(sum(rows.filter((r) => r.day === day)).seconds / 60);
  const wins = d.rewards?.wins ?? 0,
    solves = d.rewards?.lastWin === day;
  const claimed = d.rewards?.claims ?? [],
    owned = d.rewards?.owned ?? [];
  const bonus = claimed.length * 5;
  const coins =
    minutes +
    wins * 3 +
    bonus -
    gifts.reduce((sum, g) => sum + (owned.includes(g.id) ? g.cost : 0), 0);
  return {
    minutes,
    read,
    wins,
    coins,
    owned,
    claimed: claimed.includes(day),
    ready: read >= 5 || solves,
    day,
    solves,
  };
}
function account(d: Library) {
  return (
    d.rewards ?? { owned: [], claims: [], wins: 0, clears: {}, lastWin: "" }
  );
}
export function earnWin(
  d: Library,
  key: string,
  level: number,
  day = dayKey(new Date()),
): Library {
  const r = account(d),
    clears: Record<string, number> = r.clears;
  if ((clears[key] ?? 0) > level) return d;
  return {
    ...d,
    rewards: {
      ...r,
      wins: r.wins + 1,
      lastWin: day,
      clears: { ...r.clears, [key]: level + 1 },
    },
  };
}
export function claim(d: Library, day = dayKey(new Date())): Library {
  const { ready, claimed } = ledger(d, day),
    r = account(d);
  return ready && !claimed
    ? { ...d, rewards: { ...r, claims: [...r.claims, day] } }
    : d;
}
export function redeem(d: Library, id: string): Library {
  const gift = gifts.find((g) => g.id === id),
    r = account(d);
  if (!gift || ledger(d).coins < gift.cost || r.owned.some((k) => k === id))
    return d;
  return { ...d, rewards: { ...r, owned: [...r.owned, id] } };
}
