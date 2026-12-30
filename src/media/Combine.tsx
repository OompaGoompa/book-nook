import { useState } from "react";
import { current, restore } from "../storage";
import { iphone } from "../platform";
import { syncTime } from "../tracking";
import type { Book } from "../model";
import { Modal } from "../ui/Entry";
import { attached, native, resume } from "./files";
import { combine } from "./mergeEntries";
export function Combine({ book, close }: { book: Book; close: () => void }) {
  const [source, pick] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const choices = current().books.filter(
    (o) => o.id !== book.id && attached(o).length,
  );
  const other = choices.find((o) => o.id === source);
  async function commit() {
    if (
      !other ||
      busy ||
      !confirm(
        "Combine “" +
          other.title +
          "” into “" +
          book.title +
          "”? This removes the extra shelf entry and cannot be undone.",
      )
    )
      return;
    wait(true);
    try {
      await syncTime();
      const first = other.audio?.[0];
      const position =
        first && book.audio
          ? {
              ...resume(first, { time: 0, index: 0 }),
              ...(iphone
                ? await native<object>("position", { key: first.key })
                : {}),
            }
          : undefined;
      const d = current();
      await restore(combine(d, book, other, position));
      close();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not combine these entries.");
      wait(false);
    }
  }
  return (
    <Modal
      title="Combine books"
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="bp-match">
        <strong>Keep {book.title}</strong>
        <p>
          This book keeps its cover, shelf position and details. Files, notes,
          reading time and collections come with it.
        </p>
        <label className="file-target">
          Bring files from
          <select
            disabled={busy}
            value={source}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Choose another entry</option>
            {choices.map((o, j) => (
              <option key={o.id} value={o.id}>
                {j + 1}. {o.title} · {attached(o)[0].name}
              </option>
            ))}
          </select>
        </label>
        {other && (
          <>
            <strong>{other.title}</strong>
            <ul>
              {attached(other).map((f) => (
                <li key={f.key}>{f.name}</li>
              ))}
            </ul>
            {book.audio && other.audio && (
              <p>
                Tracks will be appended. The second listening position becomes a
                bookmark.
              </p>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button
          className="primary"
          disabled={!other || busy}
          onClick={() => void commit()}
        >
          {busy ? "Saving…" : "Combine into one book"}
        </button>
        <button disabled={busy} onClick={close}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
