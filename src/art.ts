import { illustration } from "./jacket";
import type { Book } from "./model";
import type { Jacket } from "./binding";
export function artwork(
  b: Book,
  spine = false,
  aspect = 0.24,
  scale = 1,
  jacket?: Jacket,
) {
  const c = document.createElement("canvas");
  const width = spine ? Math.max(44, Math.round(480 * aspect)) : 324;
  c.width = width * scale;
  c.height = 480 * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  const cloth = jacket?.color ?? b.color;
  g.fillStyle = cloth;
  g.fillRect(0, 0, width, 480);
  const rgb = Number.parseInt(cloth.slice(1), 16);
  const light =
    (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114 >
    (spine ? 132 : 151);
  g.fillStyle = g.strokeStyle = light ? "#512b20" : "#ffe0a1";
  g.lineWidth = 3;
  g.textAlign = "center";
  if (spine) {
    if (jacket) {
      // Continue the jacket's left edge around the hinge without stretching it.
      const { image, accent } = jacket;
      const sw = Math.min(image.width, (image.height * width) / 480);
      g.save();
      g.translate(width, 0);
      g.scale(-1, 1);
      g.drawImage(image, 0, 0, sw, image.height, 0, 0, width, 480);
      const veil = g.createLinearGradient(0, 0, width, 0);
      veil.addColorStop(0, cloth + "22");
      veil.addColorStop(0.18, cloth + "d6");
      veil.addColorStop(0.82, cloth + "e8");
      veil.addColorStop(1, cloth + "88");
      g.fillStyle = veil;
      g.fillRect(0, 0, width, 480);
      g.restore();
      g.fillStyle = accent;
      for (const y of [18, 458]) g.fillRect(0, y, width, 4);
      // A detail from the cover doubles as a small publisher's device.
      const radius = Math.min(width * 0.35, 28);
      const side = Math.min(image.width, image.height) * 0.57;
      g.save();
      g.beginPath();
      g.arc(width / 2, 419, radius, 0, Math.PI * 2);
      g.clip();
      g.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) * 0.55,
        side,
        side,
        width / 2 - radius,
        419 - radius,
        2 * radius,
        2 * radius,
      );
      g.restore();
      g.strokeStyle = accent;
      g.stroke();
    } else {
      for (const y of [16, 26, 414, 452, 461]) {
        g.fillRect(0, y, width, y === 16 || y === 452 ? 5 : 2);
        g.fillStyle = light ? "#fff2d388" : "#27100188";
        g.fillRect(0, y + 5, width, 2);
        g.fillStyle = light ? "#512b20" : "#ffe0a1";
      }
      g.save();
      g.translate(width / 2, 434);
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.ellipse(6, 0, 6, 2.6, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      const foil = g.createLinearGradient(0, 0, width, 0);
      foil.addColorStop(0, "#a57837");
      foil.addColorStop(0.35, "#ffefb5");
      foil.addColorStop(0.7, "#eac578");
      foil.addColorStop(1, "#986527");
      g.fillStyle = foil;
      for (const y of [19, 449]) g.fillRect(0, y, width, 2);
    }
    g.fillStyle = light ? "#2b110b" : "#fff6db";
    g.shadowColor = light ? "#ffe3ba99" : "#230f09aa";
    g.shadowOffsetY = 1.2 * scale;
    g.translate(width / 2, jacket ? 207 : 222);
    g.rotate(Math.PI / 2);
    g.textBaseline = "middle";
    // Typeset in the book's actual proportions. Never squeeze a long title into a narrow font.
    g.font = "bold 40px Georgia, serif";
    const fit = (line: string) =>
      (40 * (jacket ? 338 : 358)) / Math.max(1, g.measureText(line).width);
    const words = b.title.trim().split(/\s+/);
    let lines = [b.title],
      size = Math.min(54, width * 0.61, fit(b.title));
    if (size < 33 && width > 74) {
      for (let i = 1; i < words.length; i++) {
        const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
        const next = Math.min(40, width * 0.37, ...pair.map(fit));
        if (next > size && (lines.length > 1 || next > size * 1.18)) {
          size = next;
          lines = pair;
        }
      }
    }
    g.font = "bold " + Math.max(7, size) + "px Georgia, serif";
    lines.forEach((line, i) =>
      g.fillText(line, 0, (i - (lines.length - 1) / 2) * size * 1.05, 362),
    );
  } else {
    illustration(g, b, light);
    g.fillStyle = light ? "#392316" : "#fff2cf";
    g.font = "bold 35px Georgia";
    const lines = [""];
    for (const word of b.title.split(" ")) {
      if (
        lines.at(-1) &&
        g.measureText(lines.at(-1) + " " + word).width > 256 &&
        lines.length < 4
      )
        lines.push("");
      lines[lines.length - 1] += (lines.at(-1) ? " " : "") + word;
    }
    lines.forEach((s, i) =>
      g.fillText(s, 162, 101 + (i - (lines.length - 1) / 2) * 32, 254),
    );
    g.font = "22px Georgia";
    g.fillText(b.author, 162, 427, 254);
  }
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.shadowColor = "transparent";
  const grad = g.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, "#0005");
  grad.addColorStop(0.06, "#fff2");
  grad.addColorStop(0.1, "#0002");
  grad.addColorStop(0.14, "#0000");
  if (spine) {
    grad.addColorStop(0.32, "#fff2cd25");
    grad.addColorStop(0.68, "#fff0");
    grad.addColorStop(0.9, "#1a080025");
  }
  grad.addColorStop(0.95, spine ? "#14060042" : "#0000");
  grad.addColorStop(1, "#0004");
  g.fillStyle = grad;
  g.fillRect(0, 0, width, 480);
  return c;
}
