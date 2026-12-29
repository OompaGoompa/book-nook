import type { Mark } from "../model";

// Text offsets stay stable across changes to the font, orientation and column count.
export function selection(el: HTMLElement) {
  const sel = window.getSelection();
  if (!sel?.rangeCount || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  if (!el.contains(range.commonAncestorContainer)) return;
  const before = document.createRange();
  before.selectNodeContents(el);
  before.setEnd(range.startContainer, range.startOffset);
  return {
    quote: range.toString().slice(0, 4000),
    offset: before.toString().length,
  };
}
export function paint(el: HTMLElement, marks: Mark[], index: number) {
  el.querySelectorAll("mark[data-quote]").forEach((m) =>
    m.replaceWith(...m.childNodes),
  );
  el.normalize();
  const text = el.textContent ?? "";
  const ranges = marks.flatMap((m) =>
    m.index === index &&
    m.quote &&
    m.offset !== undefined &&
    text.startsWith(m.quote, m.offset)
      ? [[m.offset, m.offset + m.quote.length]]
      : [],
  );
  if (!ranges.length) return;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let pos = 0;
  for (const node of nodes) {
    const end = pos + node.length;
    const active = ranges.filter(([a, b]) => a < end && b > pos);
    if (active.length) {
      const points = [
        ...new Set([
          pos,
          end,
          ...active.flat().filter((n) => n > pos && n < end),
        ]),
      ].sort((a, b) => a - b);
      const fragment = document.createDocumentFragment();
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1],
          value = text.slice(from, points[i]);
        if (active.some(([a, b]) => a <= from && b > from)) {
          const mark = document.createElement("mark");
          mark.dataset.quote = "";
          mark.textContent = value;
          fragment.append(mark);
        } else fragment.append(value);
      }
      node.replaceWith(fragment);
    }
    pos = end;
  }
}
