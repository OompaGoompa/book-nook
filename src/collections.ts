import type { Book, Collection, Library } from "./model";

export function readingOrder(group: Collection, books: Map<string, Book>) {
  const ordered = group.members
    .map((id) => books.get(id))
    .filter((b): b is Book => !!b);
  return {
    ordered,
    read: ordered.filter((b) => b.status === "Read").length,
    next:
      ordered.find((b) => b.status === "Reading") ??
      ordered.find((b) => b.status !== "Read"),
  };
}
export function putCollection(data: Library, group: Collection) {
  const groups = data.collections ?? [];
  const name = group.name.trim();
  if (!name || name.length > 80) throw Error("Give the collection a name.");
  if (
    groups.some(
      (g) =>
        g.id !== group.id &&
        g.kind === group.kind &&
        g.name.toLowerCase() === name.toLowerCase(),
    )
  )
    throw Error("That name is already in use. Choose another name.");
  if (!group.members.length) throw Error("Choose at least one book.");
  if (
    group.total !== undefined &&
    (!Number.isInteger(group.total) ||
      group.total < group.members.length ||
      group.total > 99999)
  )
    throw Error(
      "Enter a whole number at least as large as the selection, up to 99,999.",
    );
  const ids = new Set(data.books.map((b) => b.id));
  if (
    group.members.some((i) => !ids.has(i)) ||
    new Set(group.members).size !== group.members.length
  )
    throw Error("Check the selected books and try again.");
  const updated = { ...group, name };
  return {
    ...data,
    collections: groups.some((g) => g.id === group.id)
      ? groups.map((g) => (g.id === group.id ? updated : g))
      : [updated, ...groups],
  };
}
export function deleteCollection(data: Library, id: string) {
  return {
    ...data,
    collections: data.collections?.filter((g) => g.id !== id),
    rooms: data.rooms.map((r) =>
      r.boxes?.some((b) => b.id === id)
        ? { ...r, boxes: r.boxes.filter((b) => b.id !== id) }
        : r,
    ),
    presets: data.presets.filter((p) => p.filters.collection !== id),
  };
}
