import { illustration } from "./jacket";
import type { Book } from "./model";
export function artwork(b: Book, spine = false, aspect = 0.24) {
  const c = document.createElement("canvas");
  c.width = spine ? 96 : 324;
  c.height = 480;
  const g = c.getContext("2d")!;
  g.fillStyle = b.color;
  g.fillRect(0, 0, c.width, 480);
  const rgb = Number.parseInt(b.color.slice(1), 16);
  const light =
    (rgb >> 16) * 0.299 + ((rgb >> 8) & 255) * 0.587 + (rgb & 255) * 0.114 >
    151;
  g.fillStyle = g.strokeStyle = light ? "#512b20" : "#ffe0a1";
  g.lineWidth = 3;
  g.textAlign = "center";
  if (spine) {
    for (const y of [18, 26, 420, 451, 459]) g.fillRect(0, y, 96, 4);
    g.translate(48, 224);
    g.rotate(Math.PI / 2);
    g.textBaseline = "middle";
    g.scale(1, 0.2 / Math.max(0.17, aspect));
    g.font = "bold 47px Georgia";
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
  g.resetTransform();
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, "#0005");
  grad.addColorStop(0.06, "#fff2");
  grad.addColorStop(0.1, "#0002");
  grad.addColorStop(0.14, "#0000");
  grad.addColorStop(0.95, "#0000");
  grad.addColorStop(1, "#0004");
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, 480);
  return c;
}
