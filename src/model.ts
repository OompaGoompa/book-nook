import { z } from "zod";
export function id(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Local WebKit pages may expose getRandomValues without randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
}
export const statuses = ["Read", "Reading", "Want to read"] as const;
export const poses = ["Upright", "Flat", "Facing out"] as const;
const str = z.string(),
  positive = z.number().positive();
const attachment = z.object({
  key: str.regex(/^[a-f0-9-]{32,36}$/i),
  name: str.min(1),
  size: positive.int(),
});
export type Attachment = z.infer<typeof attachment>;
const book = z.object({
  ebook: attachment.optional(),
  copies: z.array(attachment).optional(),
  audio: z.array(attachment).min(1).optional(),
  id: str.min(1),
  title: str.trim().min(1),
  author: str,
  cover: str.regex(/^$|^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/),
  pages: z.number().int().nonnegative(),
  year: str,
  genres: str.array(),
  tags: str.array(),
  rating: z.number().int().min(0).max(5),
  started: str,
  finished: str,
  notes: str,
  favorite: z.boolean(),
  status: z.enum(statuses),
  color: str.regex(/^#[a-f0-9]{6}$/i),
  sample: z.boolean().optional(),
});
export type Book = z.infer<typeof book>;
export const colors = [
  "#ac4934",
  "#285958",
  "#d99b37",
  "#47596b",
  "#809256",
  "#f3c388",
  "#833940",
  "#437a81",
  "#c66a41",
  "#433f55",
  "#c58373",
  "#477152",
];
export function blank(): Book {
  return {
    id: id(),
    title: "",
    author: "",
    cover: "",
    pages: 0,
    year: "",
    genres: [],
    tags: [],
    rating: 0,
    started: "",
    finished: "",
    notes: "",
    favorite: false,
    status: "Read",
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}
const item = z.object({
  id: str.min(1),
  kind: str,
  x: z.number(),
  z: z.number(),
  y: z.number(),
  angle: z.number(),
  scale: positive.max(4),
  color: str,
  width: positive.max(10),
  height: positive.max(7),
  rows: positive.int().max(9),
  material: str,
  parent: str.optional(),
  petName: str.max(32).optional(),
  displayBook: str.optional(),
  destination: str.optional(),
  channel: z.number().int().min(0).max(3).optional(),
  off: z.boolean().optional(),
  nature: z.enum(["Curious", "Sleepy", "Playful"]).optional(),
  affection: z.number().int().nonnegative().optional(),
  wearable: z
    .enum(["Bow", "Crown", "None", "Scarf", "Explorer", "Sailor"])
    .optional(),
  model: str.optional(),
  modelTitle: str.optional(),
  modelCategory: str.optional(),
  favoriteGame: z.number().int().min(0).max(3).optional(),
  rack: z
    .array(
      z
        .object({
          design: z.number().int().min(0).max(9),
          finish: z.number().int().min(0).max(3),
        })
        .nullable(),
    )
    .length(3)
    .optional(),
});
export type Item = z.infer<typeof item>;
export const finishes = ["Forest", "Bordeaux", "Midnight", "Honey"] as const;
const slipcase = z.object({
  id: str.min(1),
  finish: z.enum(finishes),
  shelf: str,
  row: z.number().int(),
});
export type Slipcase = z.infer<typeof slipcase>;
const room = z.object({
  boxes: slipcase.array().optional(),
  id: str,
  name: str,
  wall: str,
  friendships: z
    .array(z.object({ a: str, b: str, visits: z.number().int().positive() }))
    .optional(),
  template: z.literal("cave").optional(),
  paper: z.enum(["Plain", "Botanical", "Stars", "Stone"]).optional(),
  curtains: str.regex(/^#[a-f0-9]{6}$/i).optional(),
  floor: str,
  scenery: z
    .enum(["Evergreen", "Cherry blossom", "Autumn", "Alpine"])
    .optional(),
  weather: z.enum(["Clear", "Rain", "Snow", "Storm", "Changing"]).optional(),
  daylight: z.boolean().optional(),
  still: z.boolean().optional(),
  light: z.enum(["Morning", "Evening", "Night"]),
  items: item.array(),
  order: z
    .object({
      id: str,
      row: z.number().int(),
      shelf: str,
      pose: z.enum(poses),
      stored: str.optional(),
      skip: str.array().optional(),
    })
    .array(),
});
export type Room = z.infer<typeof room>;
const collection = z.object({
  id: str.min(1),
  name: str.trim().min(1).max(80),
  kind: z.enum(["Series", "Collector set"]),
  members: str.min(1).array(),
  total: positive.int().max(99999).optional(),
});
export type Collection = z.infer<typeof collection>;
export const filterKeys = [
  "collection",
  "query",
  "genre",
  "author",
  "tag",
  "rating",
  "status",
  "year",
  "min",
  "max",
  "favorite",
] as const;
export type Filters = Partial<Record<(typeof filterKeys)[number], string>>;
const mark = z.object({
  id: str,
  key: attachment.shape.key,
  index: z.number().int().nonnegative(),
  position: z.number().nonnegative(),
  quote: str.max(4000).optional(),
  offset: z.number().int().nonnegative().optional(),
  note: str.max(4000),
});
export type Mark = z.infer<typeof mark>;
const library = z.object({
  rewards: z
    .object({
      owned: z.array(str),
      claims: z.array(str),
      wins: z.number().int().nonnegative(),
      clears: z.record(str, z.number().int().nonnegative()),
      lastWin: str,
    })
    .optional(),
  puzzleMode: z.record(z.string(), z.number().int().min(0).max(4)).optional(),
  arcadeLevels: z
    .record(z.string(), z.number().int().min(0).max(9999999))
    .optional(),
  puzzles: z
    .record(
      z.string(),
      z.object({
        level: z.number().int().min(0).max(9999999),
        board: z
          .array(z.array(z.number().int().min(0).max(24)).max(25))
          .max(12),
      }),
    )
    .optional(),
  scores: z.record(z.string(), z.number().int().nonnegative()).optional(),
  activity: z
    .array(
      z.object({
        day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        book: str,
        read: z.number().nonnegative(),
        listen: z.number().nonnegative(),
        last: z.number().nonnegative(),
      }),
    )
    .optional(),
  timeReceipt: str.optional(),
  minutes: z
    .record(
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      z.number().int().nonnegative(),
    )
    .optional(),
  goal: z.number().int().min(1).max(240).optional(),
  collections: collection.array().optional(),
  journal: mark.array().optional(),
  version: z.literal(2),
  books: book.array(),
  rooms: room.array().min(1),
  active: str,
  presets: z
    .object({ name: str, filters: z.partialRecord(z.enum(filterKeys), str) })
    .array(),
  low: z.boolean(),
});
export type Library = z.infer<typeof library>;
export function migrate(raw: unknown): Library {
  const v = z.object({ version: z.number() }).parse(raw);
  const data = library.parse(
    v.version === 1
      ? { ...(raw as object), version: 2, presets: [], low: false }
      : raw,
  );
  function ids(rows: { id: string }[]) {
    const unique = new Set(rows.map((r) => r.id));
    if (unique.size !== rows.length) throw Error("Duplicate identifiers");
    return unique;
  }
  const books = ids(data.books);
  ids(data.collections ?? []);
  for (const group of data.collections ?? []) {
    if (
      new Set(group.members).size !== group.members.length ||
      group.members.some((id) => !books.has(id)) ||
      (group.total && group.total < group.members.length)
    )
      throw Error("Invalid collection");
  }
  if (!ids(data.rooms).has(data.active)) throw Error("Room missing");
  for (const room of data.rooms) {
    ids(room.items);
    ids(room.boxes ?? []);
    if (
      room.boxes?.some((box) => !data.collections?.some((g) => g.id === box.id))
    )
      throw Error("Unknown boxed collection");
    if (
      room.items.some(
        (o) =>
          o.model &&
          !o.model.startsWith("data:application/octet-stream;base64,"),
      )
    )
      throw Error("Invalid custom model");
    ids(room.order);
    if (
      room.order.some((p) => !books.has(p.id)) ||
      room.order.length !== books.size
    )
      throw Error("Invalid book order");
  }
  return data;
}
export function onShelf(kind: string) {
  return ["shelf", "arch", "ladder"].includes(kind);
}
export function updateBooks(data: Library, books: Book[]): Library {
  const keep = new Set(books.map((b) => b.id));
  return {
    ...data,
    books,
    collections: data.collections?.map((group) => ({
      ...group,
      members: group.members.filter((id) => keep.has(id)),
    })),
    rooms: data.rooms.map((room) => {
      const order = room.order.filter((p) => keep.has(p.id));
      const old = new Set(order.map((p) => p.id));
      for (const b of books)
        if (!old.has(b.id))
          order.push({ id: b.id, shelf: "", row: -1, pose: "Upright" });
      return { ...room, order };
    }),
  };
}
