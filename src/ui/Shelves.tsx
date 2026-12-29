import { useRef, type TouchEvent } from "react";
import type { Book, Item } from "../model";
import type { ShelfView } from "../shelfView";
import { Btn, Icon } from "./Icon";
import { Cover } from "./Entry";

export function ShelfBar({
  full,
  view,
  name,
  shelves,
  pages,
  count,
  change,
  exit,
  turn,
  zoom,
}: {
  full: () => void;
  view: ShelfView;
  name: string;
  shelves: Item[];
  pages: number;
  count: number;
  change: (s: ShelfView) => void;
  exit: () => void;
  turn: (n: number) => void;
  zoom: (amount: number) => void;
}) {
  const idx = shelves.findIndex((s) => s.id === view.id);
  return (
    <>
      <div className="shelf-header">
        <button className="back" onClick={exit}>
          <Icon name="back" />
          Room
        </button>
        {shelves.length > 1 ? (
          <select
            aria-label="Choose bookcase"
            value={view.id}
            onChange={(e) =>
              change({ ...view, id: e.target.value, page: 0, focus: undefined })
            }
          >
            {shelves.map((s, i) => (
              <option key={s.id} value={s.id}>
                Bookcase {i + 1}
              </option>
            ))}
          </select>
        ) : (
          <strong>{name}</strong>
        )}
        <span>
          {count} {count === 1 ? "book" : "books"}
        </span>
        <Btn name="expand" title="Full screen" click={full} />
      </div>
      <div className="shelf-controls">
        <div className="switcher">
          {["Covers", "As arranged"].map((label, i) => (
            <button
              key={label}
              aria-pressed={view.covers === !i}
              onClick={() => change({ ...view, covers: !i, focus: undefined })}
            >
              <Icon name={i ? "books" : "grid"} size={17} />
              {label}
            </button>
          ))}
        </div>
        {view.covers ? (
          <div className="turn">
            <Btn
              name="back"
              title="Previous covers"
              click={() => turn(-1)}
              disabled={!view.page}
            />
            <span aria-live="polite">
              {pages > 1
                ? "Page " + (view.page + 1) + " of " + pages
                : count
                  ? "Tap a cover"
                  : "No books on this shelf"}
            </span>
            <Btn
              name="arrow"
              title="Next covers"
              click={() => turn(1)}
              disabled={view.page + 1 >= pages}
            />
          </div>
        ) : (
          <div className="turn">
            <Btn name="minus" title="Zoom shelf out" click={() => zoom(-1)} />
            <button onClick={() => zoom(0)}>
              <Icon name="reset" size={18} />
              Fit shelf
            </button>
            <Btn name="plus" title="Zoom shelf in" click={() => zoom(1)} />
          </div>
        )}
      </div>
      <span className="sr-only">
        Bookcase {idx + 1}.{" "}
        {view.covers
          ? "Swipe through covers."
          : "Pinch to zoom. Hold a book to move it."}
      </span>
    </>
  );
}

export function BookRail({
  books,
  empty,
  open,
  browse,
}: {
  books: Book[];
  empty: boolean;
  open: (id: string) => void;
  browse: () => void;
}) {
  return (
    <section className="shelf-preview" aria-label="Books on display">
      {books.length > 0 && (
        <button
          className="fan"
          aria-label={"Open " + books[0].title}
          onClick={() => open(books[0].id)}
        >
          {books.map((book) => (
            <Cover book={book} key={book.id} />
          ))}
        </button>
      )}
      <button className="browse" onClick={browse}>
        {!books.length && <Icon name={empty ? "plus" : "books"} size={18} />}{" "}
        {empty ? "Add your first book" : "Browse shelf"}
        <Icon name="next" size={15} />
      </button>
    </section>
  );
}
export function PullHandle({ close }: { close: () => void }) {
  const start = useRef<number | undefined>(undefined);
  function release(e: TouchEvent) {
    if (
      start.current !== undefined &&
      e.changedTouches[0].clientY - start.current > 40
    )
      close();
    start.current = undefined;
  }
  return (
    <button
      className="pull-handle"
      aria-label="Dismiss book"
      onClick={close}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientY;
      }}
      onTouchEnd={release}
    >
      <span />
    </button>
  );
}
