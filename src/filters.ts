import type { Book, Filters, Collection } from "./model";
// Preserve the saved reading order, even when narrowing results by status or author.
export function collectionBooks(
  books: Book[],
  filters: Filters,
  groups: Collection[] = [],
) {
  const group = groups.find((g) => g.id === filters.collection);
  const query = filters.query?.trim().toLowerCase();
  const named = new Set(
    query
      ? groups
          .filter((g) => g.name.toLowerCase().includes(query))
          .flatMap((g) => g.members)
      : [],
  );
  const byId = new Map(books.map((b) => [b.id, b]));
  const items = group
    ? group.members.map((id) => byId.get(id)).filter((b): b is Book => !!b)
    : books;
  return items.filter((b) => matches(b, filters, named.has(b.id)));
}
export function matches(b: Book, f: Filters, named = false) {
  const q = f.query?.trim().toLowerCase();
  return (
    (!q ||
      named ||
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
