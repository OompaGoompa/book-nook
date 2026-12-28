import { illustration } from "./jacket";
import type { Book } from "./model";
export function artwork(b: Book, spine = false, aspect = 0.24, scale = 1) {
  const c = document.createElement("canvas");
  const width = spine ? 96 : 324;
  c.width = width * scale;
  c.height = 480 * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  g.fillStyle = b.color;
  g.fillRect(0, 0, width, 480);
  const rgb = Number.parseInt(b.color.slice(1), 16);
  const light =
    (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114 >
    151;
  g.fillStyle = g.strokeStyle = light ? "#512b20" : "#ffe0a1";
  g.lineWidth = 3;
  g.textAlign = "center";
  if (spine) {
    for (const y of [16, 26, 414, 452, 461]) {
      g.fillRect(0, y, 96, y === 16 || y === 452 ? 5 : 2);
      g.fillStyle = light ? "#fff2d388" : "#27100188";
      g.fillRect(0, y + 5, 96, 2);
      g.fillStyle = light ? "#512b20" : "#ffe0a1";
    }
    g.save();
    g.translate(48, 434);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.beginPath();
      g.ellipse(6, 0, 6, 2.6, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.fillStyle = light ? "#36180f" : "#fff2d0";
    g.shadowColor = light ? "#ffe3ba99" : "#230f09aa";
    g.shadowOffsetY = 1.6 * scale;
    g.translate(48, 224);
    g.rotate(Math.PI / 2);
    g.textBaseline = "middle";
    g.scale(1, 0.2 / Math.max(0.17, aspect));
    g.font = "bold 51px Georgia";
    g.fillText(b.title, 0, 0, 360);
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
