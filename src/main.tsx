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
  type Attachment,
  type Item,
  type Book,
  type Room,
} from "./model";

import { Atmosphere, useSky } from "./ui/Atmosphere";
import { Dock, Options } from "./ui/Navigation";
import { Editor } from "./ui/Editor";
import { Btn, Icon } from "./ui/Icon";
import { Entry, Cover } from "./ui/Entry";
import { Covers } from "./ui/Covers";
import { download } from "./providers";
import { Search } from "./ui/Search";
import { Journey, BookTime } from "./ui/Journey";
import { dayKey } from "./sessions";
import { current } from "./storage";
import { outing, perch, type Outing } from "./roam";
import { place } from "./placement";
import { piece } from "./sample";
import { Rewards } from "./ui/Rewards";
import { Games, playable } from "./ui/Games";
import { Preferences } from "./ui/Preferences";
import { collectionBooks } from "./filters";
import { MoveBook } from "./ui/MoveBook";
import { placeBox } from "./boxes";
import { Collections } from "./ui/Collections";
import { ImportFiles, releaseFiles } from "./media/ImportFiles";
import { Reader } from "./media/Reader";
import { Combine } from "./media/Combine";
import { AudioParts } from "./media/AudioParts";
import { Player } from "./media/Player";
import { Continue, Journal, Progress } from "./media/Journal";
import {
  ext,
  native,
  attached,
  remember,
  resume,
  latestCopy,
  readingCopies,
} from "./media/files";
import "./media/media.css";
import "./ui/dark.css";
import { iphone, recovery, send } from "./platform";
import { displayCase, pageSize, type ShelfView } from "./shelfView";
import { BookRail, ShelfBar, PullHandle } from "./ui/Shelves";
import type { Filters } from "./model";
import "./style.css";
import "./ui/shelf.css";
import "./ui/nook.css";
import "./ui/quiet.css";
import "./ui/navigation.css";
import "./companion.css";
import "./sanctuary.css";
import "./edges.css";
import { ChairView } from "./ui/ChairView";
import { sit, seating, type Seat } from "./sanctuary";
import { finishTime, useTracking, syncTime } from "./tracking";
import {
  useRoomScreen,
  Activities,
  Fireflies,
  PetPanel,
} from "./ui/Activities";
import { rememberVisit, routine, listeningSpot, friendLevel } from "./petLife";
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
        <div className="m-10">Opening Books & Paws…</div>
      )}
    </>
  );
}
function Workspace({ data: d }: { data: Library }) {
  const room = activeRoom(d),
    books = d.books;
  const [celebrate, celebration] = useState("");
  function finishBook(book: Book) {
    const library = current();
    const updated = {
      ...book,
      status: "Read" as const,
      finished: book.finished || dayKey(new Date()),
    };
    save({
      ...library,
      books: library.books.map((b) => (b.id === book.id ? updated : b)),
    });
    celebration(book.title);
  }
  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => celebration(""), 3500);
    return () => clearTimeout(t);
  }, [celebrate]);
  const [tab, setTab] = useState(recovery ? "Books" : "Room"),
    [modal, show] = useState(""),
    [station, setStation] = useState(""),
    [selected, select] = useState<string>(),
    [editing, toggle] = useState(false),
    [chosen, pick] = useState<string>(),
    [snap, setSnap] = useState(false),
    [view, look] = useState<View>({ action: "home" }),
    [message, info] = useState("");
  const screen = useRoomScreen();
  const [parts, setParts] = useState<Book>();
  function manageParts(book: Book) {
    if (listening?.id === book.id) stop();
    setParts(book);
    show("parts");
  }
  const [listening, listen] = useState<Book>(),
    [wide, expand] = useState(false),
    [readingFile, readFile] = useState<Book>();
  const [pdfNote, setPdfNote] = useState<{
    book: Book;
    index: number;
    quote?: string;
  }>();
  async function readBook(item: Book, page?: number, file = latestCopy(item)) {
    if (!file) return;
    const book = { ...item, ebook: file };
    if (!iphone || ext(file.name) !== "pdf") {
      readFile(book);
      return;
    }
    try {
      const result = await native<{
        index: number;
        count: number;
        notes: boolean;
        quote: string;
      }>("pdf", {
        key: file.key,
        index: page ?? resume(file, { index: undefined }).index,
      });
      void syncTime();
      remember(file, { index: result.index, count: result.count });
      if (result.notes)
        setPdfNote({
          book,
          index: result.index,
          quote: result.quote.slice(0, 4000),
        });
    } catch {
      notify("Can’t open PDF. Reattach an unlocked copy.");
    }
  }
  const [playingAudio, setPlayingAudio] = useState(false);
  const listeningNow = !!listening && playingAudio;
  const playback = useRef(false);
  useEffect(() => {
    playback.current = listeningNow;
  }, [listeningNow]);
  const audioBook =
    listening &&
    books.find(
      (o) =>
        o.id === listening.id &&
        o.audio?.[0]?.key === listening.audio?.[0]?.key,
    )
      ? listening
      : undefined;
  function stop() {
    setPlayingAudio(false);
    listen(undefined);
    expand(false);
  }
  function mediaDone(item: Book) {
    if (
      listening?.id === item.id &&
      listening.audio?.length !== item.audio?.length
    )
      stop();
    store(item);
    open(item.id);
  }
  function removeAttachment(item: Book, kind: Attachment | "audio") {
    if (
      !confirm(
        "Remove this local copy and its position? Your original files and book notes will stay.",
      )
    )
      return;
    if (kind === "audio") mediaDone({ ...item, audio: undefined });
    else {
      const [ebook, ...copies] = readingCopies(item).filter(
        (f) => f.key !== kind.key,
      );
      mediaDone({ ...item, ebook, copies: copies.length ? copies : undefined });
    }
    releaseFiles(attached(item));
  }

  const capture = useRef<(() => string) | null>(null);
  const preview = useRef<((id: string, candidate?: Room) => void) | null>(null);
  const [visit, meet] = useState<Visit>();
  const [arrival, arrive] = useState("");
  useEffect(() => {
    if (!arrival) return;
    const timer = setTimeout(() => arrive(""), 760);
    return () => clearTimeout(timer);
  }, [arrival]);
  const [trip, sendPet] = useState<Outing>();
  const [happy, cheerPets] = useState(false);
  const wins = useRef(d.rewards?.wins ?? 0);
  const pending = useRef(false);
  useEffect(() => {
    if ((d.rewards?.wins ?? 0) > wins.current || celebrate)
      pending.current = true;
    wins.current = d.rewards?.wins ?? 0;
    if (!modal && tab === "Room" && pending.current) {
      pending.current = false;
      cheerPets(true);
    }
  }, [d.rewards?.wins, celebrate, modal, tab]);
  useEffect(() => {
    if (happy) {
      const timer = setTimeout(() => cheerPets(false), 2900);
      return () => clearTimeout(timer);
    }
  }, [happy]);
  const pet = room.items.find((i) => i.id === visit?.id);
  const [hunt, play] = useState(false);
  const lastPick = useRef<string | undefined>(undefined);
  const [seat, settle] = useState<Seat>();
  useTracking(seat ? (seat.pet ?? "") : undefined);
  const chair = room.items.find((i) => i.id === seat?.id);
  const available = room.items.find(seating);
  const pause = !!pet || hunt || !!chair;
  function sitDown(item: Item) {
    close();
    settle(sit(item, room));
  }
  const sky = useSky(room);
  const dusk = useMemo(
    () =>
      hunt
        ? { ...room, light: "Night" as const }
        : { ...room, light: sky.light, weather: sky.weather },
    [room, hunt, sky.light, sky.weather],
  );
  function greet(id: string, reaction: Reaction = "Pet") {
    close();
    const companion = room.items.find((i) => i.id === id);
    if (companion && isPet(companion) && reaction !== "Wake") {
      const changed = {
        ...room,
        items: room.items.map((i) =>
          i.id === id ? { ...i, affection: (i.affection ?? 0) + 1 } : i,
        ),
      };
      save({
        ...d,
        rooms: d.rooms.map((r) => (r.id === room.id ? changed : r)),
      });
    }
    meet((prev) => ({ id, reaction, tick: (prev?.tick ?? 0) + 1 }));
  }
  const [petEditor, openPetEditor] = useState(false);
  function decorate(item?: Item, choosePet = false) {
    openPetEditor(choosePet);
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
  useEffect(() => {
    if (!iphone) return;
    const mode =
      screen.full && !modal
        ? "immersive"
        : tab !== "Room" || shelf || modal
          ? "system"
          : sky.light === "Morning"
            ? "morning"
            : "night";
    function update() {
      const style =
        mode === "morning"
          ? document.documentElement.classList.contains("dark")
            ? "night"
            : "day"
          : mode;
      void send("display", style).catch(() => {});
    }
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [screen.full, modal, tab, !!shelf, sky.light]);

  const [lens, setLens] = useState<{ amount: number }>({ amount: 0 });
  function set(f: Filters) {
    filter(f);
  }
  useEffect(() => {
    setShelf(undefined);
    look({ action: "home" });
  }, [room.id, editing]);
  const filtered = useMemo(
    () => collectionBooks(books, filters, d.collections),
    [books, filters, d.collections],
  );
  const matched = useMemo(
    () =>
      Object.values(filters).some(Boolean)
        ? new Set(filtered.map((b) => b.id))
        : undefined,
    [filtered, filters],
  );
  const slots = useMemo(
    () => arrange(room, books, d.collections),
    [room, books, d.collections],
  );
  const b = books.find((o) => o.id === selected);
  const boxed =
    b &&
    room.boxes?.find((x) =>
      d.collections?.find((g) => g.id === x.id)?.members.includes(b.id),
    );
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
        .slice(0, 3),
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
    const b = books.find((o) => o.id === book.id);
    if (b) {
      if (b.status !== "Read" && book.status === "Read") {
        book = { ...book, finished: book.finished || dayKey(new Date()) };
        celebration(book.title);
      }
      const nextBooks = books.map((o) => (o === b ? book : o));
      const rooms = d.rooms.map((r) => {
        if (!book.cover || b.cover === book.cover) return r;
        const proposed = {
          ...r,
          order: r.order.map((p) =>
            p.id === book.id ? { ...p, pose: "Facing out" as const } : p,
          ),
        };
        const before = arrange(r, books, d.collections),
          after = arrange(proposed, nextBooks, d.collections);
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
        arrange(activeRoom(next), next.books, next.collections).has(book.id)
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
    const box = room.boxes?.find((x) =>
      d.collections?.find((g) => g.id === x.id)?.members.includes(id),
    );
    if (box) {
      try {
        const collection = d.collections!.find((g) => g.id === box.id)!;
        const next = activeRoom(
          placeBox(d, collection, { ...box, shelf: shelfId, row }),
        );
        const placed = arrange(next, books, d.collections);
        if ([...slots.keys()].some((k) => !placed.has(k))) throw Error();
        edit(next);
        return true;
      } catch {
        notify("The whole box needs more space. Try another row.");
        return false;
      }
    }
    const order = room.order.filter((p) => p.id !== id),
      old = room.order.find((p) => p.id === id)!;
    if (pose) order.splice(room.order.indexOf(old), 0, { ...old, pose });
    else {
      // Reserve the preceding books so a dragged book keeps its intended position among automatic placements.
      const prefix = [];
      for (const slot of slots.values()) {
        if (slot.box) continue;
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
    const arranged = arrange(r, books, d.collections);
    if (
      !arranged.has(id) ||
      [...slots.keys()].some((key) => !arranged.has(key))
    )
      return notify("That row is full. Try a different row.");
    edit(r);
    return true;
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector(".bp-reader[open],.bp-player[open]")) return;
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
        if (seat && !modal) {
          settle(undefined);
          return;
        }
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
  }, [modal, editing, viewing, tab, visit, hunt, screen.full, seat]);
  function go(name: string) {
    finishTime();
    setTab(name);
    toggle(false);
    setShelf(undefined);
    close();
    look({ action: "home" });
  }
  function photo() {
    close();
    try {
      const url = capture.current?.();
      if (url) download(url, "book-nook.png");
      else notify("Wait for your room to load, then try again.");
    } catch {
      notify("Couldn’t save a photo. Try Low graphics in Settings.");
    }
  }
  const currentPose = room.order.find((p) => p.id === selected);
  const open = (id: string) => {
    toggle(false);
    select(id);
    show("details");
  };
  const paused = !!(
    room.still ||
    d.low ||
    editing ||
    viewing ||
    pause ||
    readingFile ||
    wide ||
    tab !== "Room" ||
    modal ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  function callPet(target?: Item, from?: Item) {
    show("");
    const residents = room.items.filter((o) => isPet(o) && !o.parent);
    if (!residents.length)
      return notify("Place a pet on the floor in Edit first.");
    if (
      room.still ||
      d.low ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return notify("Pet walks need room motion and regular graphics.");
    const priority = (o: Item) => (o.kind === "petbed" ? 0 : isPet(o) ? 1 : 2);
    const targets = target
      ? [target]
      : room.items
          .filter((o) => perch(o.kind) || isPet(o))
          .sort((a, b) => priority(a) - priority(b));
    for (const friend of from ? [from] : residents)
      for (const dest of targets) {
        const plan = outing(room, friend, dest);
        if (plan) {
          sendPet(plan);
          return;
        }
      }
    notify("Leave a clear path to a bed, seat or second pet.");
  }
  useEffect(() => {
    if (paused) {
      sendPet(undefined);
      return;
    }
    if (listeningNow) {
      sendPet((old) => (old && !old.stay ? old : listeningSpot(room)));
      return;
    }
    sendPet((old) => (old?.stay ? undefined : old));
    let n = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const residents = room.items.filter((o) => isPet(o) && !o.parent);
      if (!residents.length) return;
      const friend = residents[n % residents.length];
      const choices = room.items.filter(
        (o) =>
          o !== friend &&
          (perch(o.kind) ||
            ["bowl", "toy", "mouse"].includes(o.kind) ||
            isPet(o)),
      );
      if (!choices.length) return;
      const preferred = routine(room, friend).target;
      choices.sort(
        (a, b) =>
          Number(b.kind === preferred || b.id === preferred) -
          Number(a.kind === preferred || a.id === preferred),
      );
      const offset = Math.floor(n++ / residents.length);
      for (let k = 0; k < choices.length; k++) {
        const plan = outing(
          room,
          friend,
          choices[(offset + k) % choices.length],
        );
        if (plan) {
          sendPet(plan);
          break;
        }
      }
    }, 24000);
    return () => clearInterval(timer);
  }, [paused, room.items, listeningNow]);
  useEffect(() => {
    if (trip && !trip.stay) {
      const arrival = setTimeout(
        () => {
          const library = current(),
            at = activeRoom(library);
          if (document.hidden || at.id !== room.id) return;
          const updated = rememberVisit(at, trip);
          if (at === updated) return;
          save({
            ...library,
            rooms: library.rooms.map((r) => (r.id === at.id ? updated : r)),
          });
          const bond = updated.friendships?.find(
            (f) =>
              [f.a, f.b].includes(trip.pet) && [f.a, f.b].includes(trip.target),
          );
          if (bond && (bond.visits <= 3 || bond.visits === 7))
            notify(
              friendLevel(bond.visits) +
                " · " +
                bond.visits +
                " playdate" +
                (bond.visits === 1 ? "" : "s"),
            );
        },
        Math.max(1000, trip.distance * 700) + 650,
      );
      const stop = setTimeout(
        () =>
          sendPet(
            playback.current ? listeningSpot(activeRoom(current())) : undefined,
          ),
        Math.max(2000, trip.distance * 1400) + 5700,
      );
      return () => {
        clearTimeout(arrival);
        clearTimeout(stop);
      };
    }
  }, [trip, room.id]);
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
      {!editing && !viewing && modal !== "details" && (
        <Dock
          tab={tab}
          go={go}
          add={() => {
            select(undefined);
            show("entry");
          }}
          edit={() => {
            go("Room");
            decorate();
          }}
          play={() => {
            go("Room");
            show("activities");
          }}
        />
      )}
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
          <div className={modal === "play" ? "canvas playing" : "canvas"}>
            <Scene
              seat={seat}
              library={books}
              destinations={d.rooms}
              outing={paused ? undefined : trip}
              happy={happy && !paused}
              obscured={!!readingFile || wide || modal === "play"}
              resting={!!readingFile || listeningNow}
              capture={capture}
              full={screen.full}
              visit={visit}
              greet={greet}
              watching={inspection.id}
              snap={snap}
              preview={preview}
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
                if (!editing && i.kind === "door") {
                  const dest = d.rooms.find((r) => r.id === i.destination);
                  if (!dest)
                    return notify("This doorway no longer connects to a room.");
                  sendPet(undefined);
                  arrive(dest.name);
                  save({ ...current(), active: dest.id });
                  return;
                }
                if (
                  !editing &&
                  ["petbed", "bowl", "toy", "mouse"].includes(i.kind)
                ) {
                  callPet(i);
                  return;
                }
                if (!editing && i.kind === "stand") {
                  const picked =
                    books.find((b) => b.id === i.displayBook) ??
                    books.find((b) => b.status === "Reading") ??
                    books[0];
                  if (picked) open(picked.id);
                  else show("entry");
                  return;
                }
                if (
                  !editing &&
                  ["lamp", "fire", "candle", "tv"].includes(i.kind)
                ) {
                  const next =
                    i.kind === "tv"
                      ? { ...i, channel: ((i.channel ?? 1) + 1) % 4 }
                      : { ...i, off: !i.off };
                  edit({
                    ...room,
                    items: room.items.map((o) => (o.id === i.id ? next : o)),
                  });
                  if (i.kind === "tv")
                    notify(
                      [
                        "TV off",
                        "Sunrise coast",
                        "Dusk peaks",
                        "Northern lights",
                      ][next.channel!],
                    );
                  return;
                }
                const game = playable(i)
                  ? i
                  : room.items.find(
                      (o) => o.parent === i.id && o.kind === "puzzle",
                    );
                if (!editing && game) {
                  setStation(game.id);
                  show("play");
                  return;
                }
                if (!editing && seating(i)) {
                  sitDown(i);
                  return;
                }
                if (!editing && isPet(i)) {
                  greet(i.id);
                  return;
                }
                if (screen.full) return;
                close();
                pick(i.id);
                toggle(true);
                document.querySelector(".editor")?.scrollTo(0, 0);
              }}
              move={(i, next) => {
                pick(i.id);
                document.querySelector(".editor")?.scrollTo(0, 0);
                if (next) edit(next);
                else notify("That spot is occupied.");
              }}
              drop={(id, s, row, before) => drop(id, s.id, row, before)}
            />
          </div>
        )}
        {viewing && (
          <ShelfBar
            full={screen.enter}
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
        {tab === "Journey" && (
          <Journey
            data={d}
            open={open}
            finish={finishBook}
            stats={() => show("stats")}
            decorate={() => {
              go("Room");
              decorate();
            }}
          />
        )}
        {!editing && !viewing && tab !== "Journey" && (
          <div className="room-bar">
            {tab === "Room" ? (
              <button
                ref={screen.button}
                type="button"
                className="enter-screen"
                title="Full screen (F)"
                aria-label="Full screen"
                onClick={screen.enter}
              >
                <Icon name="expand" size={19} />
              </button>
            ) : (
              <Btn
                name="stats"
                title="Statistics"
                click={() => show("stats")}
              />
            )}
            <div className="heading">
              {tab === "Room" ? (
                <button className="title" onClick={() => show("rooms")}>
                  <span>{room.name}</span>
                  <Icon name="down" size={17} />
                </button>
              ) : (
                <h1>My books</h1>
              )}
              <small>
                {books.length} {books.length === 1 ? "book" : "books"} ·{" "}
                {shelves.length}{" "}
                {shelves.length === 1 ? "bookcase" : "bookcases"}
                {books.length > slots.size
                  ? " · " + (books.length - slots.size) + " off shelf"
                  : ""}
              </small>
            </div>
            <Btn name="more" title="More" click={() => show("options")} />
          </div>
        )}
        {tab === "Room" &&
          !matched &&
          !editing &&
          !viewing &&
          !pause &&
          !inspection.zoomed &&
          !screen.full &&
          !modal &&
          !audioBook &&
          !readingFile && (
            <Continue
              books={books}
              open={(book, audio) => {
                if (audio) {
                  listen(book);
                  expand(true);
                } else void readBook(book);
              }}
            />
          )}
        {tab === "Room" && matched && !editing && !viewing && (
          <div className="filter-chip">
            <button onClick={() => go("Books")}>
              <Icon name="filters" size={16} />
              {filtered.length} {filtered.length === 1 ? "match" : "matches"}
            </button>
            <Btn name="close" title="Clear filters" click={() => set({})} />
          </div>
        )}
        {tab === "Books" && (
          <Search
            organize={() => {
              select(undefined);
              show("collections");
            }}
            d={d}
            filters={filters}
            set={set}
            books={filtered}
            open={open}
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
            {!editing && !!shelves.length && !inspection.zoomed && (
              <BookRail
                books={rail}
                empty={!books.length}
                open={open}
                browse={() => {
                  if (books.length) browse();
                  else {
                    select(undefined);
                    show("entry");
                  }
                }}
              />
            )}
            {!editing && inspection.zoomed && (
              <div className="look-tools">
                <Btn
                  title="Reset camera"
                  name="reset"
                  click={() => look({ action: "home" })}
                />
                {!!shelves.length && (
                  <Btn
                    name="books"
                    title="View shelf"
                    click={() =>
                      browse(
                        watched ? slots.get(watched.id)?.shelf.id : undefined,
                      )
                    }
                  />
                )}
              </div>
            )}
            {editing && (
              <Editor
                petsFirst={petEditor}
                {...{ room, books, chosen, pick, snap, notify, preview }}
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
                aria-label="Pets"
                title="Pets"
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
        {screen.full && !seat && (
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
        {seat && chair && (
          <ChairView
            room={room}
            seat={seat}
            books={books}
            update={settle}
            leave={() => settle(undefined)}
            edit={() => {
              settle(undefined);
              decorate(chair);
            }}
            atmosphere={() => show("atmosphere")}
            playing={audioBook}
            obscured={!!readingFile || wide || modal === "play"}
            attach={(book, existing) => {
              if (
                listening?.id === book.id &&
                listening.audio?.length !== book.audio?.length
              )
                stop();
              if (existing)
                save({
                  ...d,
                  books: books.map((o) => (o.id === book.id ? book : o)),
                });
              else store(book);
            }}
            open={(book, audio) => {
              if (audio) {
                if (book.id !== audioBook?.id) listen(book);
                expand(true);
              } else void readBook(book);
            }}
          />
        )}
        {arrival && (
          <div role="status" key={arrival} className="arrival">
            <strong>{arrival}</strong>
          </div>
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
          roam={(from, to) => callPet(to, from)}
          close={close}
          help={() => show("help")}
          hunt={() => {
            close();
            play(true);
            look({ action: "home" });
          }}
          canPick={onDisplay.length > 0}
          pick={surprise}
          decorate={() => decorate(undefined, true)}
        />
      )}
      <Preferences {...{ modal, close, d, notify }} />
      {modal === "rewards" && <Rewards data={d} close={close} />}
      {(modal === "games" || modal === "play") && (
        <Games
          room={room}
          station={modal === "play" ? station : ""}
          open={(id) => {
            setStation(id);
            show("play");
          }}
          close={close}
        />
      )}
      {modal === "atmosphere" && <Atmosphere room={room} close={close} />}
      {modal === "options" && (
        <Options
          sit={available ? () => sitDown(available) : undefined}
          room={tab === "Room" ? dusk : undefined}
          low={d.low}
          show={show}
          close={close}
          photo={photo}
          zoom={(action) => {
            look({ action });
            close();
          }}
          change={(light) => {
            if (room.daylight || room.light !== light)
              edit({ ...room, light, daylight: false });
            close();
          }}
        />
      )}
      {modal === "combine" && b && (
        <Combine book={b} close={() => open(b.id)} />
      )}
      {modal === "parts" && parts && b && (
        <AudioParts
          book={parts}
          close={() => {
            setParts(undefined);
            show("details");
          }}
        />
      )}
      {modal === "entry" && (
        <Entry
          book={b}
          done={(item) =>
            item.ebook || item.audio ? mediaDone(item) : store(item)
          }
          close={close}
        />
      )}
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
      {modal === "move-book" && b && (
        <MoveBook
          book={b}
          boxed={!!boxed}
          shelves={shelves}
          slots={slots}
          close={() => show("details")}
          move={(s, n, before) => {
            if (!drop(b.id, s, n, before)) return false;
            set({});
            go("Room");
            browse(s, b.id);
            return true;
          }}
        />
      )}
      {modal === "collections" && (
        <Collections
          data={d}
          book={b}
          open={open}
          close={() => (b ? show("details") : close())}
          locate={(id) => {
            const first = [...slots.values()].find((s) => s.box?.id === id);
            if (!first) {
              close();
              notify("Box off shelf. Choose Move box from a book.");
              return;
            }
            set({});
            go("Room");
            browse(first.shelf.id, first.book.id);
          }}
          deleted={(id) => {
            if (filters.collection === id) set({ ...filters, collection: "" });
          }}
          browse={(id) => {
            go("Books");
            set({ collection: id });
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
            <div className="book-toolbar">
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
              <Btn name="close" title="Close" click={close} />
            </div>
          )}
          <header>
            <h2>{b.title}</h2>
            {!reading && <Btn name="close" title="Close" click={close} />}
          </header>
          {(tab !== "Room" || !slots.has(b.id)) && (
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
          <Progress book={b} />
          <div className="organize-book">
            <button className="group-entry" onClick={() => show("collections")}>
              <Icon name="books" size={18} />
              <span>
                {d.collections
                  ?.filter((g) => g.members.includes(b.id))
                  .map((g) => g.name)
                  .join(" · ") || "Add to a collection"}
              </span>
              <Icon name="next" size={16} />
            </button>
            <button className="move-trigger" onClick={() => show("move-book")}>
              <Icon name="arrow" size={17} />
              {boxed ? "Move box" : "Move book"}
            </button>
          </div>
          <div className="bp-files">
            {readingCopies(b).map((file) => (
              <div key={file.key}>
                <button
                  className="primary"
                  onClick={() => {
                    void readBook(b, undefined, file);
                  }}
                >
                  <Icon name="books" />
                  Read {ext(file.name).toUpperCase()}
                  {b.copies?.length ? <small>{file.name}</small> : null}
                </button>
                <Btn
                  name="trash"
                  title={
                    b.copies?.length
                      ? "Remove " + file.name
                      : "Remove reading copy"
                  }
                  click={() => removeAttachment(b, file)}
                />
              </div>
            ))}
            {b.audio && (
              <div>
                <button
                  className="primary"
                  onClick={() => {
                    if (audioBook?.id !== b.id) listen(b);
                    expand(true);
                    close();
                  }}
                >
                  <Icon name="listen" />
                  Listen
                  {b.audio.length > 1 ? " · " + b.audio.length + " tracks" : ""}
                </button>
                <Btn
                  name="trash"
                  title="Remove audiobook"
                  click={() => removeAttachment(b, "audio")}
                />
              </div>
            )}
            {b.audio && (
              <button className="parts-entry" onClick={() => manageParts(b)}>
                <Icon name="list" size={19} />
                Add or arrange audio parts
                <Icon name="next" size={16} />
              </button>
            )}
            <ImportFiles book={b} done={mediaDone} manage={manageParts} />
            {books.some((o) => o.id !== b.id && attached(o).length > 0) && (
              <button
                className="parts-entry"
                onClick={() => {
                  stop();
                  finishTime();
                  show("combine");
                }}
              >
                <Icon name="books" size={19} />
                Combine books
                <Icon name="next" size={16} />
              </button>
            )}
          </div>
          {tab === "Books" && slots.has(b.id) && (
            <button
              className="soft mr-2 mb-2"
              onClick={() => {
                setTab("Room");
                browse(slots.get(b.id)!.shelf.id, b.id);
              }}
            >
              <Icon name="reset" size={17} />
              Find in room
            </button>
          )}
          <button className="soft" onClick={() => show("covers")}>
            Change cover
          </button>
          <p>
            {b.status} {b.pages > 0 ? " · " + b.pages + " pages" : ""}{" "}
            {"★".repeat(b.rating)} {b.favorite ? "♥" : ""}
          </p>
          <BookTime book={b} data={d} />
          <button
            className="soft w-full my-2"
            onClick={() => {
              const prior = room.items.find((o) => o.kind === "stand");
              const stand = {
                ...(prior ?? piece("stand", 0, 1.5, "#875032")),
                displayBook: b.id,
              };
              const next = prior
                ? {
                    ...room,
                    items: room.items.map((o) =>
                      o.id === stand.id ? stand : o,
                    ),
                  }
                : place(room, stand, true, true);
              if (!next?.items.find((o) => o.id === stand.id)?.parent && !prior)
                return notify("Make space on a table or desk in Edit first.");
              edit(next!);
              close();
              leaveShelf();
              setTab("Room");
              notify("Book displayed. Tap its cover to reopen.");
            }}
          >
            <Icon name="books" size={17} />
            Display on table
          </button>
          {b.status !== "Read" && (
            <button
              className="soft w-full my-2"
              onClick={() => {
                finishTime();
                finishBook(b);
                close();
              }}
            >
              <Icon name="spark" size={17} /> Mark as finished
            </button>
          )}
          <small>{[b.started, b.finished].filter(Boolean).join(" – ")}</small>
          <p>{[...b.genres, ...b.tags].join(" • ")}</p>
          <p className="whitespace-pre-line">{b.notes}</p>
          {!boxed && (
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
          )}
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
                if (
                  confirm(
                    "Delete " +
                      b.title +
                      (attached(b).length
                        ? " and its local attachments?"
                        : "?"),
                  )
                ) {
                  save(
                    updateBooks(
                      d,
                      books.filter((o) => o !== b),
                    ),
                    "reset",
                  );
                  releaseFiles(attached(b));
                  close();
                }
              }}
            />
          </div>
        </aside>
      )}
      {pdfNote && (
        <Journal
          file={pdfNote.book.ebook!}
          spot={{ index: pdfNote.index, position: 0, quote: pdfNote.quote }}
          go={(m) => void readBook(pdfNote.book, m.index, pdfNote.book.ebook)}
          close={() => setPdfNote(undefined)}
        />
      )}
      {readingFile?.ebook && (
        <Reader
          bookId={readingFile.id}
          friend={
            room.items
              .filter((i) => !seat || seat.pet === i.id)
              .filter(isPet)
              .sort((a, b) => (b.affection ?? 0) - (a.affection ?? 0))[0]
          }
          file={readingFile.ebook}
          title={readingFile.title}
          close={() => readFile(undefined)}
        />
      )}
      {audioBook && (
        <Player
          key={audioBook.audio![0].key}
          book={audioBook}
          onPlaying={setPlayingAudio}
          close={stop}
          visible={
            !modal &&
            !editing &&
            !pause &&
            !screen.full &&
            !viewing &&
            !readingFile
          }
          wide={wide}
          expand={expand}
        />
      )}
      {celebrate && (
        <div className="j-finished" role="status">
          <Icon name="spark" />
          <span>
            Book finished!<small>{celebrate}</small>
          </span>
          <Icon name="paw" />
        </div>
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
