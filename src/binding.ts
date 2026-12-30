import type { Book } from "./model";

export type Jacket = { image: HTMLImageElement; color: string; accent: string };

// Favour the cloth near the hinge. Quantize before voting so a photo with a
// small white title keeps its dominant hue instead of averaging to grey.
export function palette(pixels: Uint8ClampedArray, width: number) {
  const bins = new Map<number, number[]>();
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2];
    if (pixels[i + 3] < 128) continue;
    const bin = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const a = bins.get(bin) ?? [0, 0, 0, 0];
    const weight = (i / 4) % width < width / 4 ? 3 : 1;
    a[0] += weight;
    a[1] += weight * r;
    a[2] += weight * g;
    a[3] += weight * b;
    bins.set(bin, a);
  }
  const swatches = [...bins.values()]
    .sort((a, b) => b[0] - a[0])
    .map(([n, r, g, b]) => {
      const rgb = [r, g, b].map((v) => Math.round(v / n));
      return {
        hex: "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join(""),
        luma: (0.299 * r + 0.587 * g + 0.114 * b) / n,
        score: Math.sqrt(n) * (40 + Math.max(...rgb) - Math.min(...rgb)),
      };
    });
  const base = swatches[0];
  if (!base) return;
  const accent = swatches
    .filter((s) => Math.abs(s.luma - base.luma) > 70)
    .sort((a, b) => b.score - a.score)[0];
  return {
    color: base.hex,
    accent: accent?.hex ?? (base.luma > 132 ? "#442e20" : "#f7d79e"),
  };
}

// Keep only two colours per book. The shelf and close-up can share these
// without retaining decoded photos or altering the library's custom colours.
const cache = new WeakMap<Book, Pick<Jacket, "color" | "accent">>();
export function bindingFor(
  book: Book,
  image: HTMLImageElement,
): Jacket | undefined {
  let colors = cache.get(book);
  if (!colors) {
    const sample = document.createElement("canvas");
    sample.width = 32;
    sample.height = 48;
    const g = sample.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    try {
      g.drawImage(image, 0, 0, 32, 48);
      colors = palette(g.getImageData(0, 0, 32, 48).data, 32);
    } catch {
      return;
    }
    if (!colors) return;
    cache.set(book, colors);
  }
  return { image, ...colors };
}
