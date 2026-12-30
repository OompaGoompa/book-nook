import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter,
  TextReader,
  TextWriter,
} from "@zip.js/zip.js/index-native.js";
import { z } from "zod";
import { type Attachment, type Library, id, migrate } from "../model";
import { download } from "../providers";
import { current, restore } from "../storage";
import { iphone } from "../platform";
import { parseModel } from "../scene/custom";
import { LocalReader } from "./epub";
import {
  attached,
  discard,
  ext,
  files,
  groupFiles,
  native,
  resume,
  webBlob,
} from "./files";

const position = z.object({
  stamp: z.number().nonnegative(),
  index: z.number().int().nonnegative(),
  count: z.number().int().positive().optional(),
  ratio: z.number().min(0).max(1).optional(),
  pagination: z
    .object({ layout: z.string(), sizes: z.number().int().positive().array() })
    .optional(),
  size: z.number().min(80).max(200).optional(),
  dark: z.boolean().optional(),
  paper: z.number().int().min(0).max(5).optional(),
  face: z.number().int().min(0).max(2).optional(),
  spacing: z.number().int().min(0).max(2).optional(),
  speed: z.number().min(0.5).max(2).optional(),
  time: z.number().nonnegative().optional(),
  duration: z.number().nonnegative().optional(),
});
const manifest = z.object({
  format: z.literal(1),
  library: z.unknown(),
  positions: z.record(z.string(), position),
});
function refs(d: Library) {
  return new Map(d.books.flatMap(attached).map((f) => [f.key, f]));
}
function stream(max = Infinity) {
  let total = 0;
  return new WritableStream<Uint8Array>({
    async write(bytes) {
      total += bytes.length;
      if (total > max) throw Error("Invalid file size");
      for (let i = 0; i < bytes.length; i += 512 * 1024) {
        const part = bytes.subarray(i, i + 512 * 1024);
        let text = "";
        for (let j = 0; j < part.length; j += 8192)
          text += String.fromCharCode(...part.subarray(j, j + 8192));
        await native("chunk", { data: btoa(text) });
      }
    },
    close() {
      if (max !== Infinity && total !== max) throw Error("Incomplete file");
    },
  });
}
const options = { useWebWorkers: false, level: 0 };
export async function fullBackup(d: Library, info: (s: string) => void) {
  const list = refs(d);
  const positions: Record<string, object> = {};
  if (iphone) await native("begin", { ext: "zip" });
  try {
    const out = iphone ? stream() : new BlobWriter("application/zip");
    const writer = new ZipWriter(out, options);
    let i = 0;
    for (const [key, f] of list) {
      info("Packing file " + ++i + " of " + list.size + "…");
      const local = resume(f, { stamp: 0 });
      const phone = iphone ? await native<object>("position", { key }) : {};
      if (local.stamp || Object.keys(phone).length)
        positions[key] = { ...local, ...phone };
      const source = iphone
        ? new LocalReader(f)
        : new BlobReader(await webBlob(f));
      const entry = await writer.add("media/" + key, source);
      if (entry.uncompressedSize !== f.size) throw Error("Incomplete media");
    }
    await writer.add(
      "library.json",
      new TextReader(JSON.stringify({ format: 1, library: d, positions })),
    );
    await writer.close();
    if (iphone) await native("commit");
    else if (out instanceof BlobWriter) {
      const url = URL.createObjectURL(await out.getData());
      download(url, "Books-and-Paws.zip");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  } catch (e) {
    if (iphone) await native("abort");
    throw e;
  }
}

// Stage under fresh IDs. No prior attachment is overwritten, even on a corrupt archive.
export async function restoreBackup(file: File, info: (s: string) => void) {
  const original = current();
  const reader = new ZipReader(new BlobReader(file), {
    useWebWorkers: false,
    checkSignature: true,
  });
  const staged: Attachment[] = [];
  try {
    const entries = new Map(
      (await reader.getEntries()).map((e) => [e.filename, e]),
    );
    const index = entries.get("library.json");
    if (
      !index ||
      index.directory ||
      index.compressionMethod !== 0 ||
      index.uncompressedSize > 256 * 1024 * 1024
    )
      throw Error();
    const { library, positions } = manifest.parse(
      JSON.parse(await index.getData(new TextWriter())),
    );
    const next = migrate(library);
    for (const room of next.rooms)
      for (const i of room.items) if (i.model) await parseModel(i.model);
    const list = refs(next);
    for (const [key, f] of list) {
      groupFiles([f]);
      const p = positions[key];
      const audio = next.books.find((b) => b.audio?.[0]?.key === key)?.audio;
      if (
        p &&
        ((audio && p.index >= audio.length) ||
          (!audio && p.count && p.index >= p.count))
      )
        throw Error("Invalid position");
      const e = entries.get("media/" + key);
      if (
        !e ||
        e.directory ||
        e.encrypted ||
        e.compressionMethod !== 0 ||
        e.uncompressedSize !== f.size ||
        e.compressedSize !== f.size
      )
        throw Error();
    }
    if (
      !confirm(
        "Replace this library with " +
          next.books.length +
          " books, " +
          next.rooms.length +
          " rooms and " +
          list.size +
          " media files? Back up your current library first.",
      )
    )
      return false;
    const keys = new Map<string, string>();
    for (const [old, f] of list) {
      info("Restoring file " + (staged.length + 1) + " of " + list.size + "…");
      const entry = entries.get("media/" + old)!;
      if (entry.directory) throw Error();
      const key = iphone
        ? (await native<{ key: string }>("begin", { ext: ext(f.name) })).key
        : id();
      if (iphone) {
        try {
          await entry.getData(stream(f.size));
          await native("commit");
        } catch (e) {
          await native("abort");
          throw e;
        }
      } else {
        const type: Record<string, string> = {
          mp3: "audio/mpeg",
          wav: "audio/wav",
          m4a: "audio/mp4",
          m4b: "audio/mp4",
          aac: "audio/aac",
          pdf: "application/pdf",
          epub: "application/epub+zip",
        };
        const blob = await entry.getData(new BlobWriter(type[ext(f.name)]));
        if (blob.size !== f.size) throw Error();
        await files().add(blob, key);
      }
      staged.push({ ...f, key });
      keys.set(old, key);
      if (positions[old])
        localStorage.setItem("bp-" + key, JSON.stringify(positions[old]));
    }
    for (const f of next.books.flatMap(attached)) f.key = keys.get(f.key)!;
    for (const m of next.journal ?? []) m.key = keys.get(m.key) ?? m.key;
    if (current() !== original) throw Error("Library changed");
    await restore(next);
    return true;
  } catch (e) {
    await discard(staged);
    throw e;
  } finally {
    await reader.close().catch(() => {});
  }
}
