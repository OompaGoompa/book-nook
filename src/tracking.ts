import { useEffect } from "react";
import { create } from "zustand";
import { current, save, activeRoom } from "./storage";
import { iphone } from "./platform";
import { native } from "./media/files";
import { isPet } from "./companions";
import { addTime, type Entry } from "./sessions";

type Paper = {
  blocked: boolean;
  running: boolean;
  book: string;
  seconds: number;
};
export const usePaper = create<Paper>(() => ({
  blocked: false,
  running: false,
  book: "",
  seconds: 0,
}));
let reader = "",
  playing = false,
  lastTouch = 0,
  front = true,
  previous = 0;
let companion: string | undefined;
let queue: Entry[] = [];
let lastWrite = 0;
function pet() {
  const pets = activeRoom(current()).items.filter(isPet);
  return companion === undefined
    ? pets.sort((a, b) => (b.affection ?? 0) - (a.affection ?? 0))[0]?.id
    : companion;
}
function flush() {
  if (queue.length) {
    const entries = queue;
    queue = [];
    save(addTime(current(), entries, pet()));
  }
  lastWrite = Date.now();
}
export function credit(e: Entry) {
  if (e.seconds > 0) queue.push(e);
  if (Date.now() - lastWrite >= 10000) flush();
}
function advance() {
  const now = Date.now(),
    start = previous;
  previous = now;
  if (!front || playing || !start || now <= start) return;
  const manual = usePaper.getState();
  if (!reader && !manual.running) return;
  const end = reader ? Math.min(now, lastTouch + 180000) : now;
  const seconds = (end - start) / 1000;
  if (seconds <= 0) return;
  if (!reader) usePaper.setState({ seconds: manual.seconds + seconds });
  credit({ book: reader || manual.book, kind: "read", end, seconds });
}
export function paper(book: string, running: boolean, reset = false) {
  advance();
  flush();
  const old = usePaper.getState();
  usePaper.setState({
    book,
    running,
    seconds: reset || book !== old.book ? 0 : old.seconds,
  });
}
export function listening(on: boolean) {
  if (on === playing) return;
  advance();
  playing = on;
  usePaper.setState({ blocked: on });
  if (on) usePaper.setState({ running: false });
  flush();
  if (!on) void syncTime();
}
export function reading(book: string) {
  advance();
  reader = book;
  lastTouch = Date.now();
  if (book) usePaper.setState({ running: false });
  flush();
}
export function finishTime() {
  advance();
  flush();
  void syncTime();
}

// Native batches are immutable until the library write succeeds. If iOS suspends
// between the write and acknowledgment, its receipt prevents duplicate credit.
type Batch = {
  id?: string;
  rows?: { key: string; end: number; seconds: number }[];
};
let syncing = false,
  again = false;
export async function syncTime() {
  if (!iphone) return;
  if (syncing) {
    again = true;
    return;
  }
  syncing = true;
  try {
    let ack: string | undefined;
    for (let i = 0; i < 4; i++) {
      const batch: Batch = await native("journey", { ack });
      if (!batch?.id || !batch.rows) break;
      const d = current();
      const entries: Entry[] = [];
      for (const row of batch.rows) {
        const book = d.books.find(
          (b) => b.audio?.[0].key === row.key || b.ebook?.key === row.key,
        );
        if (book)
          entries.push({
            book: book.id,
            kind: book.ebook?.key === row.key ? "read" : "listen",
            end: row.end * 1000,
            seconds: row.seconds,
          });
      }
      const next = addTime(d, entries, pet(), batch.id);
      const ok = await new Promise<boolean>((done) => save(next, "keep", done));
      if (!ok) break;
      ack = batch.id;
    }
  } catch {
    /* Pending batches remain on device for the next foreground sync. */
  } finally {
    syncing = false;
    if (again) {
      again = false;
      void syncTime();
    }
  }
}
export function useTracking(selected?: string) {
  useEffect(() => {
    companion = selected;
  }, [selected]);
  useEffect(() => {
    front = !document.hidden;
    previous = lastWrite = Date.now();
    const activity = () => {
      if (reader) {
        advance();
        lastTouch = Date.now();
      }
    };
    const visible = () => {
      advance();
      front = !document.hidden;
      flush();
      if (front) {
        lastTouch = Date.now();
        void syncTime();
      }
    };
    const id = setInterval(advance, 1000);
    const sync = setInterval(() => {
      if (front && playing) void syncTime();
    }, 10000);
    void syncTime();
    const events = ["pointerdown", "keydown", "wheel", "touchmove"];
    events.forEach((e) =>
      document.addEventListener(e, activity, { passive: true }),
    );
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pagehide", finishTime);
    return () => {
      clearInterval(id);
      clearInterval(sync);
      events.forEach((e) => document.removeEventListener(e, activity));
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pagehide", finishTime);
      finishTime();
    };
  }, []);
}
