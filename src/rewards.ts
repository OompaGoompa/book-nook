import type { Library } from "./model";
import { history, sum, dayKey } from "./sessions";
export const gifts = [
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
