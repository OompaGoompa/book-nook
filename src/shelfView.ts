import type { Item } from "./model";
import { rowY, type Slot } from "./layout";

export const pageSize = 9;
export interface ShelfView {
  id: string;
  page: number;
  covers: boolean;
  focus?: string;
}
export function displayCase(original: Item, list: Slot[], view: ShelfView) {
  // Place a display copy in open space. All edits still address the original IDs.
  const item: Item = { ...original, x: 0, y: 0, z: -2.46, angle: 0, scale: 1 };
  if (!view.covers)
    return { item, list: list.map((slot) => ({ ...slot, shelf: item })) };
  Object.assign(item, { width: 2.78, height: 3.91, rows: 3, kind: "shelf" });
  const start = view.page * pageSize;
  const faceOut = list
    .slice(start, start + pageSize)
    .map(({ book }, i): Slot => {
      const row = 2 - Math.floor(i / 3);
      const h = 1.016;
      const depth = Math.min(0.3, 0.094 + (book.pages || 240) * 0.00031);
      return {
        book,
        shelf: item,
        row,
        pose: "Facing out",
        position: [
          ((i % 3) - 1) * 0.811,
          rowY(item, row) + h / 2,
          0.242 - depth / 2,
        ],
        size: [h * 0.68, h, depth],
      };
    });
  return { item, list: faceOut };
}
export function fitCase(s: Item, width: number, height: number) {
  const w = s.width + 0.22,
    h = s.height + (s.kind === "arch" ? 0.28 : 0.03);
  return Math.min((width - 22) / w, (height - 24) / h);
}
export function gesturePage(dx: number, dy: number) {
  return Math.abs(dx) > Math.max(36, 1.35 * Math.abs(dy)) ? Math.sign(-dx) : 0;
}
