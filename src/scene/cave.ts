import { AdditiveBlending } from "three";
import { type Shapes, shade, rng, landscape, texture } from "./shapes";
const iron = "#28263a",
  brass = "#e2a45c",
  rivet = "#ffda8b",
  steel = "#c1d4e8";
const right = Math.PI / 2;

export function stoneWalls(
  { box, panel, haze, ball }: Shapes,
  wall: string,
  banner: string,
  light: string,
  scenery: string,
) {
  const random = rng(319);
  const mortar = shade(wall, 0.3);
  for (const side of [false, true]) {
    const block = (
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0,
    ) =>
      side
        ? box(c, -4 + z, y, -x, d, h, w, r)
        : box(c, x, y, -3 + z, w, h, d, r);
    const width = side ? 6.37 : 8.36;
    block(mortar, 0, 2.48, -0.152, width, 5, 0.235);
    for (let row = 0; row < 12; row++) {
      for (let x = -width / 2; x < width / 2;) {
        const w = Math.min(
          width / 2 - x,
          x === -width / 2 && row % 2 ? 0.47 : 0.93,
        );
        if (w > 0.04) {
          const c = shade(wall, 0.72 + random() * 0.51),
            y = (row + 0.5) * 0.414;
          block(
            c,
            x + w / 2,
            y,
            -0.032,
            w - 0.014,
            0.401,
            0.066 + random() * 0.009,
          );
          block(
            shade(c, 1.33),
            x + w / 2,
            y + 0.18,
            0.006,
            w - 0.047,
            0.021,
            0.012,
          );
          block(
            shade(c, 0.66),
            x + w / 2,
            y - 0.17,
            0.006,
            w - 0.025,
            0.038,
            0.012,
          );
        }
        x += w;
      }
    }
    for (const h of [0.12, 4.84, 4.99]) {
      block(iron, 0, h, -0.02, width + 0.04, 0.19, 0.263, 0.02);
      block(brass, 0, h - 0.032, 0.12, width + 0.01, 0.024, 0.026);
    }
    for (const x of [-width / 2 + 0.125, width / 2 - 0.125]) {
      block(iron, x, 2.5, -0.016, 0.25, 4.91, 0.27, 0.024);
      for (let j = 0; j < 6; j++) {
        block(
          shade(wall, 0.84),
          x,
          0.62 + 0.749 * j,
          0.03,
          0.31,
          0.722,
          0.26,
          0.028,
        );
        block("#916747", x, 0.235 + 0.749 * j, 0.05, 0.34, 0.054, 0.29, 0.01);
      }
    }
  }
  // A stone arch frames the same scenery and weather as the other rooms.
  const view = landscape(true, light, scenery);
  const arch = texture(512, 640, (g) => {
    g.beginPath();
    g.arc(256, 256, 256, Math.PI, Math.PI * 2);
    g.lineTo(512, 640);
    g.lineTo(0, 640);
    g.closePath();
    g.clip();
    g.drawImage(view.image, 0, 0);
    const shade = g.createLinearGradient(0, 0, 512, 0);
    shade.addColorStop(0, "#101738b0");
    shade.addColorStop(0.38, "#10173800");
    shade.addColorStop(0.8, "#10173800");
    shade.addColorStop(1, "#101738b0");
    g.fillStyle = shade;
    g.fillRect(0, 0, 512, 640);
  });
  view.dispose();
  const z = 0.19;
  panel(arch, -3.97, 2.96, z, 2.84, 3.29, 0, right, 0.22);
  const edge = shade(wall, 1.55);
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) * Math.PI) / 15;
    box(
      i === 7 ? brass : shade(edge, 0.9 + 0.21 * random()),
      -3.88,
      3.28 + 1.44 * Math.sin(a),
      z + 1.5 * Math.cos(a),
      0.32,
      0.315,
      i === 7 ? 0.45 : 0.32,
      0.024,
      0,
      0,
      -a,
    );
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(edge, -3.88, 1.51 + 0.39 * j, z + s * 1.503, 0.31, 0.38, 0.3, 0.022);
    box(iron, -3.82, 3.31, z + s * 1.5, 0.4, 0.127, 0.41, 0.023);
    box(iron, -3.92, 2.77, z + s * 0.69, 0.085, 2.97, 0.06);
    const flagZ = z + s * 2.17;
    box(brass, -3.825, 4.27, flagZ, 0.099, 0.105, 0.79, 0.022);
    box(banner, -3.83, 3.54, flagZ, 0.063, 1.38, 0.63);
    box(banner, -3.83, 2.851, flagZ, 0.06, 0.437, 0.437, 0, 0, 0, 0.785);
    for (const t of [-1, 1])
      box(brass, -3.79, 3.54, flagZ + t * 0.263, 0.012, 1.38, 0.025);
    box(brass, -3.774, 3.54, flagZ, 0.025, 0.28, 0.28, 0.01, 0, 0, 0.785);
    box(iron, -3.749, 3.54, flagZ, 0.025, 0.16, 0.16, 0.01, 0, 0, 0.785);
    ball(rivet, -3.718, 3.54, flagZ, 0.05);
  }
  box(iron, -3.92, 2.72, z, 0.08, 0.065, 2.83);
  box(edge, -3.81, 1.314, z, 0.45, 0.16, 3.35, 0.035);
  haze("#181128", 0, 0.009, -2.65, 8, 1, 0.63);
  haze("#181128", -3.65, 0.012, 0, 1, 6, 0.64);
  haze("#6993fe", -2.36, 0.018, 0.42, 3.3, 4.29, 0.33);
}

