import { paired } from "./doors";
import Dexie from "dexie";
import { create } from "zustand";
import { initial } from "./sample";
import { iphone, phoneStorage } from "./platform";
import { migrate, type Library, type Room } from "./model";
function webStorage() {
  const db = new Dexie("BookNook");
  db.version(1).stores({ libraries: "" });
  return db.table<Library, string>("libraries");
}
const table = iphone ? phoneStorage : webStorage();
type History = { rooms: Room[]; active: string };
interface State {
  data: Library | null;
  undo: History[];
  redo: History[];
  error: string;
  rewardWrite?: { key: string; before: Library["rewards"] };
}
export const useStore = create<State>(() => ({
  data: null,
  undo: [],
  redo: [],
  error: "",
}));
export async function boot() {
  try {
    const raw = await table.get("current");
    const data = raw ? migrate(raw) : initial();
    if (!raw || (raw as { version?: number }).version !== data.version)
      await table.put(data, "current");
    useStore.setState({ data });
  } catch {
    useStore.setState({
      error:
        "Could not open your local library. Check site storage permissions and reload.",
    });
  }
}
export const current = () => useStore.getState().data!;
export const activeRoom = (d: Library) =>
  d.rooms.find((r) => r.id === d.active)!;
export function save(
  data: Library,
  mode: "layout" | "reset" | "keep" = "keep",
  persisted?: (success: boolean) => void,
) {
  const s = useStore.getState();
  const history =
    mode === "layout"
      ? { undo: [...s.undo.slice(-39), snapshot(current())], redo: [] }
      : mode === "reset"
        ? { undo: [], redo: [] }
        : {};
  useStore.setState({ data, ...history });
  table
    .put(data, "current")
    .then(() => persisted?.(true))
    .catch(() => {
      persisted?.(false);
      useStore.setState({
        error:
          "Could not save changes. Export a backup before leaving and check available storage.",
      });
    });
}
// Keep the displayed balance and unlocks on the last confirmed transaction.
export function buyOrClaim(
  key: string,
  change: (data: Library) => Library,
  done: (ok: boolean) => void,
) {
  if (useStore.getState().rewardWrite) return;
  const data = current(),
    next = change(data);
  if (next === data) return;
  const write = { key, before: data.rewards };
  useStore.setState({ rewardWrite: write });
  save(next, "keep", (ok) => {
    if (useStore.getState().rewardWrite !== write) return;
    const latest = current();
    useStore.setState({
      rewardWrite: undefined,
      ...(!ok && latest.rewards === next.rewards
        ? { data: { ...latest, rewards: write.before } }
        : {}),
    });
    done(ok);
  });
}
const snapshot = ({ rooms, active }: Library) => ({ rooms, active });
export async function restore(data: Library) {
  await table.put(data, "current");
  useStore.setState({
    data,
    undo: [],
    redo: [],
    error: "",
    rewardWrite: undefined,
  });
}
export function edit(room: Room) {
  const d = current();
  save(
    { ...d, rooms: paired(d.rooms.map((r) => (r.id === room.id ? room : r))) },
    "layout",
  );
}
export function step(key: "undo" | "redo") {
  const s = useStore.getState(),
    other = key === "undo" ? "redo" : "undo",
    to = s[key].at(-1);
  if (!to) return;
  const data = current();
  useStore.setState({
    [key]: s[key].slice(0, -1),
    [other]: [...s[other], snapshot(data)],
  });
  // Undo layout changes without recreating a collection deleted later.
  save({
    ...data,
    ...to,
    rooms: to.rooms.map((r) => ({
      ...r,
      boxes: r.boxes?.filter((b) =>
        data.collections?.some((g) => g.id === b.id),
      ),
    })),
  });
}
