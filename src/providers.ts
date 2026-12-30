import Papa from "papaparse";
import { iphone, share } from "./platform";
import { blank, type Book, type Library } from "./model";
export type Hit = Partial<Book> & {
  title: string;
  author: string;
  url?: string;
};
export interface Provider {
  search(query: string, signal: AbortSignal): Promise<Hit[]>;
}
type Doc = {
  title: string;
  author_name?: string[];
  cover_i?: number;
  subject?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
};
export const openLibrary: Provider = {
  async search(q, signal) {
    const params = new URLSearchParams({
      q: /^(?:[\d-]{10,17}X?)$/i.test(q) ? "isbn:" + q.replaceAll("-", "") : q,
      fields:
        "title,author_name,cover_i,subject,first_publish_year,number_of_pages_median",
      limit: "15",
    });
    const r = await fetch("https://openlibrary.org/search.json?" + params, {
      signal,
    });
    if (!r.ok) throw Error("Search failed");
    return (await r.json()).docs
      .filter((d: Doc) => d.title)
      .map((d: Doc) => ({
        title: d.title,
        author: d.author_name?.join(", ") || "",
        genres: d.subject?.slice(0, 8) || [],
        pages: d.number_of_pages_median || 0,
        year: String(d.first_publish_year || ""),
        url: d.cover_i
          ? "https://covers.openlibrary.org/b/id/" +
            d.cover_i +
            "-M.jpg?default=false"
          : undefined,
      }));
  },
};
export async function findCovers(q: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    q,
    fields: "title,cover_i,editions,editions.cover_i",
    limit: "6",
    "editions.limit": "9",
  });
  const r = await fetch("https://openlibrary.org/search.json?" + params, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  });
  if (!r.ok) throw Error();
  const { docs } = (await r.json()) as {
    docs: (Doc & { editions?: { docs: Doc[] } })[];
  };
  return Array.from(
    new Set(
      docs
        .flatMap((d) => [d, ...(d.editions?.docs || [])])
        .map((d) => d.cover_i)
        .filter(Boolean),
    ),
  )
    .slice(0, 24)
    .map(
      (id) =>
        "https://covers.openlibrary.org/b/id/" + id + "-M.jpg?default=false",
    );
}
export async function localCover(source: string | File) {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await Promise.race([
      img.decode(),
      new Promise((_, fail) => setTimeout(fail, 9000)),
    ]);
    const c = document.createElement("canvas"),
      scale = Math.min(1, 1200 / img.width, 1800 / img.height);
    c.width = img.width * scale;
    c.height = img.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.92);
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}
export const split = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export function goodreads(csv: string): Book[] {
  const rows = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
  });
  if (
    !["Title", "Author", "Exclusive Shelf"].every((k) =>
      rows.meta.fields?.includes(k),
    )
  )
    throw Error("Expected a Goodreads export");
  const list = rows.data
    .filter((r) => r.Title?.trim())
    .map((r) => ({
      ...blank(),
      title: r.Title.trim(),
      author: r.Author || "",
      rating: Math.min(5, Math.max(0, Number.parseInt(r["My Rating"]) || 0)),
      pages: Math.max(0, Number.parseInt(r["Number of Pages"]) || 0),
      year: r["Year Published"] || "",
      finished: (r["Date Read"] || "").replaceAll("/", "-"),
      notes: [r["My Review"], r["Private Notes"]].filter(Boolean).join("\n"),
      tags: split(r.Bookshelves || ""),
      favorite: split(r.Bookshelves || "").includes("favorites"),
      status:
        r["Exclusive Shelf"] === "read"
          ? ("Read" as const)
          : r["Exclusive Shelf"] === "currently-reading"
            ? ("Reading" as const)
            : ("Want to read" as const),
    }));
  if (!list.length) throw Error("No books");
  return list;
}
export function download(url: string, name: string) {
  if (iphone && url.startsWith("data:image/png;base64,")) {
    void share("photo", url.slice(url.indexOf(",") + 1));
    return;
  }
  const a = document.createElement("a");
  a.download = name;
  a.href = url;
  a.click();
}
export function backup(data: Library) {
  if (iphone) {
    void share("export", JSON.stringify(data));
    return;
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  download(url, "book-nook.json");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