export function armory({ box, ball, panel, haze }: Shapes, c: string) {
  box(iron, 0, 1.06, -0.038, 3.34, 2.12, 0.15, 0.06);
  for (let j = 0; j < 13; j++)
    box(
      shade(c, 0.47 + (j % 3) * 0.053),
      (j - 6) * 0.238,
      1.06,
      0.03,
      0.232,
      1.87,
      0.048,
    );
  for (const sign of [-1, 1]) {
    box(c, sign * 1.576, 1.06, 0.053, 0.134, 2.066, 0.119, 0.018);
    box(c, 0, 1.06 + sign * 0.962, 0.053, 3.252, 0.134, 0.119, 0.018);
    box(brass, 0, 1.06 + sign * 0.889, 0.106, 3.04, 0.027, 0.028);
    for (const y of [0.103, 1.06, 2.017])
      ball(brass, sign * 1.575, y, 0.113, 0.044, 0.044, 0.023);
  }
  // Cut silhouettes on a felt backing keep the museum pieces readable from the room view.
  const map = texture(1024, 576, (g) => {
    const wash = g.createLinearGradient(0, 0, 0, 576);
    wash.addColorStop(0, "#ffbb5f89");
    wash.addColorStop(0.42, "#ff984b12");
    wash.addColorStop(1, "#160e211e");
    g.fillStyle = wash;
    g.fillRect(0, 0, 1024, 576);
    const cut = (color: string, ...points: number[]) => {
      g.beginPath();
      for (let k = 0; k < points.length; k += 2)
        g.lineTo(points[k], points[k + 1]);
      g.closePath();
      g.fillStyle = color;
      g.fill();
    };
    g.shadowBlur = 10;
    g.shadowOffsetY = 8;
    g.shadowColor = "#100915ed";
    // Decorative long gun, silver dagger pair and a fantasy short sword.
    cut(
      "#1c192a",
      64,
      117,
      206,
      101,
      274,
      79,
      928,
      78,
      928,
      107,
      715,
      109,
      681,
      136,
      427,
      144,
      350,
      134,
      265,
      145,
      87,
      221,
      63,
      218,
    );
    cut(
      "#cb7541",
      71,
      126,
      212,
      112,
      265,
      94,
      335,
      93,
      314,
      125,
      243,
      142,
      81,
      207,
    );
    cut("#da9155", 439, 106, 718, 106, 682, 134, 450, 134);
    cut(steel, 302, 83, 930, 77, 930, 92, 429, 98, 416, 128, 317, 127);
    cut(brass, 60, 118, 78, 117, 94, 216, 69, 224);
    g.strokeStyle = rivet;
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(371, 143, 34, 23, 0, 0, 7);
    g.stroke();
    for (const flip of [false, true]) {
      g.save();
      if (flip) {
        g.translate(1024, 0);
        g.scale(-1, 1);
      }
      cut(iron, 98, 274, 233, 274, 233, 314, 98, 314);
      cut(steel, 244, 276, 473, 276, 391, 322, 244, 322);
      cut("#f9f7ef", 245, 300, 409, 300, 473, 276, 392, 323, 245, 323);
      g.fillStyle = brass;
      g.fillRect(219, 247, 25, 92);
      g.fillRect(91, 268, 20, 53);
      for (let j = 0; j < 3; j++) g.fillRect(131 + j * 26, 281, 7, 25);
      g.restore();
    }
    cut(steel, 347, 407, 858, 415, 965, 450, 858, 484, 347, 492);
    cut("#778fa6", 344, 451, 965, 450, 858, 484, 344, 492);
    cut(
      "#ffe29d",
      75,
      451,
      109,
      420,
      145,
      435,
      318,
      435,
      318,
      466,
      145,
      466,
      109,
      482,
    );
    cut(
      brass,
      268,
      370,
      340,
      385,
      366,
      443,
      340,
      519,
      268,
      535,
      302,
      493,
      302,
      410,
    );
    cut("#66efda", 299, 451, 328, 423, 358, 451, 328, 478);
  });
  panel(map, 0, 1.06, 0.114, 3.01, 1.73);
  box("#ffcf7e", 0, 1.97, 0.124, 2.91, 0.037, 0.062);
  haze("#ffa63d", 0, 1.92, 0.17, 3.32, 0.51, 0.46, true);
}

