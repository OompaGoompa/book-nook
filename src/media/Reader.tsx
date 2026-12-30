import { useEffect, useRef, useState } from "react";
import { reading } from "../tracking";
import { PetFace } from "../ui/PetFace";
import type { Attachment, Item } from "../model";
import { usePagination, pageNumber, type Pagination } from "./pagination";
import { epub } from "./epub";
import { ext, resume, remember, webBlob } from "./files";
import { Journal } from "./Journal";
import { selection, paint } from "./highlights";
import { useStore } from "../storage";
import { Btn } from "../ui/Icon";

type DocumentSource = {
  chapters: string[];
  section: (index: number) => Promise<HTMLElement>;
  close: () => Promise<unknown>;
};
export function Reader({
  bookId,
  file,
  title,
  friend,
  close,
}: {
  bookId: string;
  file: Attachment;
  friend?: Item;
  title: string;
  close: () => void;
}) {
  const journal = useStore((s) => s.data?.journal);
  const [spot, at] = useState<{
    index: number;
    position: number;
    offset?: number;
    quote?: string;
  }>();
  const selected = useRef<ReturnType<typeof selection>>(undefined);
  const dialog = useRef<HTMLDialogElement>(null),
    content = useRef<HTMLDivElement>(null);
  const pdf = ext(file.name) === "pdf";
  const [saved] = useState(() =>
    resume(file, {
      index: 0,
      ratio: 0,
      pagination: undefined as Pagination | undefined,
      size: 100,
      dark: document.documentElement.classList.contains("dark"),
    }),
  );
  const [size, zoom] = useState(saved.size),
    [dark, shade] = useState(saved.dark);
  const [index, jump] = useState(saved.index),
    [doc, set] = useState<DocumentSource>();
  const [error, fail] = useState(""),
    [loading, wait] = useState(true);
  const [opened, open] = useState(false);
  const [pages, paginate] = useState({ page: 0, total: 1 });
  const touch = useRef<{ x: number; y: number } | null>(null),
    fromEnd = useRef(false);
  const count = doc?.chapters.length || 0;
  const pagination = usePagination(
    file,
    pdf ? undefined : doc,
    content,
    size,
    saved,
  );
  const location = pageNumber(pagination, index, pages.page / pages.total);
  useEffect(() => {
    if (!opened || error || spot) return;
    reading(bookId);
    return () => reading("");
  }, [bookId, opened, error, spot]);
  useEffect(() => {
    if (!loading && !pdf && content.current)
      paint(
        content.current,
        (journal ?? []).filter((m) => m.key === file.key),
        index,
      );
  }, [journal, index, file, loading, pdf]);
  useEffect(() => {
    const change = () => {
      if (content.current && !spot)
        selected.current = selection(content.current);
    };
    document.addEventListener("selectionchange", change);
    return () => document.removeEventListener("selectionchange", change);
  }, [spot]);
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    let live = true,
      source: DocumentSource | undefined;
    async function load() {
      try {
        if (import.meta.env.MODE !== "ios" && pdf)
          source = await (await import("./Pdf")).pdf(await webBlob(file));
        else source = await epub(file);
        if (!live) {
          void source.close();
          return;
        }
        if (saved.index >= source.chapters.length) {
          saved.index = 0;
          saved.ratio = 0;
          jump(0);
        }
        set(source);
      } catch {
        if (live)
          fail("Couldn’t open this copy. Reattach a valid, unlocked file.");
      }
    }
    void load();
    return () => {
      live = false;
      modal.close();
      void source?.close();
    };
  }, [file, pdf, saved]);
  useEffect(() => {
    if (!doc) return;
    const el = content.current!;
    let live = true,
      ready = false;
    let observer: ResizeObserver | undefined;
    const cleanup = (node: HTMLElement) =>
      node
        .querySelectorAll("img")
        .forEach((img) => URL.revokeObjectURL(img.src));
    wait(true);
    fail("");
    void doc
      .section(index)
      .then((node) => {
        if (!live) {
          cleanup(node);
          return;
        }
        el.replaceChildren(node);
        let fraction = fromEnd.current
          ? 1
          : index === saved.index
            ? saved.ratio
            : 0;
        fromEnd.current = false;
        function measure() {
          if (!el.clientWidth) return;
          const width = el.clientWidth;
          const total = pdf
            ? 1
            : Math.max(1, Math.round(el.scrollWidth / width));
          const page = Math.min(total - 1, Math.round(total * fraction));
          el.scrollLeft = width * page;
          el.scrollTop = pdf
            ? fraction * Math.max(0, el.scrollHeight - el.clientHeight)
            : 0;
          paginate({ page, total });
        }
        measure();
        observer = new ResizeObserver(() => {
          fraction = saved.ratio;
          measure();
        });
        observer.observe(el);
        ready = true;
        open(true);
        wait(false);
        save();
      })
      .catch(() => {
        if (live) {
          fail("This section couldn’t be opened. Try the next one.");
          wait(false);
        }
      });
    function save() {
      if (!ready || !el.clientWidth) return;
      saved.index = index;
      saved.ratio = pdf
        ? el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)
        : Math.round(el.scrollLeft / el.clientWidth) /
          Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
      remember(file, { ...saved, count });
    }
    if (pdf) el.addEventListener("scroll", save);
    return () => {
      live = false;
      observer?.disconnect();
      if (pdf) save();
      el.removeEventListener("scroll", save);
      cleanup(el);
      el.replaceChildren();
    };
  }, [doc, file, index, saved, count]);
  useEffect(() => {
    if (pdf || !content.current) return;
    const el = content.current;
    const total = Math.max(
      1,
      Math.round(el.scrollWidth / Math.max(1, el.clientWidth)),
    );
    const page = Math.min(total - 1, Math.round(saved.ratio * total));
    el.scrollLeft = page * el.clientWidth;
    paginate({ page, total });
  }, [size, pdf, saved]);
  function turn(dir: number) {
    const el = content.current;
    if (!el || !doc || loading) return;
    const target = pages.page + dir;
    const change = target < 0 || target >= pages.total;
    if (change && (index + dir < 0 || index + dir >= count)) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const sheet = el.cloneNode(true) as HTMLElement;
      const first = el.firstElementChild;
      if (first instanceof HTMLCanvasElement)
        (sheet.firstElementChild as HTMLCanvasElement)
          .getContext("2d")
          ?.drawImage(first, 0, 0);
      sheet.classList.add("bp-fold");
      sheet.setAttribute("aria-hidden", "true");
      el.after(sheet);
      sheet.scrollLeft = el.scrollLeft;
      sheet.scrollTop = el.scrollTop;
      sheet.style.transformOrigin = dir > 0 ? "left center" : "right center";
      const motion = sheet.animate(
        [
          { transform: "rotateY(0deg)", filter: "brightness(1)" },
          {
            transform: "rotateY(" + -dir * 58 + "deg)",
            filter: "brightness(.85)",
            offset: 0.6,
          },
          {
            transform: "rotateY(" + -dir * 100 + "deg)",
            filter: "brightness(.73)",
          },
        ],
        { duration: 440, easing: "ease-in-out" },
      );
      motion.onfinish = () => sheet.remove();
    }
    if (change) {
      fromEnd.current = dir < 0 && !pdf;
      jump(index + dir);
    } else {
      el.scrollLeft = target * el.clientWidth;
      paginate({ ...pages, page: target });
      saved.ratio = target / pages.total;
      remember(file, { ...saved, count });
    }
  }
  const unit = pdf ? "Page" : "Section";
  return (
    <>
      <dialog
        ref={dialog}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLInputElement) return;
          if (e.key === "ArrowLeft") turn(-1);
          if (e.key === "ArrowRight") turn(1);
        }}
        aria-label="Reader"
        className={"bp-reader" + (dark ? " bp-night" : "")}
        onCancel={close}
      >
        <header>
          <Btn title="Close reader" name="back" click={close} />
          <strong>{title}</strong>
          <button
            className="bp-note"
            aria-label="Bookmarks & notes"
            disabled={loading || !!error}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              at({ index, position: saved.ratio, ...selected.current });
              selected.current = undefined;
            }}
          >
            <svg
              width="20"
              height="22"
              viewBox="0 0 20 22"
              stroke="currentColor"
              fill={
                journal?.some((m) => m.key === file.key && m.index === index)
                  ? "#dfa454"
                  : "none"
              }
              strokeWidth="1.7"
            >
              <path d="M4 2H16V20L10 15.5L4 20Z" />
            </svg>
          </button>
          <Btn
            title="Smaller text or page"
            name="minus"
            disabled={size <= 80}
            click={() => {
              saved.size = size - 10;
              zoom(saved.size);
              remember(file, { ...saved, count });
            }}
          />
          <Btn
            title="Larger text or page"
            name="plus"
            disabled={size >= 200}
            click={() => {
              saved.size = size + 10;
              zoom(saved.size);
              remember(file, { ...saved, count });
            }}
          />
          <Btn
            title="Night reading"
            name={dark ? "sun" : "moon"}
            click={() => {
              saved.dark = !dark;
              shade(!dark);
              remember(file, { ...saved, count });
            }}
          />
        </header>
        <div
          className="bp-paper"
          onTouchStart={(e) => {
            touch.current =
              e.touches.length === 1
                ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
                : null;
          }}
          onTouchCancel={() => (touch.current = null)}
          onTouchEnd={(e) => {
            const start = touch.current;
            touch.current = null;
            if (
              selected.current ||
              !start ||
              e.touches.length ||
              (pdf && size > 100)
            )
              return;
            const dx = e.changedTouches[0].clientX - start.x;
            if (
              Math.abs(dx) > 42 &&
              Math.abs(dx) >
                Math.abs(e.changedTouches[0].clientY - start.y) * 1.35
            )
              turn(dx < 0 ? 1 : -1);
          }}
        >
          <div
            ref={content}
            className={"bp-prose" + (pdf ? " bp-pdf" : "")}
            style={
              {
                fontSize: size * 0.2 + "px",
                "--paper": size + "%",
              } as React.CSSProperties
            }
          />
        </div>
        {(error || loading) && <p role="status">{error || "Opening…"}</p>}
        {friend && (
          <div
            className="bp-dozing"
            aria-hidden="true"
            style={{ color: friend.color }}
          >
            <PetFace kind={friend.kind} color={friend.color} sleep />
          </div>
        )}
        <small className="bp-page-count" aria-live="polite">
          {!count || loading || error
            ? " "
            : pdf
              ? "Page " + (index + 1) + " of " + count
              : location
                ? "Page " + location.page + " of " + location.total
                : "Page " +
                  (pages.page + 1) +
                  " of " +
                  pages.total +
                  " in this section"}
        </small>
        <footer>
          <Btn
            title="Previous section"
            name="back"
            disabled={index === 0 && pages.page === 0}
            click={() => turn(-1)}
          />
          <label>
            {unit}{" "}
            <input
              aria-label={unit}
              type="number"
              inputMode="numeric"
              min="1"
              max={count}
              key={index}
              defaultValue={index + 1}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const v = Number(e.target.value);
                if (Number.isInteger(v) && v > 0 && v <= count) jump(v - 1);
                else e.target.value = String(index + 1);
              }}
            />{" "}
            of {count}
          </label>
          <Btn
            title="Next section"
            name="arrow"
            disabled={index + 1 >= count && pages.page + 1 >= pages.total}
            click={() => turn(1)}
          />
        </footer>
      </dialog>
      {spot && (
        <Journal
          file={file}
          spot={spot}
          close={() => at(undefined)}
          go={(m) => {
            if (!doc || m.index >= count) return;
            saved.index = m.index;
            saved.ratio = Math.min(1, m.position);
            if (index !== m.index) {
              jump(m.index);
              return;
            }
            const el = content.current!;
            if (pdf)
              el.scrollTop = (el.scrollHeight - el.clientHeight) * saved.ratio;
            else {
              const page = Math.min(
                pages.total - 1,
                Math.round(pages.total * saved.ratio),
              );
              el.scrollLeft = el.clientWidth * page;
              paginate({ ...pages, page });
            }
            remember(file, { ...saved, count });
          }}
        />
      )}
    </>
  );
}
