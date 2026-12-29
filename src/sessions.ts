import { activeRoom, current, save } from "./storage";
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
export function recordMinute(pet?: string) {
  const d = current(),
    room = activeRoom(d),
    day = dayKey(new Date());
  const minutes = { ...d.minutes, [day]: (d.minutes?.[day] ?? 0) + 1 };
  save({
    ...d,
    minutes,
    rooms: pet
      ? d.rooms.map((r) =>
          r === room
            ? {
                ...r,
                items: r.items.map((i) =>
                  i.id === pet
                    ? { ...i, affection: (i.affection ?? 0) + 1 }
                    : i,
                ),
              }
            : r,
        )
      : d.rooms,
  });
}
