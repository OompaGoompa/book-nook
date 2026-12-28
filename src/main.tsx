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
  type Item,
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
import { recovery } from "./platform";
import { displayCase, pageSize, type ShelfView } from "./shelfView";
import { BookRail, ShelfBar, PullHandle } from "./ui/Shelves";
import type { Filters } from "./model";
import "./style.css";
import "./ui/shelf.css";
import "./ui/nook.css";
import "./ui/quiet.css";
import {
  useRoomScreen,
  Activities,
  Fireflies,
  PetPanel,
} from "./ui/Activities";
import { isPet, pickBook, type Visit, type Reaction } from "./companions";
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
  const [tab, setTab] = useState(recovery ? "Books" : "Room"),
    [modal, show] = useState(""),
    [selected, select] = useState<string>(),
    [editing, toggle] = useState(false),
    [chosen, pick] = useState<string>(),
    [snap, setSnap] = useState(true),
    [view, look] = useState<View>({ action: "home" }),
    [message, info] = useState("");
  const screen = useRoomScreen();
  const capture = useRef<(() => string) | null>(null);
  const [visit, meet] = useState<Visit>();
  const pet = room.items.find((i) => i.id === visit?.id);
  const [hunt, play] = useState(false);
  const lastPick = useRef<string | undefined>(undefined);
  const pause = !!pet || hunt;
  const dusk = useMemo(
    () => (hunt ? { ...room, light: "Night" as const } : room),
    [room, hunt],
  );
  function greet(id: string, reaction: Reaction = "Pet") {
    close();
    meet((prev) => ({ id, reaction, tick: (prev?.tick ?? 0) + 1 }));
  }
  function decorate(item?: Item) {
    meet(undefined);
    play(false);
    close();
    if (screen.full) screen.leave();
    pick(item?.id);
    toggle(true);
  }
  function surprise() {
    const picked = pickBook(
      onDisplay.map((s) => s.book),
      lastPick.current,
    );
    if (picked) {
      lastPick.current = picked.id;
      open(picked.id);
    }
  }
  const timer = useRef(0);
  const notify = (s: string) => {
    info(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => info(""), 3600);
  };
  const [inspection, inspect] = useState<{ id?: string; zoomed: boolean }>({
    zoomed: false,
  });
  const watched = books.find((b) => b.id === inspection.id);
  const [filters, filter] = useState<Filters>({});
  const [shelf, setShelf] = useState<ShelfView>();
  const [lens, setLens] = useState<{ amount: number }>({ amount: 0 });
  function set(f: Filters) {
    filter(f);
  }
  useEffect(() => {
    setShelf(undefined);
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
  const active = shelves.find((i) => i.id === shelf?.id);
  const onDisplay = useMemo(
    () => [...slots.values()].filter((s) => !matched || matched.has(s.book.id)),
    [slots, matched],
  );
  const rail = useMemo(
    () =>
      onDisplay
        .map((s) => s.book)
        .sort((a, b) => Number(!!b.cover) - Number(!!a.cover))
        .slice(0, 16),
    [onDisplay],
  );
  const inCase = useMemo(
    () => onDisplay.filter((s) => s.shelf.id === active?.id),
    [onDisplay, active],
  );
  const pages = Math.max(1, Math.ceil(inCase.length / pageSize));
  const viewing =
    tab === "Room" && !editing && shelf && active ? shelf : undefined;
  const display = useMemo(() => {
    if (!viewing || !active) return;
    const books = viewing.covers
      ? inCase
      : [...slots.values()].filter((s) => s.shelf.id === active.id);
    return displayCase(active, books, {
      ...viewing,
      page: Math.min(viewing.page, pages - 1),
    });
  }, [viewing, active, inCase, slots, pages]);
  function browse(
    id = onDisplay[0]?.shelf.id || shelves[0]?.id,
    focus?: string,
  ) {
    if (!id) return;
    close();
    info("");
    setShelf({ id, covers: !focus, page: 0, focus });
  }
  function leaveShelf() {
    setShelf(undefined);
    look({ action: "home" });
  }
  function turn(direction: number) {
    if (viewing)
      setShelf({
        ...viewing,
        page: Math.min(pages - 1, Math.max(0, viewing.page + direction)),
      });
  }
  const close = () => {
    select(undefined);
    show("");
  };
  function store(book: Book) {
    if (b) {
      const nextBooks = books.map((o) => (o === b ? book : o));
      const rooms = d.rooms.map((r) => {
        if (!book.cover || b.cover === book.cover) return r;
        const proposed = {
          ...r,
          order: r.order.map((p) =>
            p.id === book.id ? { ...p, pose: "Facing out" as const } : p,
          ),
        };
        const before = arrange(r, books),
          after = arrange(proposed, nextBooks);
        return after.has(book.id) &&
          [...before.keys()].every((k) => after.has(k))
          ? proposed
          : r;
      });
      save(
        { ...d, books: nextBooks, rooms },
        rooms.some((r, i) => r !== d.rooms[i]) ? "layout" : "keep",
      );
    } else {
      setShelf(undefined);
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
    if (pose && old.stored) return edit(r);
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
      if (
        (modal && modal !== "details") ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        e.key.toLowerCase() === "f" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.repeat &&
        tab === "Room" &&
        !editing &&
        !pause &&
        !modal &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        )
      ) {
        if (screen.full) screen.leave();
        else screen.enter();
      }
      if (e.key === "Escape") {
        if (visit) {
          meet(undefined);
          return;
        }
        if (hunt) {
          play(false);
          return;
        }
        if (!modal && screen.full) {
          screen.leave();
          return;
        }
        if (!modal && viewing) leaveShelf();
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
  }, [modal, editing, viewing, tab, visit, hunt, screen.full]);
  const currentPose = room.order.find((p) => p.id === selected);
  const open = (id: string) => {
    toggle(false);
    select(id);
    show("details");
  };
  const sequence = active && viewing ? inCase : onDisplay;
  const cursor = sequence.findIndex((s) => s.book.id === selected);
  const reading = modal === "details" && tab === "Room" && cursor >= 0;
  function flip(n: number) {
    if (!sequence[cursor + n]) return;
    if (viewing?.covers)
      setShelf({ ...viewing, page: Math.floor((cursor + n) / pageSize) });
    select(sequence[cursor + n].book.id);
  }
  return (
    <main
      className={
        (screen.full ? "immersive " : "") +
        (pause ? "paused " : "") +
        (hunt ? "playing " : "")
      }
    >
      <nav>
        <div className="brand">
          {tab === "Room" && !editing && !modal ? (
            <button
              ref={screen.button}
              type="button"
              className="enter-screen"
              title="Full screen (F)"
              aria-label="Full screen"
              onClick={screen.enter}
            >
              <Icon name="expand" size={21} />
            </button>
          ) : (
            <img src="./mark.svg" alt="" />
          )}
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
                setShelf(undefined);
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
          (tab === "Room" && inspection.zoomed && !editing
            ? " close-look "
            : "") +
          (tab === "Room" && !viewing
            ? " " + dusk.light.toLowerCase() + " "
            : "") +
          (editing ? "editing" : "") +
          (tab === "Books" ? " browsing" : "") +
          (viewing ? " focused" : "") +
          (reading ? " reading" : "") +
          (shelves.length && !editing && !viewing && tab === "Room"
            ? " furnished"
            : "")
        }
      >
        {tab === "Room" && (
          <div className="canvas">
            <Scene
              capture={capture}
              full={screen.full}
              visit={visit}
              greet={greet}
              watching={inspection.id}
              snap={snap}
              inspect={(id, zoomed) => inspect({ id, zoomed })}
              covers={() => show("covers")}
              display={display}
              shelfView={viewing}
              browse={browse}
              lens={lens}
              turn={turn}
              flip={flip}
              dismiss={close}
              {...{
                room: dusk,
                slots,
                matched,
                low: d.low,
                view,
                selected: modal === "details" ? selected : undefined,
                editing,
                open,
                chosen,
              }}
              pick={(i) => {
                if (!editing && isPet(i)) {
                  greet(i.id);
                  return;
                }
                if (screen.full) {
                  if (i.kind === "lamp")
                    edit({
                      ...room,
                      light:
                        room.light === "Night"
                          ? "Morning"
                          : room.light === "Morning"
                            ? "Evening"
                            : "Night",
                    });
                  return;
                }
                close();
                pick(i.id);
                toggle(true);
                document.querySelector(".editor")?.scrollTo(0, 0);
              }}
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
        {viewing && (
          <ShelfBar
            name={room.name}
            view={{ ...viewing, page: Math.min(viewing.page, pages - 1) }}
            count={inCase.length}
            pages={pages}
            shelves={shelves}
            change={setShelf}
            exit={leaveShelf}
            turn={turn}
            zoom={(amount) => setLens({ amount })}
          />
        )}
        {tab === "Room" &&
          !editing &&
          inspection.zoomed &&
          watched &&
          !viewing?.covers && (
            <button
              className="now-looking"
              aria-label={"Open centered book " + watched.title}
              onClick={() => open(watched.id)}
            >
              <Cover book={watched} />
              <span>
                <strong>{watched.title}</strong>
                <small>{watched.author}</small>
              </span>
              <Icon name="arrow" />
            </button>
          )}
        {!editing && !viewing && (
          <div className="heading">
            <button className="title" onClick={() => show("rooms")}>
              <span>{tab === "Room" ? room.name : "My books"}</span>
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
        {!editing && !viewing && (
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
              browse(slots.get(id)?.shelf.id, id);
            }}
          />
        )}
        {tab === "Room" && !viewing && (
          <>
            {!editing && !!shelves.length && (
              <>
                <button
                  className={"shelf-open card" + (!rail.length ? " empty" : "")}
                  onClick={() => browse()}
                >
                  <Icon name="books" />
                  Browse shelf
                </button>
                {!!rail.length && (
                  <BookRail books={rail} open={open} browse={() => browse()} />
                )}
              </>
            )}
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
                  try {
                    const photo = capture.current?.();
                    if (photo) download(photo, "book-nook.png");
                    else notify("Wait for your room to load, then try again.");
                  } catch {
                    notify(
                      "Couldn’t save a photo. Try Low graphics in Settings.",
                    );
                  }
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
                {inspection.zoomed && shelves.length > 0 && (
                  <button
                    className="inspect-shelf"
                    aria-label="View shelf"
                    onClick={() =>
                      browse(
                        watched ? slots.get(watched.id)?.shelf.id : undefined,
                      )
                    }
                  >
                    <Icon name="books" />
                  </button>
                )}
                <div className="help card">
                  <button
                    aria-label="Nook time"
                    title="Nook time"
                    onClick={() => show("activities")}
                  >
                    <Icon name="paw" />
                  </button>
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
        {screen.full && !pause && !modal && (
          <div className="screen-actions">
            {!viewing && (
              <button
                aria-label="Nook time"
                title="Nook time"
                onClick={() => show("activities")}
              >
                <Icon name="paw" />
              </button>
            )}
            {!viewing && inspection.zoomed && (
              <Btn
                name="reset"
                title="Reset camera"
                click={() => look({ action: "home" })}
              />
            )}
            {viewing && (
              <Btn name="back" title="Back to room" click={leaveShelf} />
            )}
          </div>
        )}
        {screen.full && (
          <button
            ref={screen.exit}
            className="exit-screen"
            aria-label="Exit full screen"
            title="Exit full screen (F)"
            onClick={screen.leave}
          >
            <Icon name="shrink" size={21} />
          </button>
        )}
        {hunt && <Fireflies close={() => play(false)} />}
        {pet && visit && isPet(pet) && (
          <PetPanel
            room={room}
            pet={pet}
            visit={visit}
            close={() => meet(undefined)}
            react={(action) => greet(pet.id, action)}
            decorate={() => decorate(pet)}
          />
        )}
      </section>
      {modal === "activities" && (
        <Activities
          room={room}
          visit={greet}
          close={close}
          help={() => show("help")}
          hunt={() => {
            close();
            play(true);
            look({ action: "home" });
          }}
          canPick={onDisplay.length > 0}
          pick={surprise}
          decorate={() => decorate()}
        />
      )}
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
        <aside
          key={b.id}
          className="detail card"
          role="region"
          aria-label="Book details"
        >
          <PullHandle close={close} />
          {reading && (
            <div className="book-turn">
              <Btn
                name="back"
                title="Previous book"
                click={() => flip(-1)}
                disabled={cursor === 0}
              />
              <span>
                {cursor + 1} / {sequence.length}
              </span>
              <Btn
                name="arrow"
                title="Next book"
                click={() => flip(1)}
                disabled={cursor === sequence.length - 1}
              />
            </div>
          )}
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
if (
  import.meta.env.PROD &&
  import.meta.env.MODE !== "ios" &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("./sw.js");
