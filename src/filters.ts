import type { Book, Filters } from "./model";
export function matches(b: Book, f: Filters) {
  const q = f.query?.trim().toLowerCase();
  return (
    (!q ||
      [b.title, b.author, ...b.tags, b.notes].some((s) =>
        s.toLowerCase().includes(q),
      )) &&
    (!f.genre || b.genres.includes(f.genre)) &&
    (!f.author || b.author === f.author) &&
    (!f.tag || b.tags.includes(f.tag)) &&
    (!f.status || b.status === f.status) &&
    (!f.year || b.finished.slice(0, 4) === f.year) &&
    (!f.rating || b.rating >= +f.rating) &&
    (!f.min || b.pages >= +f.min) &&
    (!f.max || b.pages <= +f.max) &&
    (!f.favorite || b.favorite)
  );
}
