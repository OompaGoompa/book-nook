import type { Attachment } from "../model";
import { bytes } from "./files";

export type Chapter = { time: number; title: string };
type Box = { start: number; end: number; name: string };
const decoder = new TextDecoder();
function header(data: Uint8Array, at: number, limit: number): Box {
  const view = new DataView(data.buffer, data.byteOffset);
  const length = view.getUint32(at);
  const name = decoder.decode(data.subarray(at + 4, at + 8));
  const start = at + (length === 1 ? 16 : 8);
  const end =
    length === 0
      ? limit
      : at + (length === 1 ? Number(view.getBigUint64(at + 8)) : length);
  if (end < start || end > limit) throw Error("Bad atom");
  return { start, end, name };
}

// Skip the media payload entirely, including large extended-size mdat atoms.
export async function chapters(
  file: Attachment,
  read = bytes,
): Promise<Chapter[]> {
  if (!/\.m4[ab]$/i.test(file.name)) return [];
  try {
    for (let at = 0, i = 0; at + 8 <= file.size && i < 128; i++) {
      const atom = header(await read(file, at, 16), 0, file.size - at);
      if (atom.name === "moov") {
        if (atom.end - atom.start > 32 * 1024 * 1024) return [];
        return await parse(
          await read(file, at + atom.start, atom.end - atom.start),
          file,
          read,
        );
      }
      at += atom.end;
    }
  } catch {
    /* Broken or absent metadata must never block playback. */
  }
  return [];
}
async function parse(data: Uint8Array, file: Attachment, read: typeof bytes) {
  const v = new DataView(data.buffer, data.byteOffset, data.length);
  const all = (box: Box, name: string) => {
    const list: Box[] = [];
    for (let at = box.start; at + 8 <= box.end;) {
      const x = header(data, at, box.end);
      if (x.name === name) list.push(x);
      at = x.end;
    }
    return list;
  };
  const root = { start: 0, end: data.length, name: "moov" };
  const get = (b: Box | undefined, ...path: string[]): Box | undefined => {
    for (const name of path) b = b && all(b, name)[0];
    return b;
  };
  const num = (box: Box, offset: number) => {
    if (box.start + offset + 4 > box.end) throw Error("Short table");
    return v.getUint32(box.start + offset);
  };
  const result: Chapter[] = [];
  function add(time: number, title: string) {
    if (
      !Number.isFinite(time) ||
      time < 0 ||
      time <= (result.at(-1)?.time ?? -1)
    )
      throw Error("Invalid chapter");
    result.push({
      time,
      title:
        title.replace(/\0/g, "").trim().slice(0, 256) ||
        "Chapter " + (result.length + 1),
    });
  }
  // Nero chapter list uses 100 ns units.
  const chpl = get(root, "udta", "chpl") ?? get(root, "chpl");
  if (chpl) {
    let pos = chpl.start + (data[chpl.start] === 1 ? 8 : 4);
    const count = data[pos++];
    for (let i = 0; i < count; i++) {
      const t = Number(v.getBigUint64(pos)) / 1e7;
      const end = pos + 9 + data[pos + 8];
      if (end > chpl.end) throw Error("Short chapter");
      add(t, decoder.decode(data.subarray(pos + 9, end)));
      pos = end;
    }
    if (result.length) return result;
  }
  // QuickTime chapter references point to timed text samples in a separate track.
  const tracks = all(root, "trak");
  const ref = tracks.map((t) => get(t, "tref", "chap")).find(Boolean);
  if (!ref) return [];
  const track = tracks.find((t) => {
    const h = get(t, "tkhd");
    return h && num(h, data[h.start] ? 20 : 12) === num(ref, 0);
  });
  const md = get(track, "mdia", "mdhd"),
    table = get(track, "mdia", "minf", "stbl");
  const times = get(table, "stts"),
    sizes = get(table, "stsz"),
    chunks = get(table, "stsc"),
    offsets = get(table, "stco") ?? get(table, "co64");
  if (!md || !times || !sizes || !chunks || !offsets) return [];
  const scale = num(md, data[md.start] ? 20 : 12),
    count = num(sizes, 8);
  if (!scale || count > 4096 || num(offsets, 4) > 4096 || num(chunks, 4) > 4096)
    return [];
  let i = 0,
    t = 0,
    run = 0,
    left = 0,
    delta = 0,
    map = 0;
  for (let c = 1; c <= num(offsets, 4) && i < count; c++) {
    while (map + 1 < num(chunks, 4) && num(chunks, 8 + 12 * (map + 1)) <= c)
      map++;
    const n = num(chunks, 12 + 12 * map);
    let pos =
      offsets.name === "stco"
        ? num(offsets, 8 + 4 * (c - 1))
        : Number(v.getBigUint64(offsets.start + 8 + 8 * (c - 1)));
    for (let j = 0; j < n && i < count; j++, i++) {
      if (!left) {
        left = num(times, 8 + run * 8);
        delta = num(times, 12 + run * 8);
        run++;
      }
      const size = num(sizes, 4) || num(sizes, 12 + i * 4);
      if (size < 2 || pos + size > file.size || !left)
        throw Error("Bad sample");
      const d = await read(file, pos, Math.min(1026, size));
      const text = d.subarray(2, 2 + d[0] * 256 + d[1]);
      add(
        t / scale,
        (text[0] === 254 ? new TextDecoder("utf-16be") : decoder).decode(text),
      );
      pos += size;
      t += delta;
      left--;
    }
  }
  return result;
}
