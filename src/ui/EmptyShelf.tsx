import { createPortal } from "react-dom";
import { useState } from "react";
import { arrange, emptyCase, restoreCase } from "../layout";
import type { Room, Book, Item } from "../model";
import { edit, useStore } from "../storage";
import { Modal } from "./Entry";
import { Icon } from "./Icon";

export function EmptyShelf({
  room,
  books,
  shelf,
  notify,
}: {
  room: Room;
  books: Book[];
  shelf: Item;
  notify: (s: string) => void;
}) {
  const [confirm, show] = useState(false);
  const id = shelf.id;
  const groups = useStore((s) => s.data?.collections);
  const count = [...arrange(room, books, groups).values()].filter(
    (s) => s.shelf.id === id,
  ).length;
  const top = room.items.filter((i) => i.parent === id).length;
  const stored = room.order.filter((p) => p.stored === id).length;
  function restore() {
    const next = restoreCase(room, books, id, groups);
    const back = stored - next.order.filter((p) => p.stored === id).length;
    if (back) edit(next);
    notify(
      back === stored
        ? "Books put back."
        : back
          ? back + " put back. The rest need more space."
          : "No room on the original rows. Choose a row from Books.",
    );
  }
  return (
    <>
      <div className="case-actions">
        {(count > 0 || !!top || !stored) && (
          <button
            className="soft"
            disabled={!count && !top}
            onClick={() => show(true)}
          >
            <Icon name="books" size={17} />
            Empty bookshelf
          </button>
        )}
        {!!stored && (
          <button className="soft" onClick={restore}>
            <Icon name="undo" size={17} />
            Put books back
          </button>
        )}
      </div>
      {confirm &&
        createPortal(
          <Modal title="Empty bookshelf?" close={() => show(false)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const remove = new FormData(e.currentTarget).has("top");
                edit(emptyCase(room, books, id, remove, groups));
                show(false);
                notify("Bookshelf emptied. Undo is available in Edit room.");
              }}
            >
              <p>
                {count
                  ? `Move all ${count} ${count === 1 ? "book" : "books"} off this case, including any hidden by filters? Your books, covers and notes stay in Books. Other cases stay as they are.`
                  : "This case has no books. Remove the decorations on top?"}
              </p>
              {!!top && !!count && (
                <label
                  style={{ display: "flex", textTransform: "none" }}
                  className="my-4 items-center gap-2"
                >
                  <input type="checkbox" name="top" />
                  Also remove decorations on top ({top})
                </label>
              )}
              {!count && <input type="hidden" name="top" />}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  className="soft"
                  onClick={() => show(false)}
                >
                  Cancel
                </button>
                <button className="primary" type="submit">
                  Empty bookshelf
                </button>
              </div>
            </form>
          </Modal>,
          document.body,
        )}
    </>
  );
}
