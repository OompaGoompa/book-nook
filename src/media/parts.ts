import type { Attachment, Library, Book } from "../model";

// Bookmarks and saved playback positions name a part by index. Follow its file
// through edits, including when another file becomes the playlist's first key.
export function reorderParts(data: Library, book: Book, parts: Attachment[]) {
  const old = book.audio!;
  if (!parts.length || new Set(parts.map((f) => f.key)).size !== parts.length)
    throw Error("Choose at least one audio part. Each part can appear once.");
  const indices = new Map(parts.map((f, index) => [f.key, index]));
  const locate = (index: number) => indices.get(old[index]?.key);
  let removed = 0;
  const journal = data.journal?.flatMap((m) => {
    if (m.key !== old[0].key) return [m];
    const index = locate(m.index);
    if (index === undefined) {
      removed++;
      return [];
    }
    return [{ ...m, key: parts[0].key, index }];
  });
  const next = {
    ...data,
    journal,
    books: data.books.map((b) =>
      b.id === book.id ? { ...b, sample: false, audio: parts } : b,
    ),
  };
  return { next, removed, locate };
}
