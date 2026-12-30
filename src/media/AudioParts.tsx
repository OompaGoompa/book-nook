import { useEffect, useRef, useState } from "react";
import { type Attachment, type Book } from "../model";
import { current, save, useStore } from "../storage";
import { iphone } from "../platform";
import { Modal } from "../ui/Entry";
import { Icon } from "../ui/Icon";
import { releaseFiles } from "./ImportFiles";
import {
  stash,
  native,
  resume,
  remember,
  sortParts,
  groupFiles,
} from "./files";
import { reorderParts } from "./parts";
import "./parts.css";

export function AudioParts({ book, close }: { book: Book; close: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [parts, set] = useState(book.audio!);
  const [busy, work] = useState(false),
    [error, fail] = useState("");
  const staged = useRef<Attachment[]>([...book.audio!]);
  useEffect(() => () => releaseFiles(staged.current), []);
  const original = useRef(
    current().books.find((b) => b.id === book.id)!,
  ).current;
  const before = original.audio!;
  const changed =
    parts.length !== before.length ||
    parts.some((f, i) => before[i]?.key !== f.key);
  function move(i: number, delta: number) {
    const next = [...parts];
    next.splice(i + delta, 0, ...next.splice(i, 1));
    set(next);
  }
  async function add(files: File[]) {
    work(true);
    fail("");
    let refs: Attachment[] = [];
    try {
      refs = await stash(files);
      if (!refs.length || !input.current?.isConnected) return;
      const { ebook, audio } = groupFiles(refs);
      if (ebook)
        throw Error(
          "Select audio files only. Attach the reading copy from the book details.",
        );
      const matches = audio.filter((f) =>
        parts.some((o) => o.name === f.name && o.size === f.size),
      );
      if (
        matches.length &&
        !confirm(
          "A file with the same name and size is already included. Add this selection anyway?",
        )
      )
        return;
      staged.current.push(...audio);
      set([...parts, ...audio]);
      refs = [];
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not import these parts.");
    } finally {
      releaseFiles(refs);
      work(false);
    }
  }
  async function commit() {
    work(true);
    fail("");
    try {
      const first = before[0],
        position = {
          ...resume(first, {
            index: 0,
            time: 0,
            duration: 0,
            speed: 1,
            stamp: 0,
          }),
          ...(iphone
            ? await native<
                Partial<{
                  index: number;
                  time: number;
                  duration: number;
                  speed: number;
                }>
              >("position", { key: first.key })
            : {}),
        };
      const data = current();
      const { next, removed, locate } = reorderParts(data, original, parts);
      const index = locate(position.index);
      const lost = before.filter(
        (f) => !parts.some((p) => p.key === f.key),
      ).length;
      if (
        lost &&
        !confirm(
          "Remove " +
            lost +
            " part(s) from this book?" +
            (removed
              ? " This also removes " + removed + " bookmark(s) on those parts."
              : "") +
            (index === undefined && position.time
              ? " The saved part will be removed."
              : "") +
            " Original files stay in Files.",
        )
      )
        return;
      const saved = index === undefined ? undefined : { ...position, index };
      const ok = await new Promise<boolean>((resolve) =>
        save(next, "keep", resolve),
      );
      if (!ok) {
        if (current() === next) useStore.setState({ data });
        throw Error("Could not save parts. Check free space and try again.");
      }
      if (saved && (saved.stamp || saved.time || saved.duration))
        remember(parts[0], saved);
      else
        try {
          localStorage.removeItem("bp-" + parts[0].key);
        } catch {
          /* optional cache */
        }
      if (iphone)
        await native("order", { key: parts[0].key, ...saved }).catch(() =>
          alert("Parts saved. Check your listening position before playing."),
        );
      releaseFiles(before);
      close();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save parts.");
    } finally {
      work(false);
    }
  }
  return (
    <Modal
      title="Audio parts"
      close={() => {
        if (!busy) close();
      }}
    >
      <section className="track-editor">
        <div className="track-banner">
          <Icon name="listen" size={20} />
          <div>
            <strong>{book.title}</strong>
            <small>
              {parts.length} {parts.length === 1 ? "part" : "parts"} · One
              continuous audiobook
            </small>
          </div>
        </div>
        <p>
          Select several files at once or add them in batches. They play in the
          order below.
        </p>
        <input
          hidden
          multiple
          type="file"
          accept=".mp3,.m4b,.m4a,.wav,.aac"
          aria-label="Choose audio parts"
          ref={input}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) void add(files);
          }}
        />
        <div className="track-actions">
          <button
            className="soft"
            disabled={busy}
            onClick={() => (iphone ? void add([]) : input.current?.click())}
          >
            <Icon name="plus" size={18} />
            Add parts
          </button>
          <button
            disabled={busy || parts.length < 2}
            onClick={() => set(sortParts(parts))}
          >
            Sort by name
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <ol>
          {parts.map((f, i) => (
            <li key={f.key}>
              <span>{i + 1}</span>
              <div>
                <b>{f.name}</b>
                <small>
                  {(f.size / 1048576).toFixed(1)} MB
                  {before.some((o) => o.key === f.key) ? "" : " · New"}
                </small>
              </div>
              <button
                aria-label={"Move part " + (i + 1) + " up"}
                disabled={busy || !i}
                onClick={() => move(i, -1)}
              >
                <Icon name="down" size={18} />
              </button>
              <button
                aria-label={"Move part " + (i + 1) + " down"}
                disabled={busy || i === parts.length - 1}
                onClick={() => move(i, 1)}
              >
                <Icon name="down" size={18} />
              </button>
              <button
                aria-label={"Remove part " + (i + 1)}
                disabled={busy || parts.length === 1}
                onClick={() => set(parts.filter((o) => o !== f))}
              >
                <Icon name="trash" size={17} />
              </button>
            </li>
          ))}
        </ol>
        <footer>
          <button disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={busy || !changed}
            onClick={() => void commit()}
          >
            {busy ? "Working…" : "Save parts"}
          </button>
        </footer>
      </section>
    </Modal>
  );
}
