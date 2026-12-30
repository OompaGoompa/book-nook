import { useState } from "react";
import previewImages from "./preview-images.json";
import "./editor.css";
import { FloorPlan } from "./FloorPlan";
import { sum, history } from "../sessions";
import { registry } from "../scene/models";
import { Catalog, groups, variants, type Imported } from "./Catalog";
import { onShelf, type Item, type Room, type Book } from "../model";
import { Rotation, type Preview } from "./Rotation";
import { pets } from "../companions";
import { PetFace } from "./PetFace";
import { piece } from "../sample";
import {
  copyItem,
  place,
  remove,
  spec,
  swapStyle,
  resetFurniture,
} from "../placement";
import { edit, step, useStore } from "../storage";
import { Btn, Icon } from "./Icon";
import { arrange } from "../layout";
import { EmptyShelf } from "./EmptyShelf";
export const themes = [
  { name: "Garden", wall: "#80a99b", floor: "Honey oak", light: "Morning" },
  { name: "Rosewood", wall: "#c69586", floor: "Walnut", light: "Evening" },
  { name: "Moonlight", wall: "#576b87", floor: "Birch", light: "Night" },
] as const;
const pictures: Record<string, string> = previewImages;
const palettes = [
  ["Pine", "#356353"],
  ["Ocean", "#507496"],
  ["Lavender", "#877099"],
  ["Rose", "#bf746c"],
  ["Caramel", "#d19041"],
  ["Cream", "#ffe4bb"],
  ["Walnut", "#72402d"],
  ["Charcoal", "#393539"],
];
const outfits = [
  ["#80a99b", "#bb722a", "#417766", "#ffedcf", "Botanical"],
  ["#ca9780", "#8b3f43", "#9f4836", "#efbb87", "Plain"],
  ["#505779", "#527397", "#67416b", "#8e91bb", "Stars"],
] as const;
export function Editor({
  petsFirst,
  room: r,
  books,
  chosen,
  pick,
  preview,
  snap,
  toggle,
  notify,
  close,
}: {
  room: Room;
  books: Book[];
  chosen?: string;
  petsFirst?: boolean;
  pick: (id?: string) => void;
  preview: Preview;
  snap: boolean;
  toggle: () => void;
  notify: (s: string) => void;
  close: () => void;
}) {
  const { undo, redo, data } = useStore();
  const earned = sum(history(data!)).seconds / 60;
  const [mode, set] = useState(petsFirst ? "Pets" : "Objects");
  const i = r.items.find((o) => o.id === chosen);
  const cases = r.items.filter((o) => onShelf(o.kind));
  const shelf = i
    ? onShelf(i.kind)
      ? i
      : undefined
    : cases.length === 1
      ? cases[0]
      : undefined;
  const clear = shelf && (
    <EmptyShelf
      key={shelf.id}
      room={r}
      books={books}
      shelf={shelf}
      notify={notify}
    />
  );
  const styles = i && variants(i, earned);
  const [tool, setTool] = useState(chosen ? "Style" : "Move");
  const canStyle = i && !i.model && i.kind !== "lights";
  const panel = tool === "Style" && !canStyle ? "Move" : tool;
  const returnTo = i && Object.hasOwn(pets, i.kind) ? "Pets" : "Objects";
  function browse(tab: string) {
    pick();
    set(tab);
    setTool("Move");
  }
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  function reset() {
    if (
      !window.confirm(
        "Reset furniture in " +
          r.name +
          "? This replaces furniture and decorations, including imported pieces and connected doors. Your books, bookcases, shelf arrangements and room finishes will stay. You can undo this.",
      )
    )
      return;
    const result = resetFurniture(r);
    edit(result.room);
    pick();
    notify(
      result.skipped
        ? "Furniture reset. " + result.skipped + " pieces could not fit."
        : "Furniture reset. Your books stayed in place.",
    );
  }
  function change(o: Item, auto = false) {
    const next = place(r, o, snap, auto);
    if (next) {
      edit(next);
      pick(o.id);
      if (auto) setTool("Move");
    } else notify("Not enough space. Move an object or reduce its size.");
  }
  function add(kind: string, custom?: Imported) {
    const next = piece(kind, 0, 1.88, registry[kind]?.color || "#ffffff");
    if (onShelf(kind)) {
      next.width = 2.1;
      next.height = 2.94;
      next.rows = 4;
    }
    change({ ...next, ...custom }, true);
  }
  function sort(key: string) {
    if (!i || !key) return;
    const slots = arrange(r, books, data?.collections);
    const list = r.order.filter(
      (p) => !slots.get(p.id)?.box && slots.get(p.id)?.shelf.id === i.id,
    );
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
        !slots.get(p.id)?.box && slots.get(p.id)?.shelf.id === i.id
          ? { ...list[j++], shelf: "", row: -1 }
          : p,
      ),
    });
  }
  const restore = (
    <button className="reset-items" onClick={reset}>
      <Icon name="undo" size={16} />
      Reset furniture
    </button>
  );
  return (
    <aside className="editor card" aria-label="Room editor">
      <div className="edit-head">
        <header>
          <div className="item-pick">
            <h2>{i ? spec(i).title : "Edit room"}</h2>
            <Icon name="down" size={16} />{" "}
            <select
              aria-label="Select in room"
              value={i?.id ?? ""}
              onChange={(e) => {
                pick(e.target.value);
                setTool("Move");
              }}
            >
              <option value="">Select in room</option>
              {r.items.map((o, j) => (
                <option key={o.id} value={o.id}>
                  {j + 1}. {spec(o).title}
                  {o.kind === "door"
                    ? " → " +
                      data?.rooms.find((r) => r.id === o.destination)?.name
                    : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="edit-history">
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
          </div>
          <button className="primary" onClick={close}>
            Done
          </button>
        </header>
        <div className="edit-pages">
          {i && (
            <button
              className="edit-back"
              aria-label={returnTo}
              title={"Back to " + returnTo}
              onClick={() => browse(returnTo)}
            >
              <Icon name="back" size={19} />
            </button>
          )}
          <div
            role="group"
            aria-label={i ? "Item controls" : "Edit room"}
            className="edit-tabs"
          >
            {(i
              ? canStyle
                ? ["Move", "Style", "Details"]
                : ["Move", "Details"]
              : ["Objects", "Pets", "Room"]
            ).map((k) => (
              <button
                key={k}
                aria-pressed={(i ? panel : mode) === k}
                onClick={() => (i ? setTool(k) : browse(k))}
              >
                {k}
              </button>
            ))}
          </div>
          {i && (
            <button
              className="quick-remove"
              aria-label="Delete object"
              title={"Remove " + spec(i).title + " from room"}
              onClick={() => {
                if (
                  i.kind === "door" &&
                  !confirm(
                    "Remove both ends of this doorway? You can undo this.",
                  )
                )
                  return;
                edit(remove(r, i));
                browse(returnTo);
              }}
            >
              <Icon name="trash" size={21} />
            </button>
          )}
        </div>
      </div>
      <div className="editor-body" key={i ? i.id + panel : mode}>
        {i ? (
          panel === "Move" ? (
            <div className="move-pane">
              <div className="move-caption">
                {spec(i).wall ? (
                  <span>Drag on the wall</span>
                ) : (
                  <FloorPlan room={r} item={i} snap={snap} toggle={toggle} />
                )}
                <label>
                  Snap
                  <input type="checkbox" checked={snap} onChange={toggle} />
                </label>
              </div>
              <div className="nudge" role="group" aria-label="Fine position">
                {(["Left", "Right", "Back", "Forward"] as const).map(
                  (label, j) => {
                    const axis = j < 2 ? "x" : spec(i).wall ? "y" : "z";
                    const title =
                      axis === "y" ? (j === 2 ? "Up" : "Down") : label;
                    return (
                      <button
                        aria-label={"Move " + title.toLowerCase()}
                        key={label}
                        onClick={() =>
                          change({
                            ...i,
                            [axis]:
                              i[axis] +
                              (j % 2 ? 1 : -1) *
                                (axis === "y" ? -1 : 1) *
                                (snap ? 0.25 : 0.025),
                          })
                        }
                      >
                        <span
                          style={{
                            transform:
                              "rotate(" + [180, 0, 270, 90][j] + "deg)",
                          }}
                        >
                          <Icon name="arrow" />
                        </span>
                      </button>
                    );
                  },
                )}
              </div>

              {!spec(i).wall && (
                <Rotation
                  room={r}
                  item={i}
                  snap={snap}
                  preview={preview}
                  notify={notify}
                />
              )}

              <div className="size-row">
                <strong>Size</strong>
                <div className="size-step">
                  <Btn
                    name="minus"
                    title="Make smaller"
                    disabled={i.scale <= 0.25}
                    click={() =>
                      change({ ...i, scale: Math.max(0.2, i.scale - 0.1) })
                    }
                  />
                  <span>{Math.round(i.scale * 100)}%</span>
                  <Btn
                    name="plus"
                    title="Make larger"
                    disabled={i.scale >= 3}
                    click={() => change({ ...i, scale: i.scale + 0.1 })}
                  />
                </div>
              </div>
            </div>
          ) : panel === "Style" ? (
            <div className="style-pane">
              <label className="item-color">
                Color
                <span>
                  {palettes.find(([, color]) => color === i.color)?.[0] ??
                    "Custom"}
                </span>
                <input
                  aria-label="Custom color"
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
              <div className="swatches" role="group" aria-label="Color choices">
                {palettes.map(([name, color]) => (
                  <button
                    key={name}
                    aria-label={name}
                    aria-pressed={i.color === color}
                    onClick={() =>
                      edit({
                        ...r,
                        items: r.items.map((o) =>
                          i === o ? { ...o, color } : o,
                        ),
                      })
                    }
                  >
                    <span style={{ backgroundColor: color }} />
                  </button>
                ))}
              </div>

              {styles && (
                <div
                  className="variations"
                  role="group"
                  aria-label="Choose model"
                >
                  {styles.map((kind) => (
                    <button
                      key={kind}
                      aria-label={registry[kind].title}
                      aria-pressed={kind === i.kind}
                      onClick={() => {
                        if (i.kind === kind) return;
                        const replaced = swapStyle(r, i, kind);
                        if (!replaced)
                          return notify(
                            "Move the piece to an open area first.",
                          );
                        const styled = replaced.items.find(
                          (t) => t.id === i.id,
                        )!;
                        if (styled.scale !== i.scale)
                          notify("Sized to fit this spot.");
                        else if (styled.x !== i.x || styled.z !== i.z)
                          notify("Moved to the nearest free spot.");
                        edit(replaced);
                      }}
                    >
                      {Object.hasOwn(pets, kind) ? (
                        <PetFace kind={kind} color={registry[kind].color} />
                      ) : pictures[kind] ? (
                        <img alt="" src={pictures[kind]} />
                      ) : null}
                      <span>{registry[kind].title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="details-pane">
              <div className="fields">
                {(
                  [
                    "scale",
                    ...(onShelf(i.kind) ? ["width", "height", "rows"] : []),
                  ] as (keyof Item)[]
                ).map((k) => (
                  <label key={k}>
                    {k === "scale" ? "Size (%)" : k}
                    <input
                      type="number"
                      inputMode={
                        k === "scale" || k === "rows" ? "numeric" : "decimal"
                      }
                      min={k === "scale" ? 20 : 1}
                      max={k === "scale" ? 300 : k === "rows" ? 9 : 8}
                      step={k === "scale" || k === "rows" ? 1 : 0.01}
                      key={String(i[k])}
                      defaultValue={
                        k === "scale"
                          ? Math.round(i.scale * 100)
                          : Number(Number(i[k]).toFixed(2))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                      onBlur={(e) => {
                        const field = e.currentTarget;
                        if (
                          field.value !== field.defaultValue &&
                          field.value &&
                          field.validity.valid
                        ) {
                          change({
                            ...i,
                            [k]:
                              field.valueAsNumber / (k === "scale" ? 100 : 1),
                          });
                        }
                        field.value = field.defaultValue;
                      }}
                    />
                  </label>
                ))}
                {i.model && (
                  <label>
                    Model category
                    <select
                      value={spec(i).category}
                      onChange={(e) => {
                        const modelCategory = e.target.value;
                        edit({
                          ...r,
                          items: r.items.map((o) =>
                            o.kind === i.kind ? { ...o, modelCategory } : o,
                          ),
                        });
                        setGroup(modelCategory);
                      }}
                    >
                      {groups.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                )}
                {onShelf(i.kind) && (
                  <>
                    <label>
                      Material
                      <select
                        value={i.material}
                        onChange={(e) =>
                          change({ ...i, material: e.target.value })
                        }
                      >
                        {["Oak", "Walnut", "Maple"].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Auto-arrange
                      <select value="" onChange={(e) => sort(e.target.value)}>
                        <option value="">Sort by…</option>
                        {[
                          "Author",
                          "Title",
                          "Date read",
                          "Rating",
                          "Color",
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </div>

              <div className="item-actions">
                {" "}
                {i.kind === "door" ? (
                  <strong style={{ overflowWrap: "anywhere" }}>
                    To {data?.rooms.find((r) => r.id === i.destination)?.name}
                  </strong>
                ) : (
                  <Btn
                    name="copy"
                    title="Duplicate"
                    label="Duplicate"
                    click={() => change(copyItem(i), true)}
                  />
                )}
              </div>
              {clear}
            </div>
          )
        ) : mode === "Room" ? (
          <>
            <div className="schemes">
              {themes.map((theme, j) => {
                const [wall, seat, rug, curtains, paper] = outfits[j];
                return (
                  <button
                    key={theme.name}
                    onClick={() => {
                      edit({
                        ...r,
                        wall,
                        curtains,
                        paper,
                        floor: theme.floor,
                        light: theme.light,
                        items: r.items.map((o) =>
                          ["chair", "sofa", "loveseat", "club"].includes(o.kind)
                            ? { ...o, color: seat }
                            : o.kind === "rug"
                              ? { ...o, color: rug }
                              : o,
                        ),
                      });
                    }}
                  >
                    <span
                      style={{
                        background:
                          "linear-gradient(120deg," +
                          wall +
                          " 45%," +
                          seat +
                          " 45% 72%," +
                          rug +
                          " 72%)",
                      }}
                    />
                    {theme.name}
                  </button>
                );
              })}
            </div>
            <div className="fields my-3">
              <label>
                Wallpaper
                <select
                  value={r.paper ?? "Plain"}
                  onChange={(e) =>
                    edit({ ...r, paper: e.target.value as Room["paper"] })
                  }
                >
                  {["Plain", "Botanical", "Stars", "Stone"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <label>
                {r.paper === "Stone" ? "Banner color" : "Curtains"}
                <input
                  type="color"
                  value={r.curtains ?? "#fff2d6"}
                  onChange={(e) => edit({ ...r, curtains: e.target.value })}
                />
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
                  {[...themes.map((t) => t.floor), "Slate"].map((f) => (
                    <option key={f}>{f}</option>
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
            </div>
          </>
        ) : (
          <>
            {mode === "Objects" ? (
              <Catalog
                {...{ group, setGroup, query, setQuery, earned, add, notify }}
                items={r.items}
              />
            ) : (
              <div className="catalog grid grid-cols-2 gap-1 my-3">
                {Object.keys(pets).map((kind) => (
                  <button className="soft" key={kind} onClick={() => add(kind)}>
                    <PetFace kind={kind} color={registry[kind].color} />
                    {registry[kind].title}
                  </button>
                ))}
              </div>
            )}

            {mode === "Objects" && clear}
          </>
        )}
        {!i && mode !== "Pets" && restore}
      </div>
    </aside>
  );
}