export function club({ box, tube, ball, line }: Shapes, c: string) {
  const seam = shade(c, 0.52),
    lit = shade(c, 1.3);
  for (const side of [-1, 1]) {
    for (const z of [-0.58, 0.58])
      tube("#3c2328", side * 0.685, 0.116, z, 0.09, 0.23, 0.07);
    box(seam, 0.753 * side, 0.818, -0.011, 0.399, 1.11, 1.577, 0.17);
    tube(c, 0.733 * side, 1.219, 0.04, 0.232, 1.653, 0.232, 0, right);
    ball(lit, 0.733 * side, 1.219, 0.852, 0.193, 0.193, 0.037);
    for (let j = 0; j < 6; j++)
      ball(brass, 0.744 * side, 0.419 + 0.118 * j, 0.788, 0.031);
  }
  box(seam, 0, 0.411, 0.013, 1.717, 0.471, 1.497, 0.156);
  box(c, 0, 1.246, -0.608, 1.717, 1.752, 0.513, 0.248, 0, 0, -0.07);
  for (let j = 0; j < 3; j++)
    for (let k = -1; k <= 1; k++)
      box(c, k * 0.409, 1.1 + j * 0.327, -0.375, 0.493, 0.441, 0.266, 0.128);
  for (let j = 0; j < 2; j++)
    for (const side of [-1, 1])
      ball(brass, side * 0.201, 1.26 + j * 0.329, -0.237, 0.042);
  box(lit, 0, 0.752, 0.211, 1.235, 0.344, 1.265, 0.154);
  line(
    seam,
    0.017,
    [-0.48, 0.759, 0.845],
    [0, 0.752, 0.858],
    [0.48, 0.759, 0.845],
  );
  box(
    "#28404a",
    0.335,
    1.209,
    0.111,
    0.612,
    0.602,
    0.231,
    0.097,
    -0.25,
    0,
    -0.16,
  );
  box(brass, 0.335, 1.21, 0.238, 0.177, 0.177, 0.024, 0.014, 0.785);
}

