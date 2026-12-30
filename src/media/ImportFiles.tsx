import { useRef, useState, useEffect } from "react";
import { blank, type Attachment, type Book } from "../model";
import { iphone } from "../platform";
import {
  accept,
  addCopies,
  baseTitle,
  matchingBook,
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
  const [target, select] = useState("");
  const [suggestion, suggest] = useState<{ incoming: Book; match: Book }>();
  const staged = useRef<Attachment[]>([]);
  useEffect(() => () => releaseFiles(staged.current), []);
  const books = current().books;
  function finish(incoming: Book, destination?: Book) {
    if (destination) {
      const duplicate = attached(incoming).some((f) =>
        attached(destination).some(
          (o) => o.name === f.name && o.size === f.size,
        ),
      );
      if (
        duplicate &&
        !confirm(
          "This book already has a file with the same name and size. Keep both copies?",
        )
      )
        return false;
    }
    const next = destination ? addCopies(destination, incoming) : incoming;
    if (book?.audio && incoming.audio && !incoming.ebook && manage)
      manage(next);
    else done(next);
    staged.current = [];
    suggest(undefined);
    return true;
  }
  async function add(list: File[]) {
    wait(true);
    fail("");
    let refs: Attachment[] = [];
    try {
      refs = await stash(list);
      if (!refs.length) return;
      const { ebook, copies, audio } = groupFiles(refs);
      const first = ebook ?? audio[0];
      const incoming: Book = {
        ...blank(),
        status: "Reading",
        title: baseTitle(titleFrom(first.name)),
        ebook,
        copies: copies.length ? copies : undefined,
        audio: audio.length ? audio : undefined,
      };
      const destination = book ?? current().books.find((b) => b.id === target);
      if (target && !destination)
        throw Error("Choose a book still in the library.");
      if (ebook && ext(ebook.name) === "epub") {
        const doc = await epub(ebook);
        try {
          incoming.title = doc.title || incoming.title;
          incoming.author = doc.author || "";
          if (!destination?.cover)
            incoming.cover = await doc.cover().catch(() => "");
        } finally {
          await doc.close();
        }
      }
      if (!input.current?.isConnected) return;
      const match = !destination && matchingBook(current().books, incoming);
      if (match) {
        staged.current = refs;
        refs = [];
        suggest({ incoming, match });
        return;
      }
      if (finish(incoming, destination)) refs = [];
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
  if (suggestion)
    return (
      <div className="bp-match">
        <strong>Already on your shelf?</strong>
        <p>
          {suggestion.match.title}{" "}
          {suggestion.match.author && " · " + suggestion.match.author}
        </p>
        <button
          className="primary"
          onClick={() => finish(suggestion.incoming, suggestion.match)}
        >
          Add files to this book
        </button>
        <button className="soft" onClick={() => finish(suggestion.incoming)}>
          Create separate book
        </button>
        <button
          onClick={() => {
            releaseFiles(staged.current);
            staged.current = [];
            suggest(undefined);
          }}
        >
          Cancel
        </button>
      </div>
    );
  return (
    <div className="bp-import">
      {!book && books.length > 0 && (
        <label className="file-target">
          Save files to
          <select
            value={target}
            disabled={busy}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">New book · check for a match</option>
            {[...books]
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((b) => (
                <option value={b.id} key={b.id}>
                  {b.title}
                  {b.author && " · " + b.author}
                </option>
              ))}
          </select>
        </label>
      )}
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
              ? "Add files to this book"
              : "Import from Files"}
          <small>EPUB, PDF and audio · One book, multiple files</small>
        </span>
        <Icon name="next" size={16} />
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
