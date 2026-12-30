import { useState } from "react";
import type { Item, Book } from "../model";
import type { Slot } from "../layout";
import { Modal } from "./Entry";
import { Icon } from "./Icon";
import "./organize.css";
export function MoveBook({
  book,
  boxed,
  shelves,
  slots,
  close,
  move,
}: {
  book: Book;
  boxed: boolean;
  shelves: Item[];
  slots: Map<string, Slot>;
  close: () => void;
  move: (id: string, row: number, before?: string) => boolean;
}) {
  const old = slots.get(book.id);
  const [caseId, choose] = useState(old?.shelf.id ?? shelves[0]?.id);
  const [row, select] = useState(old?.row ?? 0);
  const [before, insert] = useState("");
  const [error, fail] = useState(false);
  const shelf = shelves.find((s) => s.id === caseId);
  const list = [...slots.values()].filter(
    (s) =>
      s.shelf.id === caseId &&
      s.book.id !== book.id &&
      (!old?.box || s.box?.id !== old.box.id),
  );
  return (
    <Modal title={boxed ? "Move box" : "Move book"} close={close}>
      <section className="move-sheet">
        <strong>{old?.box?.name ?? book.title}</strong>
        <p>
          {!shelf
            ? "Add a bookcase in Edit to place your books."
            : boxed
              ? "All volumes move together in collection order."
              : "Tap a row, then choose where the book goes."}
        </p>
        {shelf && (
          <>
            {shelves.length > 1 && (
              <label>
                Bookcase
                <select
                  value={caseId}
                  onChange={(e) => {
                    choose(e.target.value);
                    select(0);
                    insert("");
                    fail(false);
                  }}
                >
                  {shelves.map((s, i) => (
                    <option value={s.id} key={s.id}>
                      Case {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="row-picker">
              {Array.from({ length: shelf.rows }, (_, i) => {
                const n = shelf.rows - i - 1;
                const titles = list.filter((s) => s.row === n);
                return (
                  <button
                    key={n}
                    aria-label={"Row " + (n + 1)}
                    aria-pressed={row === n}
                    onClick={() => {
                      select(n);
                      insert("");
                      fail(false);
                    }}
                  >
                    Row {n + 1}
                    <span aria-hidden="true">
                      {titles.slice(0, 18).map((s) => (
                        <i
                          key={s.book.id}
                          style={{ background: s.book.color }}
                        />
                      ))}
                      {!titles.length && "Empty"}
                    </span>
                    {old?.row === n && old.shelf.id === caseId && (
                      <small>Current</small>
                    )}
                  </button>
                );
              })}
            </div>
            {!boxed && (
              <label>
                Position
                <select
                  value={before}
                  onChange={(e) => {
                    insert(e.target.value);
                    fail(false);
                  }}
                >
                  <option value="">First available spot</option>
                  <option value="end">End of row</option>
                  {list
                    .filter((s) => s.row === row && !s.box)
                    .map((s) => (
                      <option key={s.book.id} value={s.book.id}>
                        Before {s.book.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {error && (
              <p role="alert">
                There isn’t enough space here. Try a different row.
              </p>
            )}
            <button
              className="primary w-full"
              onClick={() =>
                fail(
                  !move(
                    caseId,
                    row,
                    before === "end"
                      ? undefined
                      : before ||
                          list.find((s) => s.row === row && !s.box)?.book.id,
                  ),
                )
              }
            >
              <Icon name="arrow" size={18} />
              Move here
            </button>
          </>
        )}
      </section>
    </Modal>
  );
}
