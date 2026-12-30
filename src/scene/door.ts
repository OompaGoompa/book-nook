import { type Shapes, texture, shade } from "./shapes";

// Twin arched doors. The stained glass can be read from the front or back.
export function door(
  { box, tube, ball, hoop, panel, haze }: Shapes,
  c: string,
  title = "Doorway",
) {
  const brass = "#eca953",
    wood = "#673620",
    rim = "#a66337";
  box(wood, 0, 0.079, 0, 1.66, 0.158, 0.68, 0.052);
  box(rim, 0, 0.166, 0, 1.55, 0.046, 0.55, 0.016);
  box(c, 0, 1.06, 0, 1.34, 1.78, 0.19, 0.045);
  tube(c, 0, 1.939, 0, 0.669, 0.19, 0.669, 0, Math.PI / 2, 48);
  for (const side of [-1, 1]) {
    for (const x of [-0.686, 0.686]) {
      box(wood, x, 1.06, 0, 0.149, 1.79, 0.265, 0.029);
      box(rim, x, 1.06, side * 0.136, 0.059, 1.74, 0.024, 0.009);
      for (const y of [0.28, 1.88])
        box(brass, x, y, side * 0.014, 0.194, 0.072, 0.304, 0.012);
    }
    for (let k = 0; k < 15; k++) {
      const a = ((k + 0.5) * Math.PI) / 15;
      box(
        k === 7 ? brass : k % 2 ? rim : wood,
        0.69 * Math.cos(a),
        1.938 + 0.69 * Math.sin(a),
        0.06 * side,
        0.159,
        0.142,
        0.174,
        0.012,
        a,
      );
    }
    for (let j = -3; j <= 3; j++)
      box(
        j % 2 ? c : shade(c, 0.87),
        j * 0.165,
        0.88,
        0.105 * side,
        0.158,
        1.33,
        0.029,
        0.01,
      );
    for (const y of [0.44, 1.32]) {
      box(wood, 0, y, 0.124 * side, 1.17, 0.095, 0.06, 0.014);
      for (const x of [-0.506, 0.506]) ball(brass, x, y, 0.161 * side, 0.025);
    }
    box(wood, 0.406 * side, 1.04, 0.139 * side, 0.132, 0.238, 0.048, 0.023);
    ball(brass, 0.406 * side, 1.062, 0.194 * side, 0.076);
    hoop(brass, 0, 1.956, 0.123 * side, 0.381, 0.049);
    hoop("#ffe09a", 0, 1.956, 0.123 * side, 0.325, 0.017);
  }
  const plate = texture(512, 116, (g) => {
    g.fillStyle = "#312337";
    g.fillRect(0, 0, 512, 116);
    g.strokeStyle = "#eebc6d";
    g.lineWidth = 8;
    g.strokeRect(5, 5, 502, 106);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 64px Georgia";
    g.fillStyle = "#fff0c3";
    const chars = Array.from(title);
    g.fillText(
      chars.length > 18 ? chars.slice(0, 17).join("") + "…" : title,
      256,
      60,
      472,
    );
  });
  for (const s of [-1, 1])
    panel(plate, 0, 1.379, 0.174 * s, 1.12, 0.255, 0, s < 0 ? Math.PI : 0);
  const glass = texture(256, 256, (g) => {
    g.beginPath();
    g.arc(128, 128, 127, 0, Math.PI * 2);
    g.clip();
    const sky = g.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#132344");
    sky.addColorStop(0.57, "#46788e");
    sky.addColorStop(1, "#ffa359");
    g.fillStyle = sky;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#fff1b5";
    g.beginPath();
    g.arc(143, 96, 47, 0, Math.PI * 2);
    g.fill();
    for (let n = 0; n < 36; n++)
      g.fillRect((n * 71) % 255, (n * n * 19) % 145, 3, 3);
    g.fillStyle = "#133949";
    for (let x = 0; x < 280; x += 19) {
      const y = 137 + 38 * Math.sin(0.043 * x);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 44, 259);
      g.lineTo(x + 44, 259);
      g.fill();
    }
  });
  for (const s of [-1, 1]) {
    panel(glass, 0, 1.956, 0.124 * s, 0.638, 0.638, 0, s < 0 ? Math.PI : 0);
    haze("#ffd581", 0, 1.956, s * 0.17, 1.04, 1.04, 0.22, true);
  }
}
