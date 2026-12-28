import { useState } from "react";
import { registry } from "../scene/models";
import { fromFile } from "../scene/custom";
import { id, onShelf, type Item, type Room, type Book } from "../model";
import { piece } from "../sample";
import { copyItem, place, remove, spec } from "../placement";
import { edit, step, useStore } from "../storage";
import { Btn, Icon } from "./Icon";
import { arrange } from "../layout";
export const themes = [
  { name: "Garden", wall: "#80a99b", floor: "Honey oak", light: "Morning" },
  { name: "Rosewood", wall: "#c69586", floor: "Walnut", light: "Evening" },
  { name: "Moonlight", wall: "#576b87", floor: "Birch", light: "Night" },
] as const;
export function Editor({
  room: r,
  books,
  chosen,
  pick,
  snap,
  toggle,
  notify,
  close,
}: {
  room: Room;
  books: Book[];
  chosen?: string;
  pick: (id?: string) => void;
  snap: boolean;
  toggle: () => void;
  notify: (s: string) => void;
  close: () => void;
}) {
  const { undo, redo } = useStore();
  const [mode, set] = useState("Objects");
  const i = r.items.find((o) => o.id === chosen);
  function change(o: Item, auto = false) {
    const next = place(r, o, snap, auto);
    if (next) {
      edit(next);
      pick(o.id);
      document.querySelector(".editor")?.scrollTo(0, 0);
    } else notify("Not enough space. Move an object or reduce its size.");
  }
  function add(kind: string, model?: string) {
    const next = piece(kind, 0, 1.88, registry[kind]?.color || "#ffffff");
    if (onShelf(kind)) {
      next.width = 2.1;
      next.height = 2.94;
      next.rows = 4;
    }
    change({ ...next, model }, true);
  }
  function sort(key: string) {
    if (!i || !key) return;
    const slots = arrange(r, books);
    const list = r.order.filter((p) => slots.get(p.id)?.shelf.id === i.id);
    function value(b: Book) {
      return key === "Rating"
        ? String(5 - b.rating)
        : key === "Date read"
          ? b.finished
          : key === "Author"
            ? b.author
            : key === "Color"
              ? b.color
              : b.title;
    }
    list.sort((a, b) =>
      value(slots.get(a.id)!.book).localeCompare(value(slots.get(b.id)!.book)),
    );
    let j = 0;
    edit({
      ...r,
      order: r.order.map((p) =>
        slots.get(p.id)?.shelf.id === i.id
          ? { ...list[j++], shelf: "", row: -1 }
          : p,
      ),
    });
  }
  return (
    <aside className="editor card">
      <header>
        <h2>Edit room</h2>
        <button className="primary" onClick={close}>
          Done
        </button>
      </header>
      <div className="row">
        <Btn
          name="undo"
          title="Undo"
          disabled={!undo.length}
          click={() => step("undo")}
        />
        <Btn
          name="redo"
          title="Redo"
          disabled={!redo.length}
          click={() => step("redo")}
        />
        <label>
          <input type="checkbox" checked={snap} onChange={toggle} /> Snap
        </label>
      </div>
      <div className="row">
        {["Objects", "Room"].map((k) => (
          <button
            key={k}
            className={mode === k && !i ? "soft" : ""}
            onClick={() => {
              pick();
              set(k);
            }}
          >
            {k}
          </button>
        ))}
      </div>
      {i ? (
        <>
          <header>
            <b>{spec(i).title}</b>
            <Btn name="close" title="Deselect" click={() => pick()} />
          </header>
          <div className="row">
            {!spec(i).wall && (
              <Btn
                name="rotate"
                title="Rotate"
                click={() => change({ ...i, angle: i.angle + (snap ? 15 : 5) })}
              />
            )}
            <Btn
              name="copy"
              title="Duplicate"
              click={() => change(copyItem(i), true)}
            />
            <Btn
              name="trash"
              title="Delete object"
              click={() => {
                edit(remove(r, i));
                pick();
              }}
            />
          </div>
          <div className="fields my-3">
            {(
              [
                "x",
                spec(i).wall ? "y" : "z",
                "scale",
                ...(onShelf(i.kind) ? ["width", "height", "rows"] : []),
              ] as (keyof Item)[]
            ).map((k) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  step={
                    k === "rows" ? 1 : k === "scale" ? 0.1 : snap ? 0.25 : 0.05
                  }
                  key={String(i[k])}
                  defaultValue={Number(Number(i[k]).toFixed(2))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    const v = +e.target.value;
                    if (
                      v !== Number(Number(i[k]).toFixed(2)) &&
                      (k === "x" ||
                        k === "y" ||
                        k === "z" ||
                        (v >= (k === "scale" ? 0.2 : 1) &&
                          v <= (k === "scale" ? 3 : k === "rows" ? 9 : 8) &&
                          (k !== "rows" || Number.isInteger(v))))
                    )
                      change({ ...i, [k]: v });
                    e.target.value = String(i[k]);
                  }}
                />
              </label>
            ))}
            {!i.model && i.kind !== "lights" && (
              <label>
                Color
                <input
                  type="color"
                  value={i.color}
                  onChange={(e) =>
                    edit({
                      ...r,
                      items: r.items.map((o) =>
                        o === i ? { ...i, color: e.target.value } : o,
                      ),
                    })
                  }
                />
              </label>
            )}
            {onShelf(i.kind) && (
              <>
                <label>
                  Material
                  <select
                    value={i.material}
                    onChange={(e) => change({ ...i, material: e.target.value })}
                  >
                    {["Oak", "Walnut", "Maple"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="col-span-2">
                  Auto-arrange
                  <select value="" onChange={(e) => sort(e.target.value)}>
                    <option value="">Sort by…</option>
                    {["Author", "Title", "Date read", "Rating", "Color"].map(
                      (s) => (
                        <option key={s}>{s}</option>
                      ),
                    )}
                  </select>
                </label>
              </>
            )}
          </div>
          <button
            className="soft w-full"
            onClick={() => {
              set("Objects");
              pick();
            }}
          >
            <Icon name="plus" />
            Add object
          </button>
        </>
      ) : mode === "Room" ? (
        <>
          <label>
            Theme
            <select
              value=""
              onChange={(e) => {
                const t = themes.find((t) => t.name === e.target.value);
                if (t) edit({ ...r, ...t, name: r.name });
              }}
            >
              <option value="">Choose a theme</option>
              {themes.map((t) => (
                <option key={t.name}>{t.name}</option>
              ))}
            </select>
          </label>
          <label>
            Wall color
            <input
              type="color"
              value={r.wall}
              onChange={(e) => edit({ ...r, wall: e.target.value })}
            />
          </label>
          <label>
            Floor
            <select
              value={r.floor}
              onChange={(e) => edit({ ...r, floor: e.target.value })}
            >
              {themes.map((t) => (
                <option key={t.floor}>{t.floor}</option>
              ))}
            </select>
          </label>
          <label>
            Lighting
            <select
              value={r.light}
              onChange={(e) =>
                edit({ ...r, light: e.target.value as Room["light"] })
              }
            >
              {themes.map((t) => (
                <option key={t.light}>{t.light}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <>
          <label>
            Select in room
            <select value="" onChange={(e) => pick(e.target.value)}>
              <option value="">Tap or drag any object</option>
              {r.items.map((o, j) => (
                <option key={o.id} value={o.id}>
                  {j + 1}. {spec(o).title}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-1 my-3">
            {Object.entries(registry).map(([kind, def]) => (
              <button className="soft" key={kind} onClick={() => add(kind)}>
                {def.title}
              </button>
            ))}
          </div>
          <label>
            Import embedded GLB or glTF
            <input
              type="file"
              accept=".glb,.gltf"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file)
                  try {
                    add("custom-" + id(), await fromFile(file));
                  } catch {
                    notify("Choose a self-contained GLB or glTF up to 12 MB.");
                  }
              }}
            />
          </label>
        </>
      )}
    </aside>
  );
}