export const cabinet =
  (nova: boolean) =>
  ({ box, ball, tube, panel, haze }: Shapes, c: string) => {
    const neon = nova ? "#ff699e" : "#54f6de",
      accent = nova ? "#ffbc43" : "#73aaff";
    box(iron, 0, 0.061, 0, 1.083, 0.122, 1.048, 0.034);
    box(c, 0, 0.584, 0, 1.066, 1.034, 0.976, 0.039);
    box(iron, 0, 0.589, 0.478, 0.917, 0.896, 0.048);
    box("#100f23", 0, 1.558, -0.16, 1.047, 1.521, 0.675, 0.042);
    for (const side of [-1, 1]) {
      box(c, 0.512 * side, 1.601, -0.103, 0.096, 1.48, 0.811, 0.033);
      box(neon, 0.516 * side, 1.624, 0.298, 0.046, 1.154, 0.031);
      for (let j = 0; j < 3; j++)
        box(
          j === 1 ? accent : neon,
          0.562 * side,
          0.781 + 0.155 * j,
          -0.031,
          0.018,
          0.05,
          0.82,
          0,
          0,
          0,
          -0.51,
        );
    }
    box(iron, 0, 2.196, -0.012, 1.12, 0.425, 1.036, 0.043);
    box(iron, 0, 1.072, 0.321, 1.118, 0.193, 0.476, 0.038);
    box(neon, 0, 1.045, 0.56, 1.069, 0.024, 0.01);
    tube(steel, -0.283, 1.226, 0.442, 0.027, 0.178);
    ball("#fe5743", -0.283, 1.33, 0.442, 0.081);
    for (let i = 0; i < 3; i++)
      tube(
        [accent, neon, "#f44653"][i],
        0.093 + i * 0.139,
        1.186,
        0.421,
        0.051,
        0.052,
      );
    for (const x of [-0.089, 0.089]) {
      box(c, x, 0.693, 0.52, 0.149, 0.241, 0.039, 0.018);
      box("#ffc857", x, 0.742, 0.546, 0.082, 0.033, 0.012);
    }
    const marquee = texture(384, 112, (g) => {
      g.fillStyle = "#171326";
      g.fillRect(0, 0, 384, 112);
      g.textAlign = "center";
      g.font = "italic 900 98px sans-serif";
      g.shadowColor = neon;
      g.shadowBlur = 17;
      g.fillStyle = neon;
      g.fillText(nova ? "NOVA" : "RUNE", 192, 93, 337);
    });
    panel(marquee, 0, 2.194, 0.514, 1.012, 0.319);
    const display = texture(320, 272, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 265);
      grad.addColorStop(0, "#111435");
      grad.addColorStop(1, nova ? "#972869" : "#0e646b");
      g.fillStyle = grad;
      g.fillRect(0, 0, 320, 272);
      const random = rng(38);
      g.fillStyle = accent;
      for (let k = 0; k < 39; k++)
        g.fillRect(
          Math.floor(random() * 32) * 10,
          Math.floor(random() * 26) * 10,
          4,
          4,
        );
      g.shadowColor = neon;
      g.shadowBlur = 14;
      const sprite = nova
        ? [
            "00000100000",
            "00001110000",
            "00001210000",
            "01011211010",
            "01122222110",
            "11111111111",
            "11022022011",
            "00002020000",
          ]
        : [
            "00011111000",
            "00122222100",
            "01221111210",
            "12213333121",
            "01113331110",
            "00113131100",
            "00011111000",
            "00001110000",
            "00000100000",
          ];
      sprite.forEach((row, y) =>
        [...row].forEach((i, x) => {
          if (i !== "0") {
            g.fillStyle = ["", neon, accent, "#fffded"][+i];
            g.fillRect(72 + x * 16, 34 + y * 16, 16, 16);
          }
        }),
      );
      g.fillStyle = "#fffad1";
      g.font = "bold 40px monospace";
      g.textAlign = "center";
      g.fillText("PLAY", 160, 236);
      g.fillStyle = "#11132e44";
      for (let y = 0; y < 272; y += 6) g.fillRect(0, y, 320, 2);
    });
    panel(display, 0, 1.612, 0.189, 0.881, 0.725);
    const bloom = texture(64, 64, (g) => {
      const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      glow.addColorStop(0, neon + "96");
      glow.addColorStop(1, neon + "00");
      g.fillStyle = glow;
      g.fillRect(0, 0, 64, 64);
    });
    panel(bloom, 0, 0.042, 0.61, 1.66, 1.45, -right).material.blending =
      AdditiveBlending;
    haze(neon, 0, 1.2, 0.575, 0.93, 0.38, 0.25, true);
  };
