import { createRoot } from "react-dom/client";
import { useState, useMemo, useEffect, useRef } from "react";
import { useStore, activeRoom, boot, save, edit, step } from "./storage";
import { arrange } from "./layout";
import Scene, { type View } from "./scene/Scene";
import {
  onShelf,
  updateBooks,
  poses,
  type Library,
  type Book,
  type Room,
} from "./model";
import { place } from "./placement";
import { Editor, themes } from "./ui/Editor";
import { Btn, Icon } from "./ui/Icon";
import { Entry, Cover, Modal } from "./ui/Entry";
import { Covers } from "./ui/Covers";
import { download } from "./providers";
import { Search } from "./ui/Search";
import { Preferences } from "./ui/Preferences";
import { matches } from "./filters";
import type { Filters } from "./model";
import "./style.css";
function App() {
  const { data, error } = useStore();
  return (
    <>
      {error && (
        <div role="alert" className="toast">
          {error}
        </div>
      )}
      {data ? (
        <Workspace data={data} />
      ) : (
        <div className="m-10">Opening Book Nook…</div>
      )}
    </>
  );
}
function Workspace({ data: d }: { data: Library }) {
  const room = activeRoom(d),
    books = d.books;
  const [tab, setTab] = useState("Room"),
    [modal, show] = useState(""),
    [selected, select] = useState<string>(),
    [editing, toggle] = useState(false),
    [chosen, pick] = useState<string>(),
    [snap, setSnap] = useState(true),
    [view, look] = useState<View>({ action: "home" }),
    [message, info] = useState("");
  const timer = useRef(0);
  const notify = (s: string) => {
    info(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => info(""), 3600);
  };
  const [filters, filter] = useState<Filters>({});
  function set(f: Filters) {
    filter(f);
    if (view.action === "find") look({ action: "home" });
  }
  useEffect(() => {
    look({ action: "home" });
  }, [room.id, editing]);
  const filtered = useMemo(
    () => books.filter((b) => matches(b, filters)),
    [books, filters],
  );
  const matched = useMemo(
    () =>
      Object.values(filters).some(Boolean)
        ? new Set(filtered.map((b) => b.id))
        : undefined,
    [filtered, filters],
  );
  const slots = useMemo(() => arrange(room, books), [room, books]);
  const b = books.find((o) => o.id === selected);
  const shelves = room.items.filter((i) => onShelf(i.kind));
  const close = () => {
    select(undefined);
    show("");
  };
  function store(book: Book) {
    if (b) save({ ...d, books: books.map((o) => (o === b ? book : o)) });
    else {
      set({});
      look({ action: "home" });
      const next = updateBooks(d, [...books, book]);
      next.rooms.forEach((r) => {
        const p = r.order.pop()!;
        r.order.unshift({ ...p, pose: "Facing out" });
      });
      save(next, "reset");
      notify(
        arrange(activeRoom(next), next.books).has(book.id)
          ? "Added " + book.title
          : "Saved in Books. Add another bookcase for more space.",
      );
    }
    close();
  }
  function drop(
    id: string,
    shelfId: string,
    row: number,
    before?: string,
    pose?: Room["order"][number]["pose"],
  ) {
    const order = room.order.filter((p) => p.id !== id),
      old = room.order.find((p) => p.id === id)!;
    if (pose) order.splice(room.order.indexOf(old), 0, { ...old, pose });
    else {
      // Reserve the preceding books so a dragged book keeps its intended position among automatic placements.
      const prefix = [];
      for (const slot of slots.values()) {
        if (slot.book.id === before) break;
        if (
          slot.book.id !== id &&
          slot.row === row &&
          slot.shelf.id === shelfId
        ) {
          const index = order.findIndex((p) => p.id === slot.book.id);
          prefix.push({ ...order.splice(index, 1)[0], row, shelf: shelfId });
        }
      }
      order.unshift(...prefix, { id, shelf: shelfId, row, pose: old.pose });
    }
    const r = { ...room, order };
    const arranged = arrange(r, books);
    if (
      !arranged.has(id) ||
      order.some((p) => p.shelf && slots.has(p.id) && !arranged.has(p.id))
    )
      return notify("That row is full. Try a different row.");
    edit(r);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal && modal !== "details") return;
      if (e.key === "Escape") {
        close();
        toggle(false);
      }
      if (editing && (e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        step(e.shiftKey ? "redo" : "undo");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modal, editing]);
  const currentPose = room.order.find((p) => p.id === selected);
  const open = (id: string) => {
    toggle(false);
    select(id);
    show("details");
  };
  return (
    <main>
      <nav>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          <span>Book Nook</span>
        </div>
        <div className="tabs">
          {["Room", "Books"].map((t, j) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                toggle(false);
                close();
                look({ action: "home" });
              }}
            >
              <Icon name={j ? "books" : "room"} />
              {t}
            </button>
          ))}
        </div>
        <div className="actions">
          <Btn title="Statistics" name="stats" click={() => show("stats")} />
          <Btn
            title="Settings"
            name="settings"
            click={() => show("settings")}
          />
          <button
            className="primary"
            aria-label="Add book"
            onClick={() => {
              select(undefined);
              show("entry");
            }}
          >
            <Icon name="plus" />
            <span>Add book</span>
          </button>
        </div>
      </nav>
      <section
        className={
          "stage " +
          (editing ? "editing" : "") +
          (tab === "Books" ? " browsing" : "")
        }
      >
        {tab === "Room" && (
          <div className="canvas">
            <Scene
              covers={() => show("covers")}
              {...{
                room,
                slots,
                matched,
                low: d.low,
                view,
                selected: modal === "details" ? selected : undefined,
                editing,
                open,
                chosen,
              }}
              pick={(i) => pick(i.id)}
              move={(i, x, z) => {
                const next = place(room, { ...i, x, z }, snap);
                pick(i.id);
                if (next) edit(next);
                else notify("That spot is occupied.");
              }}
              drop={(id, s, row, before) => drop(id, s.id, row, before)}
            />
          </div>
        )}
        {!editing && (
          <div className="heading">
            <button className="title" onClick={() => show("rooms")}>
              {tab === "Room" ? room.name : "My books"}
              <Icon name="down" />
            </button>
            <small>
              {books.length} {books.length === 1 ? "book" : "books"} ·{" "}
              {shelves.length} {shelves.length === 1 ? "bookcase" : "bookcases"}
              {books.length > slots.size
                ? " · " + (books.length - slots.size) + " off shelf"
                : ""}
            </small>
            {tab === "Room" && (
              <button
                className="edit"
                onClick={() => {
                  close();
                  toggle(true);
                  pick(undefined);
                }}
              >
                <Icon name="edit" size={16} />
                Edit room
              </button>
            )}
          </div>
        )}
        {!editing && (
          <Search
            d={d}
            filters={filters}
            set={set}
            books={filtered}
            open={open}
            room={tab === "Room"}
            placed={(id) => slots.has(id)}
            find={(id) => {
              setTab("Room");
              close();
              look({ action: "find", target: id });
            }}
          />
        )}
        {tab === "Room" && (
          <>
            <div className="tools card">
              <Btn
                title="Zoom out"
                name="minus"
                click={() => look({ action: "out" })}
              />
              <Btn
                title="Zoom in"
                name="plus"
                click={() => look({ action: "in" })}
              />
              <i />
              <Btn
                title="Reset camera"
                name="reset"
                click={() => look({ action: "home" })}
              />
              <Btn
                title="Screenshot"
                name="camera"
                click={() => {
                  const canvas = document.querySelector("canvas")!;
                  const out = document.createElement("canvas");
                  out.width = canvas.width;
                  out.height = canvas.height;
                  const ctx = out.getContext("2d")!;
                  ctx.fillStyle = "#f6efe2";
                  ctx.fillRect(0, 0, out.width, out.height);
                  ctx.drawImage(canvas, 0, 0);
                  download(out.toDataURL(), "book-nook.png");
                }}
              />
            </div>
            {!editing && (
              <>
                <button className="light card" onClick={() => show("lighting")}>
                  <Icon name={room.light === "Night" ? "moon" : "sun"} />
                  {room.light}
                  <Icon name="down" size={15} />
                </button>
                <div className="help card">
                  <Btn name="help" title="Help" click={() => show("help")} />
                </div>
              </>
            )}
            {editing && (
              <Editor
                {...{ room, books, chosen, pick, snap, notify }}
                toggle={() => setSnap(!snap)}
                close={() => toggle(false)}
              />
            )}
          </>
        )}
      </section>
      <Preferences {...{ modal, close, d, notify }} />
      {modal === "lighting" && (
        <Modal title="Lighting" close={close}>
          {themes.map((t) => (
            <button
              key={t.light}
              onClick={() => {
                edit({ ...room, light: t.light });
                close();
              }}
            >
              {t.light}
            </button>
          ))}
        </Modal>
      )}
      {modal === "entry" && <Entry book={b} done={store} close={close} />}
      {modal === "covers" && b && (
        <Covers
          book={b}
          close={() => show("details")}
          apply={(cover, color) => {
            store({ ...b, cover, color, sample: false });
            open(b.id);
          }}
        />
      )}
      {modal === "details" && b && currentPose && (
        <aside className="detail card" role="region" aria-label="Book details">
          <header>
            <h2>{b.title}</h2>
            <Btn name="close" title="Close" click={close} />
          </header>
          {(tab === "Books" || !slots.has(b.id)) && (
            <button
              aria-label="Choose book image"
              onClick={() => show("covers")}
            >
              <Cover book={b} />
            </button>
          )}
          <p>
            {b.author} {b.year && " · " + b.year}
          </p>
          <button className="soft" onClick={() => show("covers")}>
            Change cover
          </button>
          <p>
            {b.status} {b.pages > 0 ? " · " + b.pages + " pages" : ""}{" "}
            {"★".repeat(b.rating)} {b.favorite ? "♥" : ""}
          </p>
          <small>{[b.started, b.finished].filter(Boolean).join(" – ")}</small>
          <p>{[...b.genres, ...b.tags].join(" • ")}</p>
          <p className="whitespace-pre-line">{b.notes}</p>
          <div className="fields">
            <label>
              Display
              <select
                value={currentPose.pose}
                onChange={(e) =>
                  drop(
                    b.id,
                    currentPose.shelf,
                    currentPose.row,
                    undefined,
                    e.target.value as typeof currentPose.pose,
                  )
                }
              >
                {poses.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Shelf
              <select
                value={
                  slots.has(b.id)
                    ? slots.get(b.id)!.shelf.id + ":" + slots.get(b.id)!.row
                    : ""
                }
                onChange={(e) => {
                  const [s, n] = e.target.value.split(":");
                  drop(b.id, s, +n);
                }}
              >
                <option disabled value="">
                  Off shelf
                </option>
                {shelves.flatMap((s, j) =>
                  Array.from({ length: s.rows }, (_, i) => (
                    <option key={s.id + i} value={s.id + ":" + i}>
                      Case {j + 1} · Row {i + 1}
                    </option>
                  )),
                )}
              </select>
            </label>
          </div>
          <div className="row mt-4">
            <button className="primary" onClick={() => show("entry")}>
              Edit book
            </button>
            <Btn
              name="heart"
              title="Toggle favorite"
              click={() =>
                save({
                  ...d,
                  books: books.map((o) =>
                    o === b ? { ...b, favorite: !b.favorite } : o,
                  ),
                })
              }
            />
            <Btn
              name="trash"
              title="Delete book"
              click={() => {
                if (confirm("Delete " + b.title + "?")) {
                  save(
                    updateBooks(
                      d,
                      books.filter((o) => o !== b),
                    ),
                    "reset",
                  );
                  close();
                }
              }}
            />
          </div>
        </aside>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
boot();
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
