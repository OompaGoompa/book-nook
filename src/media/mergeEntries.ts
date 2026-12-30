import { id, updateBooks, type Library, type Book } from "../model";
import { addCopies, attached } from "./files";

// Preserve attachment keys. Only the second playlist needs its audio references
// translated to the first playlist's key and part numbers.
export function combine(
  d: Library,
  keep: Book,
  other: Book,
  position?: { index: number; time: number },
) {
  if (
    keep.id === other.id ||
    !d.books.includes(keep) ||
    !d.books.includes(other)
  )
    throw Error("Choose two different books.");
  const combined = addCopies(keep, other);
  const refs = attached(combined);
  if (new Set(refs.map((f) => f.key)).size !== refs.length)
    throw Error("These entries already share a file.");
  combined.notes = [...new Set([keep.notes, other.notes].filter(Boolean))].join(
    "\n\n",
  );
  combined.tags = [...new Set([...keep.tags, ...other.tags])];
  combined.genres = [...new Set([...keep.genres, ...other.genres])];
  combined.favorite = keep.favorite || other.favorite;
  combined.pages ||= other.pages;
  combined.year ||= other.year;
  combined.rating ||= other.rating;
  const next = updateBooks(
    d,
    d.books.filter((b) => b !== other).map((b) => (b === keep ? combined : b)),
  );
  next.collections = d.collections?.map((c) => ({
    ...c,
    members: c.members.includes(keep.id)
      ? c.members.filter((b) => b !== other.id)
      : c.members.map((b) => (b === other.id ? keep.id : b)),
  }));
  next.rooms = next.rooms.map((r) => ({
    ...r,
    items: r.items.map((i) =>
      i.displayBook === other.id ? { ...i, displayBook: keep.id } : i,
    ),
  }));
  if (d.activity) {
    const days = new Map<string, NonNullable<Library["activity"]>[number]>();
    for (const row of d.activity) {
      const book = row.book === other.id ? keep.id : row.book;
      const key = row.day + "/" + book,
        old = days.get(key);
      days.set(key, {
        ...row,
        book,
        read: (old?.read ?? 0) + row.read,
        listen: (old?.listen ?? 0) + row.listen,
        last: Math.max(old?.last ?? 0, row.last),
      });
    }
    next.activity = [...days.values()];
  }
  if (keep.audio && other.audio) {
    const from = other.audio[0].key,
      key = keep.audio[0].key,
      offset = keep.audio.length;
    next.journal = (d.journal ?? []).map((m) =>
      m.key === from ? { ...m, key, index: m.index + offset } : m,
    );
    if (
      position &&
      (position.time > 0 || position.index > 0) &&
      other.audio[position.index]
    ) {
      next.journal.push({
        id: id(),
        key,
        index: position.index + offset,
        position: position.time,
        note: ("Saved place · " + other.title).slice(0, 4000),
      });
    }
  }
  return next;
}
