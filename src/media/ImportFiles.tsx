import { useRef, useState } from "react";
import { blank, type Attachment, type Book } from "../model";
import { iphone } from "../platform";
import {
  accept,
  attached,
  discard,
  ext,
  groupFiles,
  stash,
  titleFrom,
} from "./files";
import { epub } from "./epub";
import { Icon } from "../ui/Icon";
import { current } from "../storage";
export function releaseFiles(files: Attachment[]) {
  const kept = new Set(
    current()
      .books.flatMap(attached)
      .map((f) => f.key),
  );
  void discard(files.filter((f) => !kept.has(f.key))).catch(() => {});
}
export function ImportFiles({
  book,
  done,
  manage,
}: {
  book?: Book;
  done: (b: Book) => void;
  manage?: (b: Book) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function add(list: File[]) {
    wait(true);
    fail("");
    let refs: Attachment[] = [];
    try {
      refs = await stash(list);
      if (!refs.length) return;
      const { ebook, audio } = groupFiles(refs);
      const first = ebook || audio[0];
      const next = book
        ? { ...book, sample: false }
        : {
            ...blank(),
            status: "Reading" as const,
            title: titleFrom(first.name),
          };
      if (ebook) {
        if (ext(ebook.name) === "epub") {
          const doc = await epub(ebook);
          if (!book) {
            next.title = doc.title || next.title;
            next.author = doc.author || "";
          }
          if (!next.cover) next.cover = await doc.cover().catch(() => "");
          await doc.close();
        }
        next.ebook = ebook;
      }
      if (audio.length) next.audio = [...(book?.audio ?? []), ...audio];
      if (!input.current?.isConnected) return;
      if (book?.audio && audio.length && !ebook && manage) {
        manage(next);
        refs = [];
        return;
      }
      if (
        ebook &&
        book?.ebook &&
        !confirm(
          "Replace the reading copy and its saved position? Your original files stay in Files.",
        )
      )
        return;
      done(next);
      refs = [];
      if (book) releaseFiles(attached(book));
    } catch (err) {
      fail(
        err instanceof Error && err.message.length < 130
          ? err.message
          : "Couldn’t import. Check storage and choose an unlocked file.",
      );
    } finally {
      wait(false);
      if (refs.length) await discard(refs).catch(() => {});
    }
  }
  return (
    <div className="bp-import">
      <input
        hidden
        ref={input}
        aria-label="Choose book files"
        type="file"
        multiple
        accept={accept}
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          e.target.value = "";
          if (list.length) void add(list);
        }}
      />
      <button
        className="bp-attach"
        disabled={busy}
        onClick={() => (iphone ? void add([]) : input.current?.click())}
      >
        <Icon name="books" size={24} />
        <span>
          {busy
            ? "Saving on this device…"
            : book
              ? "Attach or replace files"
              : "Import from Files"}
          <small>EPUB, PDF or audio · Select multiple parts for one book</small>
        </span>
        <Icon name="next" size={16} />
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
