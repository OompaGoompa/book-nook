import { useEffect, useState } from "react";
import type { Attachment, Book, Mark } from "../model";
import { id } from "../model";
import { current, save, useStore } from "../storage";
import { pageNumber, type Pagination } from "./pagination";
import { Modal } from "../ui/Entry";
import { Icon } from "../ui/Icon";
import { clock, ext, resume, latestCopy } from "./files";

type Spot = Pick<Mark, "index" | "position" | "quote" | "offset">;
export function location(file: Attachment, spot: Spot) {
  const n = spot.index + 1;
  if (ext(file.name) === "pdf") return "Page " + n;
  if (ext(file.name) === "epub") {
    const at = pageNumber(
      resume(file, { pagination: undefined as Pagination | undefined })
        .pagination,
      spot.index,
      spot.position,
    );
    return at
      ? "Page " + at.page + " of " + at.total
      : "Section " + n + " · " + Math.round(spot.position * 100) + "%";
  }
  return "Track " + n + " · " + clock(spot.position);
}

export function Journal({
  file,
  spot,
  go,
  close,
}: {
  file: Attachment;
  spot: Spot;
  go: (m: Mark) => void;
  close: () => void;
}) {
  const [note, write] = useState("");
  const marks =
    useStore((s) => s.data?.journal)?.filter((m) => m.key === file.key) ?? [];
  return (
    <Modal title="Bookmarks & notes" close={close}>
      <div className="bp-journal">
        <strong>{location(file, spot)}</strong>
        {spot.quote && <blockquote>{spot.quote}</blockquote>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = current();
            save({
              ...d,
              journal: [
                { id: id(), key: file.key, ...spot, note: note.trim() },
                ...(d.journal ?? []),
              ],
            });
            close();
          }}
        >
          <textarea
            maxLength={4000}
            rows={2}
            aria-label="Note"
            placeholder="Add an optional note…"
            value={note}
            onChange={(e) => write(e.target.value)}
          />
          <button className="primary w-full">
            {spot.quote
              ? "Save highlight"
              : note.trim()
                ? "Save note"
                : "Save bookmark"}
          </button>
        </form>
        {ext(file.name) === "epub" && !spot.quote && (
          <p>
            Select text in the book before opening this panel to highlight it.
          </p>
        )}
        {marks.map((m) => (
          <div className="bp-mark" key={m.id}>
            <button
              onClick={() => {
                close();
                go(m);
              }}
            >
              <strong>{location(file, m)}</strong>
              {m.quote && <blockquote>{m.quote}</blockquote>}
              {m.note && <span>{m.note}</span>}
            </button>
            <button
              aria-label="Delete bookmark"
              onClick={() => {
                if (confirm("Delete this saved place and its note?")) {
                  const d = current();
                  save({
                    ...d,
                    journal: d.journal?.filter((x) => x.id !== m.id),
                  });
                }
              }}
            >
              <Icon name="trash" size={17} />
            </button>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function useRefresh() {
  const [, tick] = useState(0);
  useEffect(() => {
    const refresh = () => tick((n) => n + 1);
    window.addEventListener("bp-position", refresh);
    return () => window.removeEventListener("bp-position", refresh);
  }, []);
}

export function progress(book: Book, audio: boolean) {
  const f = audio ? book.audio?.[0] : latestCopy(book);
  if (!f) return;
  const p = resume(f, {
    index: 0,
    ratio: 0,
    pagination: undefined as Pagination | undefined,
    count: 0,
    duration: 0,
    time: 0,
    stamp: 0,
  });
  if (!p.stamp) return;
  const at =
    !audio && ext(f.name) === "epub"
      ? pageNumber(p.pagination, p.index, p.ratio)
      : undefined;
  const detail = audio
    ? (book.audio!.length > 1 ? "Track " + (p.index + 1) + " · " : "") +
      clock(p.time)
    : at
      ? "Page " + at.page + " / " + at.total
      : (ext(f.name) === "pdf" ? "Page " : "Section ") +
        (p.index + 1) +
        (p.count ? " / " + p.count : "");
  const ratio = audio
    ? (p.index + (p.duration ? p.time / p.duration : 0)) / book.audio!.length
    : at
      ? at.page / at.total
      : (p.index + (ext(f.name) === "pdf" ? 1 : p.ratio)) / (p.count || 1);
  return {
    book,
    audio,
    stamp: p.stamp,
    detail:
      !audio && book.copies?.length
        ? ext(f.name).toUpperCase() + " · " + detail
        : detail,
    ratio: Math.min(1, ratio),
  };
}
export function Progress({ book }: { book: Book }) {
  useRefresh();
  return (
    <>
      {[false, true].map((a) => {
        const p = progress(book, a);
        return (
          p && (
            <small className="bp-progress" key={String(a)}>
              <Icon name={a ? "listen" : "books"} size={13} />
              {p.detail}
              <progress max={1} value={p.ratio} />
            </small>
          )
        );
      })}
    </>
  );
}
export function Continue({
  books,
  open,
}: {
  books: Book[];
  open: (b: Book, audio: boolean) => void;
}) {
  const p = books
    .flatMap((b) => [progress(b, false), progress(b, true)])
    .sort((a, b) => (b?.stamp ?? 0) - (a?.stamp ?? 0))[0];
  if (!p) return null;
  return (
    <button className="bp-continue" onClick={() => open(p.book, p.audio)}>
      <Icon name={p.audio ? "listen" : "books"} size={18} />
      <span>
        <small>
          Continue {p.audio ? "listening" : "reading"} · {p.detail}
        </small>
        <strong>{p.book.title}</strong>
      </span>
      <Icon name="arrow" size={16} />
    </button>
  );
}
