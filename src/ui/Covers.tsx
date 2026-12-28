import { useState, useEffect, useRef } from "react";
import { type Book } from "../model";
import { findCovers, localCover } from "../providers";
import { Modal, Cover } from "./Entry";
export function Covers({
  book,
  close,
  apply,
}: {
  book: Book;
  close: () => void;
  apply: (img: string, color: string) => void;
}) {
  const [text, set] = useState(book.title),
    [urls, show] = useState<string[]>([]),
    [msg, info] = useState(""),
    [pending, wait] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const active = useRef(true);
  const search = useRef<AbortController | null>(null);
  async function lookup(q: string) {
    if (!q.trim()) return;
    if (/^https:\/\//i.test(q)) return load(q);
    search.current?.abort();
    const ctrl = (search.current = new AbortController());
    info("Looking for covers…");
    show([]);
    try {
      const list = await findCovers(q.trim(), ctrl.signal);
      if (!ctrl.signal.aborted) {
        show(list);
        info(
          list.length ? "" : "No covers found. Try an ISBN or choose a photo.",
        );
      }
    } catch {
      if (!ctrl.signal.aborted)
        info("Search unavailable. Choose a photo or paste an image.");
    }
  }
  async function load(file: string | File) {
    search.current?.abort();
    wait(true);
    info("Saving cover…");
    try {
      const cover = await localCover(file);
      const color = await spineColor(cover);
      if (active.current) apply(cover, color);
    } catch {
      wait(false);
      info(
        "Couldn’t read the image. Try copying the image itself or selecting a file.",
      );
    }
  }
  useEffect(() => {
    if (!/^https?:/i.test(book.title)) lookup(book.title);
    function paste(e: ClipboardEvent) {
      const file = e.clipboardData?.files[0];
      if (file) {
        e.preventDefault();
        load(file);
      }
    }
    window.addEventListener("paste", paste);
    return () => {
      active.current = false;
      search.current?.abort();
      window.removeEventListener("paste", paste);
    };
  }, []);
  return (
    <Modal close={close} title="Change cover">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) load(f);
        }}
      >
        <button
          disabled={pending}
          className="soft w-full flex-col"
          onClick={() => input.current?.click()}
        >
          Choose photo or file<small>Or paste an image or drop it here</small>
        </button>
        <input
          hidden
          type="file"
          ref={input}
          accept="image/*"
          aria-label="Upload cover"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) load(f);
          }}
        />
        <form
          className="flex gap-2 my-3"
          onSubmit={(e) => {
            e.preventDefault();
            lookup(text);
          }}
        >
          <input
            aria-label="Find covers"
            placeholder="Title, ISBN or image URL"
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <button disabled={pending} className="primary">
            Find
          </button>
        </form>
        <p aria-live="polite">{msg}</p>
        <div className="grid grid-cols-3 gap-1">
          {urls.map((url, i) => (
            <button
              key={url}
              disabled={pending}
              aria-label={"Choose edition " + (i + 1)}
              onClick={() => load(url)}
            >
              <img
                src={url}
                alt=""
                loading="lazy"
                className="w-full max-h-40 object-contain"
                onError={(e) => (e.currentTarget.parentElement!.hidden = true)}
              />
            </button>
          ))}
        </div>
        <button
          className="hit"
          disabled={pending}
          onClick={() => apply("", book.color)}
        >
          <Cover book={{ ...book, cover: "" }} />
          Use a generated cover
        </button>
      </div>
    </Modal>
  );
}
export async function spineColor(url: string) {
  const im = new Image();
  im.src = url;
  await im.decode();
  const c = document.createElement("canvas"),
    g = c.getContext("2d")!;
  g.drawImage(im, 0, 0, 10, 10);
  const a = g.getImageData(0, 0, 2, 10).data;
  return (
    "#" +
    [0, 1, 2]
      .map((i) =>
        Math.round(
          a.filter((_, j) => j % 4 === i).reduce((s, n) => s + n, 0) / 23,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
