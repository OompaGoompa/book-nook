import type { Library } from "./model";
// Ignore previews. Once qualified, release the initial seconds exactly once.
export function sessionGate() {
  let pending = 0;
  return {
    reset() {
      pending = 0;
    },
    take(seconds: number) {
      if (!(seconds > 0) || !Number.isFinite(seconds)) return 0;
      if (pending < 0) return seconds;
      pending += seconds;
      if (pending < 20) return 0;
      const value = pending;
      pending = -1;
      return value;
    },
  };
}
export const dayKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export function totals(minutes: Record<string, number> = {}, now = new Date()) {
  const today = dayKey(now),
    date = new Date(now);
  if (!minutes[today]) date.setDate(date.getDate() - 1);
  let streak = 0;
  while (minutes[dayKey(date)]) {
    streak++;
    date.setDate(date.getDate() - 1);
  }
  const month = Object.entries(minutes).reduce(
    (n, [key, v]) => (key.startsWith(today.slice(0, 7)) ? n + v : n),
    0,
  );
  return { today: minutes[today] ?? 0, streak, month };
}

// One record per book and local calendar day. Old chair minutes are retained
// separately since 1.9 didn't record which book was open.
export type Activity = NonNullable<Library["activity"]>[number];
export type Entry = {
  book: string;
  kind: "read" | "listen";
  end: number;
  seconds: number;
};
export function history(d: Library): Activity[] {
  return [
    ...Object.entries(d.minutes ?? {}).map(([day, m]) => ({
      day,
      book: "",
      read: m * 60,
      listen: 0,
      last: 0,
    })),
    ...(d.activity ?? []),
  ];
}
export function sum(rows: Activity[]) {
  let read = 0,
    listen = 0;
  for (const row of rows) {
    read += row.read;
    listen += row.listen;
  }
  return { read, listen, seconds: read + listen };
}
export function byDay(rows: Activity[]) {
  const days: Record<string, number> = {};
  for (const row of rows)
    days[row.day] = (days[row.day] ?? 0) + row.read + row.listen;
  return days;
}
export function addTime(
  d: Library,
  events: Entry[],
  pet?: string,
  receipt?: string,
) {
  if (receipt && receipt === d.timeReceipt) return d;
  const rows = new Map(
    (d.activity ?? []).map((row) => [row.day + "/" + row.book, row]),
  );
  const prior = sum(d.activity ?? []).seconds;
  for (const { book, kind, end, seconds } of events) {
    if (
      !Number.isFinite(seconds) ||
      !Number.isFinite(end) ||
      seconds <= 0 ||
      seconds > 86400
    )
      continue;
    let start = end - seconds * 1000;
    while (start < end) {
      const date = new Date(start),
        day = dayKey(date);
      date.setHours(24, 0, 0, 0);
      const stop = Math.min(end, date.getTime());
      if (!(stop > start)) break;
      const key = day + "/" + book;
      const old = rows.get(key) ?? { book, day, read: 0, listen: 0, last: 0 };
      rows.set(key, {
        ...old,
        [kind]: old[kind] + (stop - start) / 1000,
        last: Math.max(old.last, stop),
      });
      start = stop;
    }
  }
  const activity = Array.from(rows.values());
  const hearts =
    Math.floor(sum(activity).seconds / 300) - Math.floor(prior / 300);
  return {
    ...d,
    activity,
    timeReceipt: receipt ?? d.timeReceipt,
    rooms:
      pet && hearts
        ? d.rooms.map((r) =>
            r.id === d.active
              ? {
                  ...r,
                  items: r.items.map((i) =>
                    i.id === pet
                      ? { ...i, affection: (i.affection ?? 0) + hearts }
                      : i,
                  ),
                }
              : r,
          )
        : d.rooms,
  };
}
export function duration(s: number) {
  const n = Math.max(0, Math.floor(s));
  const hours = Math.floor(n / 3600),
    mins = Math.floor(n / 60) % 60;
  return hours
    ? hours + "h " + mins + "m"
    : mins
      ? mins + "m" + (n % 60 ? " " + (n % 60) + "s" : "")
      : n + "s";
}
export function period(rows: Activity[], range: string, date = new Date()) {
  const today = dayKey(date);
  const first = new Date(date);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  return rows.filter(
    (r) =>
      r.day <= today &&
      (range === "Today"
        ? r.day === today
        : range === "Week"
          ? r.day >= dayKey(first)
          : range === "Month"
            ? r.day.startsWith(today.slice(0, 7))
            : range === "Year"
              ? r.day.startsWith(today.slice(0, 4))
              : true),
  );
}
export function playedSeconds(wall: number, movement: number, speed: number) {
  const seconds = movement / speed;
  return wall > 0 && seconds > 0 && seconds <= wall + 0.35
    ? Math.min(wall, seconds)
    : 0;
}
