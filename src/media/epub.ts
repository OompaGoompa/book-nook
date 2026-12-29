import {
  Reader,
  ZipReader,
  Uint8ArrayWriter,
} from "@zip.js/zip.js/index-native.js";
import type { Attachment } from "../model";
import { bytes } from "./files";
import { localCover } from "../providers";

export class LocalReader extends Reader<Attachment> {
  constructor(public file: Attachment) {
    super(file);
    this.size = file.size;
  }
  readUint8Array(index: number, length: number) {
    return bytes(this.file, index, length);
  }
}
const relative = (from: string, ref: string) => {
  const u = new URL(ref, "https://local.invalid/" + from);
  return u.origin === "https://local.invalid"
    ? decodeURIComponent(u.pathname.slice(1))
    : "";
};
function xml(text: string) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror"))
    throw Error("Could not read this EPUB. Choose an unlocked, valid EPUB.");
  return doc;
}
export async function epub(file: Attachment) {
  const archive = new ZipReader(new LocalReader(file), {
    useWebWorkers: false,
    useCompressionStream: true,
  });
  const entries = new Map(
    (await archive.getEntries()).map((e) => [e.filename, e]),
  );
  async function get(path: string) {
    const e = entries.get(path);
    if (
      !e ||
      e.directory ||
      e.encrypted ||
      e.uncompressedSize > 16 * 1024 * 1024
    )
      throw Error("This section is missing, protected or over 16 MB.");
    return e.getData(new Uint8ArrayWriter(), { checkSignature: true });
  }
  const read = async (path: string) =>
    xml(new TextDecoder().decode(await get(path)));
  const path = (await read("META-INF/container.xml"))
    .querySelector("rootfile")
    ?.getAttribute("full-path");
  if (!path) throw Error("Missing EPUB contents.");
  const doc = await read(path);
  const manifest = new Map(
    [...doc.querySelectorAll("manifest item")].map((el) => [
      el.getAttribute("id"),
      relative(path, el.getAttribute("href") || ""),
    ]),
  );
  const chapters = [...doc.querySelectorAll("spine itemref")]
    .map((el) => manifest.get(el.getAttribute("idref")))
    .filter((s): s is string => !!s);
  if (!chapters.length) throw Error("No readable chapters in this EPUB.");
  const image = async (src: string) => {
    if (!/\.(jpg|jpeg|png|webp|gif)$/i.test(src))
      throw Error("Unsupported image");
    const data = await get(src);
    return new File([new Uint8Array(data)], "illustration", {
      type:
        "image/" + src.split(".").pop()!.toLowerCase().replace("jpg", "jpeg"),
    });
  };
  return {
    chapters,
    title: doc.getElementsByTagNameNS("*", "title")[0]?.textContent?.trim(),
    author: doc.getElementsByTagNameNS("*", "creator")[0]?.textContent?.trim(),
    cover: async () => {
      const coverId =
        doc.querySelector('item[properties~="cover-image"]')?.id ||
        doc.querySelector('meta[name="cover"]')?.getAttribute("content") ||
        "cover";
      const ref = manifest.get(coverId);
      return ref ? localCover(await image(ref)) : "";
    },
    async section(i: number) {
      const part = chapters[i],
        body = (await read(part)).querySelector("body");
      if (!body) throw Error("Could not read this section.");
      const result = document.createElement("article");
      // Rebuild only passive reading elements. Never attach source HTML, scripts, styles or external URLs.
      const pending: Array<() => Promise<void>> = [];
      let imageBytes = 0;
      function copy(parent: HTMLElement, node: Node) {
        if (node.nodeType === 3) {
          parent.append(node.textContent || "");
          return;
        }
        if (!(node instanceof Element)) return;
        const tag = node.localName.toLowerCase();
        if (
          [
            "script",
            "style",
            "iframe",
            "object",
            "embed",
            "audio",
            "video",
            "form",
          ].includes(tag)
        )
          return;
        if (tag === "img" || tag === "image") {
          const src = relative(
            part,
            node.getAttribute("src") ||
              node.getAttribute("href") ||
              node.getAttribute("xlink:href") ||
              "",
          );
          const img = document.createElement("img");
          img.alt = node.getAttribute("alt") || "Illustration";
          parent.append(img);
          pending.push(async () => {
            if (imageBytes > 24 * 1024 * 1024) return;
            try {
              const f = await image(src);
              imageBytes += f.size;
              img.src = URL.createObjectURL(f);
              await img.decode();
            } catch {
              img.replaceWith(img.alt);
            }
          });
          return;
        }
        const el =
          /^(p|br|h[1-6]|div|section|em|strong|b|i|blockquote|ul|ol|li|pre|hr|sup|sub|figure|figcaption|table|tbody|tr|td|th)$/.test(
            tag,
          )
            ? document.createElement(tag)
            : parent;
        if (el !== parent) parent.append(el);
        for (const child of node.childNodes) copy(el, child);
      }
      copy(result, body);
      for (const fn of pending) await fn();
      return result;
    },
    close: () => archive.close(),
  };
}
