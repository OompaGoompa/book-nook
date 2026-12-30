import { useEffect, useRef, useState } from "react";
import { Modal } from "../ui/Entry";
import { leaf } from "./leaf";
import "./paper.css";
import { reading } from "../tracking";
import type { Attachment } from "../model";
import { usePagination, pageNumber, type Pagination } from "./pagination";
import { epub } from "./epub";
import { ext, resume, remember, webBlob } from "./files";
import { Journal } from "./Journal";
import { selection, paint } from "./highlights";
import { useStore } from "../storage";
import { Btn } from "../ui/Icon";

const papers = [
  ["Ivory", "#fff9ea", "#312e24"],
  ["White", "#fffefd", "#242420"],
  ["Parchment", "#f1ddbc", "#412d20"],
  ["Sage", "#deeade", "#233d33"],
  ["Mist", "#dae6ee", "#1b3346"],
  ["Rose", "#f5e2dd", "#482f34"],
];
const faces = [
  "Georgia,serif",
  "system-ui,sans-serif",
  "Palatino, 'Palatino Linotype', serif",
];
const spacing = [1.38, 1.55, 1.78];
type DocumentSource = {
  chapters: string[];
  section: (index: number) => Promise<HTMLElement>;
  close: () => Promise<unknown>;
};
export function Reader({
  bookId,
  file,
  title,
  close,
}: {
  bookId: string;
  file: Attachment;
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
      paper: 0,
      face: 0,
      spacing: 1,
      dark: document.documentElement.classList.contains("dark"),
    }),
  );
  const [size, zoom] = useState(saved.size),
    [dark, shade] = useState(saved.dark);
  const [controls, showControls] = useState(false);
  const toggleControls = () => showControls((v) => !v);
  const [style, settings] = useState(false);
  const [paper, tint] = useState(saved.paper);
  const [face, font] = useState(saved.face);
  const [space, lines] = useState(saved.spacing);
  const [, background, color] = papers[paper] ?? papers[0];
  const faceStyle = { fontFamily: faces[face], lineHeight: spacing[space] };
  const surface = dark
    ? { background: "#1c2724", color: "#f6ead1" }
    : { background, color };
  const [index, jump] = useState(saved.index),
    [doc, set] = useState<DocumentSource>();
  const [error, fail] = useState(""),
    [loading, wait] = useState(true);
  const [opened, open] = useState(false);
  const [pages, paginate] = useState({ page: 0, total: 1 });
  const fold = useRef<ReturnType<typeof leaf>>(undefined);
  function cancel() {
    fold.current?.finish(false);
    fold.current = undefined;
    touch.current = null;
  }
  const touch = useRef<{ x: number; y: number; time: number } | null>(null),
    fromEnd = useRef(false);
  const count = doc?.chapters.length || 0;
  const pagination = usePagination(
    file,
    pdf ? undefined : doc,
    content,
    size,
    saved,
    face + "-" + space,
  );
  const location = pageNumber(pagination, index, pages.page / pages.total);
  useEffect(() => {
    if (!opened || error || spot || style) return;
    reading(bookId);
    return () => reading("");
  }, [bookId, opened, error, spot, style]);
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
      if (selected.current) showControls(true);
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
  }, [size, pdf, saved, face, space]);
  function turn(dir: number) {
    const el = content.current;
    if (!el || !doc || loading) return;
    const target = pages.page + dir;
    const change = target < 0 || target >= pages.total;
    if (change && (index + dir < 0 || index + dir >= count)) return cancel();
    const active = fold.current;
    if (active && active.dir !== dir) active.finish(false);
    const sheet =
      active?.dir === dir ? active : leaf(el, dir, change ? undefined : target);
    sheet?.finish(true);
    fold.current = undefined;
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
  const currentPage = pdf ? index + 1 : (location?.page ?? pages.page + 1);
  const totalPages = pdf ? count : (location?.total ?? pages.total);
  const visible = controls || !!error;
  const unit = pdf ? "Page" : "Section";
  return (
    <>
      <dialog
        ref={dialog}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLInputElement) return;
          if (e.key === " " && e.target === dialog.current) {
            e.preventDefault();
            toggleControls();
          }
          if (e.key === "ArrowLeft") turn(-1);
          if (e.key === "ArrowRight") turn(1);
        }}
        aria-label="Reader"
        style={
          {
            "--paper-bg": surface.background,
            "--ink": surface.color,
            "--face": faceStyle.fontFamily,
            "--leading": faceStyle.lineHeight,
          } as React.CSSProperties
        }
        className={"bp-reader" + (dark ? " bp-night" : "")}
        onCancel={close}
      >
        <header hidden={!visible}>
          <Btn title="Close reader" name="back" click={close} />
          <strong>{title}</strong>
          <button
            aria-label="Page appearance"
            className="appearance"
            onClick={() => settings(true)}
          >
            Aa
          </button>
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
          onClick={() => {
            if (!selected.current && !window.getSelection()?.toString())
              toggleControls();
          }}
          onTouchStart={(e) => {
            cancel();
            const t = e.touches[0];
            if (e.touches.length === 1 && !loading && !(pdf && size > 100))
              touch.current = { x: t.clientX, y: t.clientY, time: e.timeStamp };
          }}
          onTouchMove={(e) => {
            const start = touch.current,
              el = content.current;
            if (!start || !el || e.touches.length !== 1 || selected.current)
              return cancel();
            const dx = e.touches[0].clientX - start.x,
              dy = e.touches[0].clientY - start.y;
            if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10)
              return cancel();
            if (Math.abs(dx) < 9) {
              fold.current?.move(0);
              return;
            }
            const dir = dx < 0 ? 1 : -1;
            if (fold.current && fold.current.dir !== dir) {
              fold.current.finish(false);
              fold.current = undefined;
            }
            const target = pages.page + dir;
            const across = target < 0 || target >= pages.total;
            if (across && (index + dir < 0 || index + dir >= count)) return;
            if (!fold.current)
              fold.current = leaf(
                el,
                dir,
                across ? undefined : target,
                across && doc && !pdf
                  ? () => doc.section(index + dir)
                  : undefined,
              );
            fold.current?.move(
              Math.abs(dx) / el.clientWidth,
              e.touches[0].clientY,
            );
          }}
          onTouchCancel={cancel}
          onTouchEnd={(e) => {
            const start = touch.current;
            if (!start || selected.current || e.touches.length) return cancel();
            const dx = e.changedTouches[0].clientX - start.x,
              dy = e.changedTouches[0].clientY - start.y;
            // Mobile WebKit can suppress the synthesized click following a
            // swipe. Handle a short, stationary tap directly, leaving long
            // presses, text selection and pinch gestures to the browser.
            if (
              Math.hypot(dx, dy) < 9 &&
              e.timeStamp - start.time < 350 &&
              e.cancelable
            ) {
              e.preventDefault();
              cancel();
              toggleControls();
              return;
            }
            const quick = e.timeStamp - start.time < 210;
            if (
              Math.abs(dx) < (quick ? 30 : 54) ||
              Math.abs(dx) < Math.abs(dy) * 1.35
            )
              return cancel();
            touch.current = null;
            showControls(false);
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
        <button
          type="button"
          className="reader-folio"
          aria-label={visible ? "Hide reader controls" : "Show reader controls"}
          aria-expanded={visible}
          aria-describedby="folio-label"
          onTouchEnd={(e) => {
            if (!e.cancelable || e.touches.length) return;
            e.preventDefault();
            const t = e.changedTouches[0],
              rect = e.currentTarget.getBoundingClientRect();
            if (
              t.clientX >= rect.left &&
              t.clientX <= rect.right &&
              t.clientY >= rect.top &&
              t.clientY <= rect.bottom
            )
              toggleControls();
          }}
          onClick={toggleControls}
        >
          <small id="folio-label" className="bp-page-count" aria-live="polite">
            {!count || loading || error ? (
              " "
            ) : (
              <>
                <span className={visible ? "" : "sr-only"}>Page </span>
                {currentPage}
                <span className={visible ? "" : "sr-only"}>
                  {" "}
                  of {totalPages}
                  {!pdf && !location ? " in this section" : ""}
                </span>
              </>
            )}
          </small>
        </button>
        <footer hidden={!visible}>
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
      {style && (
        <Modal title="Page appearance" close={() => settings(false)}>
          <section className="paper-options">
            <p className="paper-sample" style={{ ...surface, ...faceStyle }}>
              Sunlight fell across the open book. A small paw rested on the
              page.
            </p>
            <strong>Paper</strong>
            <div>
              {papers.map(([name, bg, ink], i) => (
                <button
                  key={name}
                  aria-pressed={!dark && paper === i}
                  style={{ background: bg, color: ink }}
                  onClick={() => {
                    shade(false);
                    saved.dark = false;
                    tint(i);
                    saved.paper = i;
                    remember(file, { ...saved, count });
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            {!pdf && (
              <>
                <strong>Typeface</strong>
                <div>
                  {["Classic", "Modern", "Palatino"].map((name, i) => (
                    <button
                      key={name}
                      style={{ fontFamily: faces[i] }}
                      aria-pressed={face === i}
                      onClick={() => {
                        font(i);
                        saved.face = i;
                        remember(file, { ...saved, count });
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <strong>Line spacing</strong>
                <div>
                  {["Compact", "Regular", "Airy"].map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={space === i}
                      onClick={() => {
                        lines(i);
                        saved.spacing = i;
                        remember(file, { ...saved, count });
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </>
            )}
            <button className="primary" onClick={() => settings(false)}>
              Done
            </button>
          </section>
        </Modal>
      )}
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
