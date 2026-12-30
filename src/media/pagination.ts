import { useEffect, useState, type RefObject } from "react";
import type { Attachment } from "../model";
import { remember } from "./files";

export type Pagination = { layout: string; sizes: number[] };
export function pageNumber(
  map: Pagination | undefined,
  index: number,
  ratio: number,
) {
  const sizes = map?.sizes;
  if (!sizes?.[index]) return;
  const prior = sizes.slice(0, index).reduce((a, b) => a + b, 0);
  return {
    page:
      prior + 1 + Math.min(sizes[index] - 1, Math.round(ratio * sizes[index])),
    total: sizes.reduce((a, b) => a + b, 0),
  };
}

type Source = {
  chapters: string[];
  section: (i: number) => Promise<HTMLElement>;
};
// EPUB pages depend on the actual WebKit layout. Measure one sanitized section
// at a time, outside the visible page, and release its illustrations immediately.
export function usePagination(
  file: Attachment,
  doc: Source | undefined,
  content: RefObject<HTMLDivElement | null>,
  size: number,
  saved: { pagination?: Pagination },
  appearance = "",
) {
  const [pages, set] = useState<Pagination>();
  useEffect(() => {
    const el = content.current;
    if (!doc || !el) return;
    let generation = 0,
      timer = 0;
    const count = doc.chapters.length;
    const measure = async (token: number, layout: string) => {
      const probe = document.createElement("div");
      probe.className = "bp-measure";
      probe.setAttribute("aria-hidden", "true");
      probe.inert = true;
      probe.style.fontSize = el.style.fontSize;
      el.after(probe);
      const sizes: number[] = [];
      try {
        for (let i = 0; i < count; i++) {
          if (token !== generation) return;
          const chapter = await doc.section(i);
          try {
            if (token !== generation) return;
            probe.replaceChildren(chapter);
            if (!probe.clientWidth) return;
            sizes.push(
              Math.max(1, Math.round(probe.scrollWidth / probe.clientWidth)),
            );
          } finally {
            chapter
              .querySelectorAll("img")
              .forEach((img) => URL.revokeObjectURL(img.src));
            probe.replaceChildren();
          }
          if (i + 1 < count)
            await new Promise((resolve) => setTimeout(resolve, 16));
        }
        if (token !== generation) return;
        saved.pagination = { layout, sizes };
        remember(file, { ...saved, count });
        set(saved.pagination);
      } catch {
        // An unreadable later chapter must never block the current section.
      } finally {
        probe.remove();
      }
    };
    function refresh() {
      const token = ++generation;
      clearTimeout(timer);
      const layout = [
        el!.clientWidth,
        el!.clientHeight,
        size,
        count,
        appearance,
      ].join(":");
      if (
        saved.pagination?.layout === layout &&
        saved.pagination.sizes.length === count
      ) {
        set(saved.pagination);
        return;
      }
      saved.pagination = undefined;
      set(undefined);
      timer = window.setTimeout(() => void measure(token, layout), 180);
    }
    const resize = new ResizeObserver(refresh);
    resize.observe(el);
    refresh();
    return () => {
      generation++;
      resize.disconnect();
      clearTimeout(timer);
    };
  }, [doc, content, size, file, saved, appearance]);
  return pages;
}
