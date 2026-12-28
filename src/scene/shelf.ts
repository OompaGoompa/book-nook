import type { Item } from "../model";
import { rowY } from "../layout";
import { builder, shade, gold, texture } from "./shapes";
export function shelf(s: Item) {
  const { box, tube, ball, haze, panel, finish } = builder("wood");
  const { width: w, height: h, rows: n } = s,
    c = shade(
      s.color,
      s.material === "Walnut" ? 0.62 : s.material === "Maple" ? 1.45 : 1,
    );
  const edge = shade(c, 1.25),
    shadow = shade(c, 0.37);
  haze("#35190b", 0, 0.012, 0, w * 1.58, 1.26, 0.88);
  box(shadow, 0, h / 2, -0.255, w - 0.05, h - 0.2, 0.07);
  const recess = texture(512, 128, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 128);
    for (const [offset, alpha] of [
      [0, 0.68],
      [0.22, 0.21],
      [0.52, 0],
      [0.83, 0.06],
      [1, 0.62],
    ]) {
      grad.addColorStop(offset, `rgba(23,8,3,${alpha})`);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 128);
  });
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.05);
    box(c, x, h / 2, 0, 0.13, h - 0.11, 0.59, 0.024);
    box(edge, x, h / 2, 0.308, 0.076, h - 0.26, 0.038, 0.016);
    for (const y of [0.22, h - 0.24]) {
      box(shadow, x, y, 0.329, 0.073, 0.073, 0.009, 0.006, Math.PI / 4);
      ball(gold, x, y, 0.331, 0.032, 0.032, 0.017);
      ball("#ffe5aa", x - 0.008, y + 0.009, 0.345, 0.01);
    }
    for (const dx of [-0.038, 0.038])
      box(shadow, x + dx, h / 2, 0.324, 0.008, h - 0.54, 0.008);
    if (s.kind === "ladder")
      tube(edge, x, h * 0.5, 0.48, 0.042, h * 1.03, 0.05, 0, -0.081);
  }
  for (let i = 0; i <= n; i++) {
    const y = rowY(s, i);
    if (i) {
      const gap = y - rowY(s, i - 1) - 0.088;
      panel(recess, 0, y - 0.088 - gap / 2, -0.218, w - 0.23, gap);
    }
    box(c, 0, y - 0.044, 0, w - 0.08, 0.088, 0.586, 0.013);
    box(shadow, 0, y - 0.062, 0.292, w - 0.23, 0.01, 0.008);
    box(edge, 0, y - 0.032, 0.292, w - 0.1, 0.036, 0.023, 0.009);
    if (s.kind === "ladder") box(c, 0, y - 0.03, 0.405, w, 0.064, 0.22, 0.015);
  }
  for (const y of [0.066, h - 0.054]) {
    box(c, 0, y, 0, w + 0.143, 0.13, 0.706, 0.036);
    box(gold, 0, y + 0.015, 0.355, w + 0.09, 0.009, 0.008);
    box(edge, 0, y + 0.048, 0, w + 0.19, 0.038, 0.73, 0.014);
  }
  if (s.kind === "arch")
    for (let i = -12; i <= 12; i++)
      box(
        c,
        (i * w) / 26,
        h,
        0.195,
        w / 26 + 0.01,
        0.48 - 0.38 * (i / 12) ** 2,
        0.19,
        0.04,
      );
  return finish();
}
