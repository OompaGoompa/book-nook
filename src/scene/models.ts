import {
  builder,
  dark,
  gold,
  green,
  landscape,
  linen,
  oak,
  rng,
  shade,
  texture,
  type Shapes,
} from "./shapes";
import { pets, type Species } from "../companions";
import { flames } from "./Embers";
import { drawPet } from "./companion";
import type { Item } from "../model";
import { shelf } from "./shelf";
import * as T from "three";
const half = Math.PI / 2;
type Draw = (b: Shapes, c: string) => void;
function legs({ tube }: Shapes, w: number, h: number, d: number) {
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      tube(dark, w * i, h / 2, d * j, 0.066, h, 0.043, i * 0.08);
}
const chair: Draw = (b, c) => {
  const { box, ball, line } = b;
  legs(b, 0.57, 0.28, 0.53);
  box(shade(c, 0.75), 0, 0.37, 0, 1.55, 0.39, 1.46, 0.134);
  box(c, 0, 1.07, -0.57, 1.59, 1.72, 0.44, 0.22, 0, 0, -0.13);
  box(shade(c, 1.07), 0, 1.25, -0.34, 1.19, 1.27, 0.37, 0.175, 0, 0, -0.13);
  for (const i of [-1, 1]) {
    box(c, 0.713 * i, 0.665, 0.05, 0.343, 0.847, 1.54, 0.166);
    box(shade(c, 1.1), 0.713 * i, 1.01, 0.07, 0.37, 0.267, 1.53, 0.13);
    for (let j = 0; j < 3; j++)
      ball("#c58a49", 0.71 * i, 0.53 + j * 0.18, 0.825, 0.032);
    ball(shade(c, 0.7), 0.26 * i, 1.53, -0.181, 0.047);
  }
  box(shade(c, 1.22), 0, 0.66, 0.233, 1.17, 0.37, 1.19, 0.175);
  line(
    shade(c, 1.55),
    0.013,
    [-0.52, 0.643, 0.788],
    [0, 0.643, 0.83],
    [0.52, 0.643, 0.788],
  );
  box(
    "#426757",
    -0.15,
    1.155,
    0.17,
    0.8,
    0.74,
    0.369,
    0.173,
    0.19,
    0.08,
    -0.32,
  );
  for (let j = 0; j < 5; j++)
    line(
      "#92a77a",
      0.014,
      [-0.43 + 0.109 * j, 0.95, 0.436],
      [-0.445 + 0.11 * j, 1.15, 0.379],
      [-0.47 + 0.11 * j, 1.32, 0.308],
    );
  for (let j = 0; j < 13; j++)
    line(
      j % 3 ? "#d98c59" : "#ffe4ad",
      0.036,
      [0.668 + j * 0.02, 1.1, 0.63 - j * 0.033],
      [0.832, 1.14, 0.63 - j * 0.033],
      [0.939, 0.952, 0.635 - j * 0.033],
      [0.932, 0.435 + 0.04 * Math.cos(j), 0.642 - j * 0.033],
    );
};
function sofa(count: number): Draw {
  return (b, c) => {
    const { box, ball, line } = b;
    const width = count * 0.9 + 0.48;
    legs(b, width / 2 - 0.23, 0.24, 0.47);
    box(shade(c, 0.69), 0, 0.33, 0, width, 0.32, 1.33, 0.11);
    box(c, 0, 0.88, -0.51, width, 1.28, 0.38, 0.18);
    for (let j = 0; j < count; j++) {
      const x = (j - (count - 1) / 2) * 0.9;
      box(shade(c, 1.17), x, 0.56, 0.16, 0.91, 0.32, 1.12, 0.14);
      box(c, x, 1.08, -0.285, 0.91, 0.95, 0.39, 0.16, 0, 0, -0.14);
      for (const d of [-1, 1])
        ball(shade(c, 0.6), x + 0.19 * d, 1.16, -0.096, 0.032);
      line(
        shade(c, 1.5),
        0.012,
        [x - 0.38, 0.57, 0.71],
        [x, 0.57, 0.72],
        [x + 0.38, 0.57, 0.71],
      );
    }
    for (const d of [-1, 1]) {
      const x = d * (width / 2 - 0.14);
      box(c, x, 0.7, 0, 0.32, 0.8, 1.44, 0.145);
      box(shade(c, 1.17), x, 1.025, 0, 0.33, 0.2, 1.42, 0.1);
      const p = d * (width / 2 - 0.57);
      box(
        d === 1 ? "#f3d397" : "#436c60",
        p,
        0.997,
        0.085,
        0.6,
        0.6,
        0.266,
        0.127,
        -d * 0.23,
        0,
        -0.19,
      );
      ball(d === 1 ? "#c89062" : "#abb98c", p, 1, 0.226, 0.045);
    }
  };
}
const blossom: Draw = ({ tube, hoop, line, ball }, c) => {
  tube(c, 0, 0.26, 0, 0.31, 0.52, 0.225);
  hoop(shade(c, 1.25), 0, 0.489, 0, 0.31, 0.033, half);
  tube(dark, 0, 0.51, 0, 0.286, 0.02);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = Math.sin(a) * 0.31,
      z = Math.cos(a) * 0.31,
      h = 1.55 - (i % 4) * 0.146;
    line("#40572f", 0.016, [0, 0.46, 0], [x * 0.65, 0.71, z * 0.65], [x, h, z]);
    ball(
      i % 2 ? "#70914a" : "#3d6949",
      x * 0.85,
      0.77 + (i % 3) * 0.08,
      z * 0.85,
      0.087,
      0.249,
      0.065,
      -Math.sin(a) * 0.94,
      0,
      Math.cos(a) * 0.94,
    );
    for (let j = 0; j < 6; j++)
      ball(
        i % 3 ? "#fcead2" : "#ffab99",
        x + Math.sin(j * 1.047) * 0.077,
        h + Math.cos(j * 1.047) * 0.077,
        z,
        0.065,
        0.066,
        0.046,
      );
    ball("#efa22d", x, h, z + 0.048, 0.052);
  }
};
const palm: Draw = ({ tube, hoop, line, ball }, c) => {
  tube(c, 0, 0.308, 0, 0.36, 0.616, 0.252);
  for (const y of [0.48, 0.54, 0.604])
    hoop(shade(c, 1.38), 0, y, 0, 0.25 + y * 0.18, 0.018, half);
  tube(dark, 0, 0.61, 0, 0.32, 0.024);
  for (let j = 0; j < 3; j++) {
    const h = 2.03 - j * 0.43,
      x = [0.08, -0.21, 0.23][j],
      z = j === 2 ? 0.16 : -0.08;
    line("#785235", 0.046, [0, 0.5, 0], [x * 0.62, 1, z], [x, h, z]);
    for (let k = 0; k < 8; k++) {
      const a = k * 2.4 + j,
        rad = 0.17 + 0.07 * (k % 2);
      ball(
        ["#446f42", "#6b913b", "#2d5d44"][k % 3],
        x + Math.sin(a) * rad,
        h + 0.04 + (k % 3) * 0.095,
        z + Math.cos(a) * rad,
        0.106,
        0.319,
        0.057,
        -0.99,
        half - a,
        0,
      );
    }
  }
};
const table: Draw = (b, c) => {
  const { tube, hoop } = b;
  tube(dark, 0, 0.43, 0, 0.088, 0.79, 0.137);
  tube(c, 0, 0.082, 0, 0.36, 0.132, 0.45);
  tube(c, 0, 0.155, 0, 0.25, 0.061, 0.31);
  tube(c, 0, 0.802, 0, 0.66, 0.128);
  hoop(shade(c, 1.35), 0, 0.85, 0, 0.651, 0.019, half);
};
const rug: Draw = ({ panel, box }, c) => {
  const map = texture(1024, 720, (g) => {
    const rand = rng();
    g.fillStyle = c;
    g.fillRect(0, 0, 1024, 720);
    const cream = "#f3c186",
      blue = "#375e55";
    for (const [i, w] of [
      [9, 4],
      [23, 9],
      [38, 3],
      [85, 4],
      [97, 8],
      [109, 3],
    ]) {
      g.strokeStyle = i === 23 || i === 97 ? blue : cream;
      g.lineWidth = w;
      g.strokeRect(i, i, 1024 - 2 * i, 720 - 2 * i);
    }
    function flower(x: number, y: number, r: number, col: string) {
      g.save();
      g.translate(x, y);
      g.fillStyle = col;
      for (let j = 0; j < 8; j++) {
        g.rotate(Math.PI / 4);
        g.beginPath();
        g.ellipse(0, r * 0.65, r * 0.16, r * 0.42, 0, 0, 7);
        g.fill();
      }
      g.fillStyle = "#d9884a";
      g.beginPath();
      g.arc(0, 0, r * 0.24, 0, 7);
      g.fill();
      g.restore();
    }
    for (let i = 0; i < 18; i++)
      for (const y of [61, 659]) flower(63 + 53 * i, y, 19, cream);
    for (let i = 0; i < 10; i++)
      for (const x of [61, 963]) flower(x, 114 + 54 * i, 19, cream);
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 7; j++)
        flower(
          152 + i * 72,
          151 + j * 69,
          j % 2 === i % 2 ? 27 : 13,
          (i + j) % 2 ? blue : cream,
        );
    for (let j = 0; j < 5; j++) {
      g.fillStyle = [cream, blue, cream, c, blue][j];
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          r = (1 - 0.154 * j) * (i % 2 ? 0.68 : 1);
        g.lineTo(512 + 315 * r * Math.cos(a), 360 + 226 * r * Math.sin(a));
      }
      g.closePath();
      g.fill();
    }
    flower(512, 360, 76, cream);
    for (let j = 0; j < 52000; j++) {
      g.fillStyle = rand() > 0.5 ? "#ffe6ad22" : "#421c0f26";
      g.fillRect(rand() * 1024, rand() * 720, 3, 2);
    }
  });
  box(shade(c, 0.65), 0, 0.021, 0, 4.44, 0.033, 3.08, 0.012);
  const surface = panel(map, 0, 0.041, 0, 4.44, 3.08, -half);
  surface.material.dispose();
  const rug = new T.MeshStandardMaterial({ map, roughness: 1 });
  (surface as T.Mesh).material = rug;
  surface.receiveShadow = true;
  for (let j = -1; j <= 1; j += 2)
    for (let i = 0; i < 75; i++)
      box("#edcf9c", j * 2.266, 0.022, i * 0.04 - 1.48, 0.12, 0.017, 0.024);
};
const lamp: Draw = ({ tube, ball, hoop, haze }, c) => {
  tube(dark, 0, 0.06, 0, 0.322, 0.12, 0.393);
  tube(gold, 0, 0.138, 0, 0.209, 0.072, 0.29);
  tube(dark, 0, 1.37, 0, 0.042, 2.55);
  for (const y of [0.25, 2.27]) ball(gold, 0, y, 0, 0.092, 0.13, 0.092);
  tube(c, 0, 2.624, 0, 0.324, 0.627, 0.577, 0, 0, 52);

  for (let j = 0; j < 44; j++) {
    const a = (j * Math.PI) / 22;
    tube(
      shade(c, j % 2 ? 1.3 : 0.8),
      0.45 * Math.sin(a),
      2.624,
      0.45 * Math.cos(a),
      0.016,
      0.644,
      0.016,
      0.372 * Math.sin(a),
      -0.372 * Math.cos(a),
      6,
    );
  }
  hoop(gold, 0, 2.929, 0, 0.331, 0.022, half);
  hoop(gold, 0, 2.31, 0, 0.569, 0.022, half);
  ball("#fff2a8", 0, 2.393, 0, 0.17);
  ball(gold, 0, 3.004, 0, 0.064);
  haze("#ffbc39", 0, 2.52, -0.32, 2.5, 2.6, 0.4, true);
};
const plant: Draw = ({ tube, hoop, group }, c) => {
  const foliage = builder();
  const { line, add } = foliage;
  tube(c, 0, 0.279, 0, 0.364, 0.546, 0.25);
  tube(shade(c, 1.27), 0, 0.512, 0, 0.386, 0.122);
  hoop(shade(c, 1.48), 0, 0.336, 0, 0.32, 0.018, half);
  tube(dark, 0, 0.576, 0, 0.344, 0.021);
  const rand = rng(9);
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      l = 0.16 + rand() * 0.51,
      h = 1.02 + rand() * 0.887 - l * 0.23,
      x = l * Math.cos(a),
      z = l * Math.sin(a);
    line(
      "#47672b",
      0.014,
      [0, 0.56, 0],
      [x * 0.51, h - 0.2, z * 0.51],
      [x, h, z],
    );
    const leaf = ["#315932", "#738e37", "#4e802e", "#93a338"][i % 4];
    // Fold each leaf around a curved midrib. Give both faces a surface
    // so the foliage stays readable from either side of the room.
    const point = (t: number, side: number): [number, number, number] => {
      const across = Math.sin(t * Math.PI) ** 0.78 * 0.14 * side;
      const reach = l * (0.53 + 0.95 * t) + 0.05 * Math.sin(t * Math.PI);
      return [
        reach * Math.cos(a) - Math.sin(a) * across,
        h -
          0.224 +
          (0.75 - l * 0.65) * t +
          0.15 * Math.sin(t * Math.PI) +
          Math.abs(across) * 0.35,
        reach * Math.sin(a) + Math.cos(a) * across,
      ];
    };
    for (const side of [-1, 1]) {
      const points: number[] = [],
        indices: number[] = [];
      for (let j = 0; j <= 12; j++) {
        points.push(...point(j / 12, 0), ...point(j / 12, side));
        if (j === 12) break;
        const u = j * 2;
        indices.push(u, u + 1, u + 2, u + 1, u + 3, u + 2);
      }
      for (const back of [false, true]) {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        geo.setIndex(back ? [...indices].reverse() : indices);
        geo.computeVertexNormals();
        add(geo, side === 1 ? leaf : shade(leaf, 1.28), 0, 0, 0);
      }
    }
    line(
      shade(leaf, 1.8),
      0.006,
      ...[0, 0.25, 0.5, 0.75, 1].map((t) => point(t, 0)),
    );
  }
  const leaves = foliage.finish();
  leaves.position.y = -0.56;
  const stem = new T.Group();
  stem.name = "leaves";
  stem.position.y = 0.56;
  stem.add(leaves);
  group.add(stem);
};
const ivy: Draw = ({ ball, tube, line }, c) => {
  tube(c, 0, 0.2, 0, 0.264, 0.4, 0.18);
  for (let j = 0; j < 7; j++) {
    const x = Math.sin(j * 2.35) * 0.366,
      z = Math.cos(j * 2.35) * 0.305;
    line(green, 0.018, [0, 0.3, 0], [x * 0.66, 0.49, z * 0.6], [x, 0.36, z]);
    for (let i = 0; i < 5; i++)
      ball(
        ["#5c8e35", "#8fa642", "#336739"][(i + j) % 3],
        (x * i) / 5,
        0.47 + 0.076 * Math.sin(i),
        (z * i) / 5,
        0.147,
        0.084,
        0.096,
        i,
      );
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 9 + j * 3; i++)
      ball(
        i % 2 ? "#406227" : "#799637",
        -0.226 + j * 0.2 + Math.sin(i * 2) * 0.06,
        0.417 - 0.088 * i,
        0.294 + Math.min(0.136, i * 0.044),
        0.079,
        0.11,
        0.053,
        i % 2 ? 0.61 : -0.63,
      );
};
const frame: Draw = ({ box, panel }, c) => {
  box(c, 0, 0.75, 0, 1.236, 1.5, 0.115, 0.025);
  box(linen, 0, 0.75, 0.059, 1.116, 1.38, 0.018);
  panel(landscape(), 0, 0.75, 0.072, 0.931, 1.17);
};
const clock: Draw = ({ tube, box, ball }, c) => {
  tube(c, 0, 0.5, 0, 0.506, 0.15, 0.506, 0, half);
  tube("#ffe8b6", 0, 0.5, 0.078, 0.434, 0.02, 0.434, 0, half);
  for (let j = 0; j < 12; j++)
    box(
      dark,
      0.369 * Math.sin((j * Math.PI) / 6),
      0.5 + 0.369 * Math.cos((j * Math.PI) / 6),
      0.098,
      0.019,
      0.055,
      0.015,
      0,
      (-j * Math.PI) / 6,
    );
  box(dark, 0.1, 0.6, 0.111, 0.026, 0.312, 0.02, 0, -0.78);
  box(dark, -0.075, 0.545, 0.115, 0.034, 0.215, 0.018, 0, 1);
  ball(gold, 0, 0.5, 0.146, 0.044);
};
const globe: Draw = ({ ball, hoop, tube }, c) => {
  tube(dark, 0, 0.05, 0, 0.21, 0.09, 0.26);
  tube(gold, 0, 0.147, 0, 0.055, 0.138);
  hoop(gold, 0, 0.626, 0, 0.447, 0.024);
  ball(c, 0, 0.626, 0, 0.38);
  for (let j = -2; j <= 2; j++)
    hoop(
      "#d9b979",
      0,
      0.626 + 0.13 * j,
      0,
      Math.sqrt(0.38 ** 2 - (j * 0.13) ** 2),
      0.005,
      half,
    );
  for (let i = 0; i < 5; i++) hoop(gold, 0, 0.626, 0, 0.38, 0.005, 0, i * 0.63);
  for (let j = 0; j < 8; j++)
    ball(
      "#b8a568",
      Math.sin(j * 1.6) * 0.31,
      0.626 + 0.171 * Math.cos(j * 4),
      0.295 * Math.cos(j * 1.6),
      0.123,
      0.133,
      0.099,
      j * 0.55,
    );
};
const lights: Draw = ({ line, ball, haze }) => {
  for (let j = 0; j < 2; j++) {
    const x = -3.6 + j * 3.6;
    line(dark, 0.014, [x, 0.53, 0], [x + 1.8, 0.02, 0.046], [x + 3.6, 0.53, 0]);
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10,
        y = 0.02 + 2.04 * (u - 0.5) ** 2;
      ball("#fff0a0", x + u * 3.6, y - 0.05, 0.06, 0.058, 0.076, 0.058);
      haze("#ffcf48", x + u * 3.6, y - 0.05, 0.092, 0.47, 0.47, 0.81, true);
    }
  }
};
const fireplace: Draw = ({ box, group, haze }, c) => {
  box("#48251a", 0, 0.72, 0, 2.34, 1.432, 0.58);
  for (const s of [-1, 1])
    box(c, s * 0.987, 0.7, 0.18, 0.42, 1.403, 0.47, 0.04);
  for (const y of [0.112, 1.448])
    box(c, 0, y, 0.131, 2.683, 0.211, 0.932, 0.044);
  group.add(flames());
  haze("#ff7628", 0, 0.65, 0.367, 1.64, 1.28, 0.67, true);
  for (const d of [-1, 1])
    box("#522c24", d * 0.21, 0.35, 0.41, 0.85, 0.1, 0.13, 0.045, d * 0.22);
  box(dark, 0, 0.303, 0.407, 1.31, 0.133, 0.103, 0.033);
};
interface Spec {
  title: string;
  w: number;
  d: number;
  h: number;
  color: string;
  draw: Draw;
  surface?: boolean;
  wall?: boolean;
  small?: boolean;
  minutes?: number;
}
export const registry: Record<string, Spec> = {
  ...Object.fromEntries(
    ["Bookcase", "Crowned bookcase", "Open ledge shelf"].map((title, i) => [
      ["shelf", "arch", "ladder"][i],
      {
        title,
        w: 4.35,
        h: 3.9,
        d: 0.72,
        draw: () => {},
        color: [oak, dark, "#d8b478"][i],
        surface: true,
      },
    ]),
  ),
  sofa: {
    title: "Sofa",
    w: 3.21,
    h: 1.6,
    d: 1.45,
    color: "#477468",
    draw: sofa(3),
  },
  loveseat: {
    title: "Loveseat",
    w: 2.31,
    h: 1.6,
    d: 1.45,
    color: "#b46460",
    draw: sofa(2),
  },
  palm: {
    title: "Parlor palm",
    w: 1.08,
    h: 2.56,
    d: 1.04,
    color: "#c48755",
    draw: palm,
    small: true,
  },
  flowers: {
    title: "Daisies",
    w: 0.88,
    h: 1.7,
    d: 0.88,
    color: "#648b96",
    draw: blossom,
    small: true,
  },
  chair: {
    title: "Armchair",
    w: 1.75,
    h: 1.94,
    d: 1.66,
    color: "#de8e2f",
    draw: chair,
  },
  rug: {
    title: "Woven rug",
    w: 4.44,
    h: 0.04,
    d: 3.08,
    color: "#a84632",
    draw: rug,
  },
  table: {
    title: "Tea table",
    w: 1.32,
    h: 0.87,
    d: 1.32,
    color: oak,
    draw: table,
    surface: true,
  },
  desk: {
    title: "Writing desk",
    w: 2.35,
    h: 1.14,
    d: 1.12,
    color: dark,
    surface: true,
    draw: (b, c) => {
      legs(b, 0.966, 1.02, 0.406);
      b.box(c, 0, 1.06, 0, 2.35, 0.16, 1.12, 0.042);
      b.box(c, 0, 0.87, 0, 2.15, 0.241, 0.96);
      for (const i of [-1, 1]) b.ball(gold, i * 0.64, 0.867, 0.5, 0.045);
    },
  },
  lamp: {
    title: "Floor lamp",
    w: 0.89,
    h: 3.07,
    d: 0.89,
    color: "#ffd078",
    draw: lamp,
  },
  plant: {
    title: "Houseplant",
    w: 0.859,
    h: 1.96,
    d: 0.859,
    color: "#bc643c",
    draw: plant,
    small: true,
  },
  ivy: {
    title: "Trailing ivy",
    w: 0.59,
    h: 0.59,
    d: 0.52,
    color: linen,
    draw: ivy,
    small: true,
  },
  frame: {
    title: "Mountain print",
    w: 1.24,
    h: 1.5,
    d: 0.15,
    color: dark,
    draw: frame,
    wall: true,
  },
  clock: {
    title: "Clock",
    w: 1.01,
    h: 1.01,
    d: 0.16,
    color: dark,
    draw: clock,
    wall: true,
  },
  lights: {
    title: "String lights",
    w: 7.2,
    h: 0.61,
    d: 0.12,
    color: gold,
    draw: lights,
    wall: true,
  },
  ...Object.fromEntries(
    (Object.keys(pets) as Species[]).map((kind) => [
      kind,
      {
        title: pets[kind].label,
        w: 1.34,
        d: 1.05,
        h: pets[kind].height,
        color: pets[kind].color,
        draw: (b: Shapes, c: string) => drawPet(b, c, kind),
        small: true,
      },
    ]),
  ),
  globe: {
    title: "Globe",
    w: 0.96,
    h: 1.08,
    d: 0.8,
    color: "#388787",
    draw: globe,
    small: true,
  },
  lantern: {
    title: "Moon lantern",
    minutes: 15,
    w: 0.7,
    d: 0.4,
    h: 0.91,
    color: "#38655f",
    small: true,
    draw: ({ tube, ball, hoop, haze }, c) => {
      tube(c, 0, 0.055, 0, 0.18, 0.11, 0.2);
      tube(gold, 0, 0.123, 0, 0.15, 0.034);
      hoop(c, 0, 0.465, 0, 0.315, 0.035);
      hoop(gold, 0, 0.467, 0, 0.284, 0.01);
      tube(gold, 0, 0.759, 0, 0.04, 0.1);
      hoop(gold, 0, 0.84, 0, 0.055, 0.014);
      for (let i = 0; i < 18; i++) {
        const a = 1.04 + i * 0.253;
        const r = 0.018 + Math.sin(i * 0.185) * 0.047;
        ball(
          "#ffda83",
          Math.cos(a) * 0.155,
          0.465 + Math.sin(a) * 0.155,
          0,
          r,
          r,
          r,
        );
      }
      ball("#fff3bd", 0.101, 0.47, 0.02, 0.057, 0.057, 0.057);
      haze("#ffb740", 0, 0.469, 0.06, 0.89, 0.89, 0.55, true);
    },
  },
  hourglass: {
    title: "Golden hourglass",
    minutes: 60,
    w: 0.52,
    d: 0.52,
    h: 0.84,
    color: "#813c2b",
    small: true,
    draw: ({ tube, ball }, c) => {
      for (const y of [0.05, 0.785]) {
        tube(c, 0, y, 0, 0.248, 0.086);
        tube(gold, 0, y, 0, 0.253, 0.018);
      }
      for (const x of [-0.18, 0.18])
        for (const z of [-0.1, 0.1]) tube(gold, x, 0.421, z, 0.018, 0.68);
      tube("#eebc61", 0, 0.255, 0, 0.018, 0.323, 0.155);
      tube("#fff0be", 0, 0.575, 0, 0.155, 0.32, 0.018);
      ball(gold, 0, 0.417, 0, 0.046, 0.047, 0.046);
    },
  },
  candle: {
    title: "Candle",
    w: 0.266,
    h: 0.527,
    d: 0.266,
    color: linen,
    small: true,
    draw: ({ tube, group, haze }, c) => {
      tube(c, 0, 0.19, 0, 0.13, 0.38);
      group.add(flames(true));
      haze("#ffac2b", 0, 0.467, 0.049, 0.76, 0.76, 0.74, true);
    },
  },
  mug: {
    title: "Tea mug",
    w: 0.419,
    h: 0.352,
    d: 0.35,
    color: "#eee0b5",
    small: true,
    draw: ({ tube, hoop }, c) => {
      tube(c, 0, 0.162, 0, 0.171, 0.322, 0.132);
      tube(dark, 0, 0.326, 0, 0.143, 0.012);
      hoop(c, 0.16, 0.187, 0, 0.094, 0.024);
    },
  },
  ends: {
    title: "Bookends",
    w: 0.52,
    h: 0.34,
    d: 0.32,
    color: gold,
    small: true,
    draw: ({ box, ball }, c) => {
      for (const i of [-1, 1]) {
        box(c, i * 0.153, 0.024, 0, 0.234, 0.047, 0.29);
        box(c, i * 0.242, 0.164, 0, 0.053, 0.31, 0.29);
        ball(c, i * 0.244, 0.332, 0, 0.055);
      }
    },
  },
  fire: {
    title: "Fireplace",
    w: 2.69,
    h: 1.56,
    d: 1.17,
    color: "#caa382",
    draw: fireplace,
    surface: true,
  },
};
export function model(i: Item) {
  const spec = registry[i.kind];
  if (["shelf", "arch", "ladder"].includes(i.kind)) return shelf(i);
  const b = builder(
    ["chair", "sofa", "loveseat"].includes(i.kind)
      ? "cloth"
      : ["table", "desk", "fire", "frame", "clock"].includes(i.kind)
        ? "wood"
        : "plain",
  );
  if (!spec) return b.finish();
  if (Object.hasOwn(pets, i.kind))
    drawPet(b, i.color, i.kind as Species, i.wearable);
  else spec.draw(b, i.color);
  if (i.kind === "lamp") {
    const shadeMesh = new T.Mesh(
      new T.CylinderGeometry(0.329, 0.581, 0.59, 48, 1, true),
      new T.MeshBasicMaterial({
        color: i.color,
        transparent: true,
        opacity: 0.56,
      }),
    );
    shadeMesh.position.y = 2.624;
    b.group.add(shadeMesh);
  }
  if (i.kind === "lights") {
    const bulbs = new T.InstancedMesh(
      new T.SphereGeometry(0.053, 12, 8),
      new T.MeshBasicMaterial({ color: "#fff6bf" }),
      20,
    );
    for (let k = 0; k < 20; k++) {
      const t = ((k % 10) + 0.5) / 10;
      bulbs.setMatrixAt(
        k,
        new T.Matrix4().makeTranslation(
          -3.6 + (k + 0.5) * 0.36,
          2.04 * (t - 0.5) ** 2 - 0.03,
          0.081,
        ),
      );
    }
    b.group.add(bulbs);
  }
  if (!spec.wall && i.kind !== "rug") {
    b.haze("#321704", 0, 0.048, 0, spec.w * 1.56, spec.d * 1.52, 0.65);
    b.haze("#401b08", 0, 0.049, 0, spec.w * 1.04, spec.d * 1.07, 0.58);
  }
  return b.finish();
}
