import Dexie from "dexie";
import { id, type Attachment, type Book } from "../model";
import { iphone, send } from "../platform";

export const accept = ".epub,.pdf,.mp3,.m4b,.m4a,.wav,.aac";
export const ext = (name: string) => name.split(".").pop()!.toLowerCase();
export const titleFrom = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replaceAll("_", " ")
    .trim() || "Untitled";
export function sortParts<T extends { name: string }>(files: T[]) {
  return [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: "base",
    }),
  );
}
export function groupFiles<T extends { name: string; size: number }>(
  list: T[],
) {
  if (
    !list.length ||
    list.some((f) => !f.size || !accept.split(",").includes("." + ext(f.name)))
  )
    throw Error("Choose an EPUB, PDF, MP3, M4B, M4A, AAC or WAV file.");
  const texts = list.filter((f) => /\.(pdf|epub)$/i.test(f.name));
  const reading = sortParts(texts).sort(
    (a, b) => Number(ext(a.name) === "pdf") - Number(ext(b.name) === "pdf"),
  );
  return {
    ebook: reading[0] as T | undefined,
    copies: reading.slice(1),
    audio: sortParts(list.filter((f) => !texts.includes(f))),
  };
}
let db: Dexie;
export function files() {
  if (!db) {
    db = new Dexie("NookFiles");
    db.version(1).stores({ files: "" });
  }
  return db.table<Blob, string>("files");
}
export async function native<T>(op: string, args: object = {}): Promise<T> {
  const value = await send("media", JSON.stringify({ op, ...args }));
  if (!value) throw Error("The iPhone player didn’t respond.");
  return JSON.parse(value);
}
export async function webBlob(file: Attachment) {
  const blob = await files().get(file.key);
  if (!blob)
    throw Error("This copy is missing. Attach the original file again.");
  return blob;
}
export async function bytes(file: Attachment, offset: number, length: number) {
  const end = Math.min(offset + length, file.size);
  if (!iphone)
    return new Uint8Array(
      await (await webBlob(file)).slice(offset, end).arrayBuffer(),
    );
  const data = new Uint8Array(end - offset);
  for (let at = offset; at < end; at += 1048576) {
    const part = await send(
      "media",
      JSON.stringify({
        op: "bytes",
        key: file.key,
        offset: at,
        length: Math.min(1048576, end - at),
      }),
    );
    if (!part || atob(part).length !== Math.min(1048576, end - at))
      throw Error("File is missing. Please reattach it.");
    data.set(
      Uint8Array.from(atob(part), (c) => c.charCodeAt(0)),
      at - offset,
    );
  }
  return data;
}
export async function stash(list: File[]) {
  if (iphone) return native<Attachment[]>("pick");
  groupFiles(list);
  const refs = list.map((f) => ({ key: id(), name: f.name, size: f.size }));
  await files().bulkPut(
    list,
    refs.map((f) => f.key),
  );
  return refs;
}
export const readingCopies = (b: Book) =>
  b.ebook ? [b.ebook, ...(b.copies ?? [])] : [];
export const attached = (b: Book) => [...(b.audio ?? []), ...readingCopies(b)];
export function latestCopy(b: Book) {
  return readingCopies(b).sort(
    (a, b) => resume(b, { stamp: 0 }).stamp - resume(a, { stamp: 0 }).stamp,
  )[0];
}
export function baseTitle(value: string) {
  return (
    value
      .replace(
        /[\s._–—-]+[([]?(?:part|pt|disc|disk|cd|track|chapter|ch)\.?[\s._-]*\d+(?:\s*of\s*\d+)?[)\]]?$/i,
        "",
      )
      .trim() || value
  );
}
const normalize = (name: string) =>
  baseTitle(name)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function matchingBook(books: Book[], incoming: Book) {
  const names = (b: Book) =>
    [b.title, ...attached(b).map((f) => titleFrom(f.name))]
      .map(normalize)
      .filter(Boolean);
  const keys = new Set(names(incoming));
  const matches = books.filter((b) => names(b).some((n) => keys.has(n)));
  return matches.length === 1 ? matches[0] : undefined;
}
export function addCopies(target: Book, source: Book): Book {
  const [ebook, ...copies] = [
    ...readingCopies(target),
    ...readingCopies(source),
  ];
  const audio = [...(target.audio ?? []), ...(source.audio ?? [])];
  return {
    ...target,
    sample: false,
    author: target.author || source.author,
    cover: target.cover || source.cover,
    ebook,
    copies: copies.length ? copies : undefined,
    audio: audio.length ? audio : undefined,
  };
}
export async function discard(list: Attachment[]) {
  for (const f of list) {
    if (iphone) await native("remove", { key: f.key });
    else await files().delete(f.key);
    try {
      localStorage.removeItem("bp-" + f.key);
    } catch {
      /* unavailable in private mode */
    }
  }
}
export function remember(file: Attachment, data: object) {
  try {
    localStorage.setItem(
      "bp-" + file.key,
      JSON.stringify({ ...data, stamp: Date.now() }),
    );
    window.dispatchEvent(new Event("bp-position"));
  } catch {
    /* reading remains available */
  }
}
export function resume<T extends object>(file: Attachment, defaults: T): T {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem("bp-" + file.key) || "{}"),
    };
  } catch {
    return defaults;
  }
}
export function clock(value: number) {
  const n = Math.max(0, Math.floor(value) || 0);
  const p = (x: number) => String(x).padStart(2, "0");
  return (
    (n >= 3600 ? Math.floor(n / 3600) + ":" : "") +
    p(Math.floor(n / 60) % 60) +
    ":" +
    p(n % 60)
  );
}
