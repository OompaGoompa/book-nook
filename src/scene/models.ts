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
import { door } from "./door";
import { extras, television } from "./furnishings";
import { flames } from "./Embers";
import { drawPet } from "./companion";
import type { Item } from "../model";
import { cabinet, armory, club } from "./cave";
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
  category: string;
  keywords?: string;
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
  door: {
    category: "Doorways",
    title: "Moon door",
    w: 1.66,
    h: 2.73,
    d: 0.68,
    color: "#21645c",
    draw: door,
  },
  ...extras,
  ...Object.fromEntries(
    ["Bookcase", "Crowned bookcase", "Open ledge shelf"].map((title, i) => [
      ["shelf", "arch", "ladder"][i],
      {
        title,
        category: "Shelves",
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
    keywords: "couch",
    category: "Seating",
    w: 3.21,
    h: 1.6,
    d: 1.45,
    color: "#477468",
    draw: sofa(3),
  },
  loveseat: {
    title: "Loveseat",
    category: "Seating",
    w: 2.31,
    h: 1.6,
    d: 1.45,
    color: "#b46460",
    draw: sofa(2),
  },
  palm: {
    title: "Parlor palm",
    category: "Plants",
    w: 1.08,
    h: 2.56,
    d: 1.04,
    color: "#c48755",
    draw: palm,
    small: true,
  },
  flowers: {
    title: "Daisies",
    category: "Plants",
    w: 0.88,
    h: 1.7,
    d: 0.88,
    color: "#648b96",
    draw: blossom,
    small: true,
  },
  chair: {
    title: "Armchair",
    category: "Seating",
    w: 1.75,
    h: 1.94,
    d: 1.66,
    color: "#de8e2f",
    draw: chair,
  },
  rug: {
    title: "Woven rug",
    category: "Decor",
    w: 4.44,
    h: 0.04,
    d: 3.08,
    color: "#a84632",
    draw: rug,
  },
  table: {
    title: "Tea table",
    category: "Tables",
    w: 1.32,
    h: 0.87,
    d: 1.32,
    color: oak,
    draw: table,
    surface: true,
  },
  desk: {
    title: "Writing desk",
    category: "Tables",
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
    category: "Lighting",
    w: 0.89,
    h: 3.07,
    d: 0.89,
    color: "#ffd078",
    draw: lamp,
  },
  plant: {
    title: "Houseplant",
    category: "Plants",
    w: 0.859,
    h: 1.96,
    d: 0.859,
    color: "#bc643c",
    draw: plant,
    small: true,
  },
  ivy: {
    title: "Trailing ivy",
    category: "Plants",
    w: 0.59,
    h: 0.59,
    d: 0.52,
    color: linen,
    draw: ivy,
    small: true,
  },
  frame: {
    title: "Mountain print",
    keywords: "painting art frame",
    category: "Walls",
    w: 1.24,
    h: 1.5,
    d: 0.15,
    color: dark,
    draw: frame,
    wall: true,
  },
  clock: {
    title: "Clock",
    category: "Walls",
    w: 1.01,
    h: 1.01,
    d: 0.16,
    color: dark,
    draw: clock,
    wall: true,
  },
  lights: {
    title: "String lights",
    category: "Lighting",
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
        category: "Pets",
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
    category: "Decor",
    w: 0.96,
    h: 1.08,
    d: 0.8,
    color: "#388787",
    draw: globe,
    small: true,
  },
  toadstool: {
    title: "Firecap lamp",
    minutes: 30,
    category: "Lighting",
    color: "#dc5743",
    small: true,
    w: 0.72,
    d: 0.72,
    h: 0.73,
    draw: ({ tube, ball, haze }, c) => {
      tube("#815537", 0, 0.045, 0, 0.245, 0.09, 0.27);
      ball("#ffe8ba", 0, 0.265, 0, 0.135, 0.24, 0.135);
      ball("#ffdf8b", 0, 0.435, 0, 0.313, 0.057, 0.313);
      ball(c, 0, 0.527, 0, 0.357, 0.19, 0.357);
      for (let i = 0; i < 7; i++) {
        const t = (i * Math.PI * 2) / 7;
        ball(
          "#fff1cc",
          0.263 * Math.cos(t),
          0.651,
          0.263 * Math.sin(t),
          0.048,
          0.018,
          0.048,
        );
      }
      ball("#fff1cc", 0, 0.715, 0, 0.065, 0.014, 0.065);
      haze("#ffc755", 0, 0.285, 0.16, 0.69, 0.5, 0.45, true);
    },
  },
  orrery: {
    title: "Pocket planetarium",
    minutes: 120,
    category: "Decor",
    color: "#276087",
    small: true,
    w: 1.04,
    d: 1.04,
    h: 1,
    draw: ({ tube, ball, hoop }, c) => {
      tube(c, 0, 0.065, 0, 0.246, 0.13, 0.309);
      tube(gold, 0, 0.14, 0, 0.259, 0.027);
      tube(gold, 0, 0.34, 0, 0.027, 0.4);
      ball("#ffae47", 0, 0.55, 0, 0.149);
      for (let i = 0; i < 3; i++) {
        const r = 0.234 + i * 0.105,
          a = [0.24, 0.91, 1.42][i];
        hoop(gold, 0, 0.55, 0, r, 0.012, a);
        ball(
          [c, "#dc6047", "#7abaaf"][i],
          i === 1 ? -r : r,
          0.55,
          0,
          0.057 + i * 0.007,
        );
      }
    },
  },
  trophy: {
    title: "Reader’s cup",
    minutes: 300,
    category: "Decor",
    color: "#275648",
    small: true,
    w: 0.86,
    d: 0.55,
    h: 0.94,
    draw: ({ box, tube, hoop, ball }, c) => {
      box(c, 0, 0.1, 0, 0.52, 0.2, 0.48, 0.036);
      box(gold, 0, 0.106, 0.242, 0.3, 0.096, 0.025, 0.01);
      tube(gold, 0, 0.235, 0, 0.13, 0.075, 0.22);
      tube(gold, 0, 0.365, 0, 0.06, 0.22);
      ball(gold, 0, 0.54, 0, 0.202, 0.166, 0.202);
      tube(gold, 0, 0.731, 0, 0.274, 0.331, 0.201);
      tube("#93552a", 0, 0.9, 0, 0.249, 0.013);
      hoop(gold, 0, 0.902, 0, 0.265, 0.018, Math.PI / 2);
      for (const side of [-1, 1])
        hoop(gold, side * 0.27, 0.727, 0, 0.129, 0.026);
      ball(c, 0, 0.71, 0.237, 0.075, 0.075, 0.018);
    },
  },
  bonsai: {
    title: "Cloud pine",
    minutes: 600,
    category: "Decor",
    color: "#368269",
    small: true,
    w: 1.18,
    d: 0.78,
    h: 1.16,
    draw: ({ box, ball, line }, c) => {
      box("#29465b", 0, 0.11, 0, 0.75, 0.22, 0.5, 0.055);
      box(gold, 0, 0.192, 0, 0.773, 0.029, 0.516, 0.012);
      ball("#764d31", 0, 0.211, 0, 0.34, 0.057, 0.208);
      line(
        "#734834",
        0.059,
        [0, 0.22, 0],
        [-0.11, 0.48, 0],
        [0.09, 0.73, 0],
        [0.02, 1, 0],
      );
      for (const side of [-1, 1]) {
        const h = side === 1 ? 0.7 : 0.52;
        line(
          "#734834",
          0.039,
          [0, h - 0.12, 0],
          [side * 0.17, h - 0.074, 0],
          [side * 0.35, h, 0.046],
        );
        ball(c, side * 0.35, h + 0.085, 0.05, 0.23, 0.125, 0.206);
        ball("#72a34e", side * 0.29, h + 0.15, 0.08, 0.165, 0.09, 0.169);
      }
      ball(c, 0, 0.989, 0, 0.32, 0.14, 0.244);
      ball("#72a34e", -0.06, 1.065, 0, 0.208, 0.09, 0.204);
    },
  },
  lantern: {
    title: "Moon lantern",
    category: "Lighting",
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
    category: "Decor",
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
    category: "Lighting",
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
    category: "Decor",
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
    category: "Decor",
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
  radio: {
    title: "Table radio",
    category: "Appliances",
    keywords: "vintage speaker music",
    w: 0.89,
    h: 0.6,
    d: 0.38,
    color: "#438681",
    small: true,
    draw: ({ box, ball, tube, hoop }, c) => {
      for (const x of [-0.3, 0.3])
        box(dark, x, 0.04, 0, 0.14, 0.08, 0.24, 0.03);
      box(c, 0, 0.32, 0, 0.88, 0.52, 0.32, 0.081);
      box("#e8bc82", 0, 0.32, 0.152, 0.79, 0.43, 0.053, 0.025);
      tube("#5c3c34", -0.16, 0.32, 0.18, 0.183, 0.03, 0.183, 0, half);
      for (let k = -5; k <= 5; k++)
        box(
          "#c89966",
          -0.16,
          0.32 + 0.03 * k,
          0.197,
          2 * Math.sqrt(0.177 ** 2 - (0.03 * k) ** 2),
          0.012,
          0.01,
        );
      hoop(gold, -0.16, 0.32, 0.199, 0.183, 0.013);
      box("#503430", 0.19, 0.41, 0.187, 0.27, 0.114, 0.026, 0.011);
      for (let j = 0; j < 9; j++)
        box(
          linen,
          0.09 + 0.025 * j,
          0.434,
          0.203,
          0.006,
          j % 2 ? 0.025 : 0.04,
          0.007,
        );
      box("#e1774e", 0.231, 0.41, 0.208, 0.013, 0.088, 0.01);
      for (const x of [0.106, 0.27]) {
        tube(c, x, 0.237, 0.206, 0.06, 0.059, 0.06, 0, half);
        ball(gold, x, 0.24, 0.235, 0.043, 0.043, 0.013);
      }
    },
  },
  espresso: {
    title: "Coffee maker",
    category: "Appliances",
    keywords: "espresso machine cafe kitchen",
    w: 0.66,
    h: 0.85,
    d: 0.59,
    color: "#bf6651",
    small: true,
    draw: ({ box, tube, hoop, ball }, c) => {
      box(c, 0, 0.064, 0, 0.66, 0.128, 0.59, 0.05);
      box(c, 0, 0.384, -0.177, 0.61, 0.7, 0.205, 0.077);
      box(c, 0, 0.688, 0, 0.66, 0.298, 0.59, 0.081);
      box("#43312c", 0, 0.137, 0.08, 0.53, 0.037, 0.37, 0.015);
      for (let j = -5; j <= 5; j++)
        box("#c0986a", j * 0.042, 0.158, 0.08, 0.018, 0.01, 0.34);
      tube(gold, 0, 0.508, 0.098, 0.106, 0.091);
      tube(dark, 0, 0.465, 0.096, 0.03, 0.076);
      tube(gold, 0, 0.69, 0.295, 0.091, 0.031, 0.091, 0, half);
      tube(linen, 0, 0.69, 0.315, 0.073, 0.014, 0.073, 0, half);
      box(dark, 0.012, 0.707, 0.324, 0.008, 0.058, 0.009, 0, -0.6);
      for (const x of [-0.19, 0.19])
        ball(gold, x, 0.69, 0.29, 0.046, 0.046, 0.032);
      tube(linen, 0, 0.27, 0.119, 0.132, 0.219, 0.084);
      tube("#5f311c", 0, 0.381, 0.119, 0.117, 0.004);
      hoop(linen, 0.128, 0.286, 0.119, 0.068, 0.02);
    },
  },
  player: {
    title: "Record player",
    category: "Appliances",
    keywords: "vinyl music turntable",
    w: 0.96,
    h: 0.27,
    d: 0.74,
    color: "#996143",
    small: true,
    draw: ({ box, tube, hoop }, c) => {
      box(dark, 0, 0.051, 0, 0.85, 0.102, 0.61, 0.025);
      box(c, 0, 0.126, 0, 0.96, 0.145, 0.74, 0.034);
      tube("#252331", -0.109, 0.217, 0, 0.319, 0.044);
      for (let j = 0; j < 5; j++)
        hoop("#413d47", -0.109, 0.24, 0, 0.15 + j * 0.034, 0.005, half);
      tube("#d67656", -0.109, 0.242, 0, 0.116, 0.01);
      tube(linen, -0.109, 0.251, 0, 0.026, 0.021);
      tube(gold, 0.346, 0.225, -0.217, 0.072, 0.071);
      box(linen, 0.273, 0.263, -0.015, 0.03, 0.029, 0.434, 0.01, 0, -0.34);
      box(dark, 0.192, 0.26, 0.189, 0.063, 0.05, 0.111, 0.012, 0, -0.34);
      tube(gold, 0.365, 0.235, 0.22, 0.044, 0.074);
    },
  },
  armory: {
    title: "Weapons wall",
    category: "Walls",
    keywords: "man cave guns knives rifle sword armory display",
    w: 3.34,
    h: 2.12,
    d: 0.245,
    color: "#864032",
    wall: true,
    draw: armory,
  },
  club: {
    title: "Leather chair",
    category: "Seating",
    keywords: "man cave lounge club armchair",
    w: 1.94,
    h: 2.12,
    d: 1.77,
    color: "#a54b2c",
    draw: club,
  },
  puzzle: {
    title: "Puzzle box",
    category: "Games",
    keywords: "table puzzles mixing colours colors lines jigsaw sort",
    small: true,
    w: 0.56,
    h: 0.155,
    d: 0.44,
    color: "#b85270",
    draw: ({ box, ball }, c) => {
      box("#743549", 0, 0.054, 0, 0.56, 0.106, 0.44, 0.022);
      box("#ffcb6c", 0, 0.09, 0, 0.565, 0.024, 0.445, 0.01);
      box(c, 0, 0.117, 0, 0.56, 0.044, 0.44, 0.015);
      box("#ffdc8f", 0, 0.074, 0.224, 0.094, 0.079, 0.019, 0.008);
      ball("#58ffe6", 0, 0.076, 0.239, 0.022);
      const pieces = ["#fce399", "#88f7da", "#6d548e", "#ff9492"];
      for (let k = 0; k < 12; k++)
        box(
          pieces[(k + Math.floor(k / 4)) % 4],
          ((k % 4) - 1.5) * 0.121,
          0.143,
          (Math.floor(k / 4) - 1) * 0.118,
          0.111,
          0.024,
          0.106,
          0.009,
        );
    },
  },
  arcade: {
    title: "Rune arcade",
    category: "Games",
    keywords: "man cave cabinet match",
    w: 1.12,
    h: 2.41,
    d: 1.1,
    color: "#188b92",
    draw: cabinet(false),
  },
  nova: {
    title: "Nova arcade",
    category: "Games",
    keywords: "man cave cabinet match",
    w: 1.12,
    h: 2.41,
    d: 1.1,
    color: "#963467",
    draw: cabinet(true),
  },
  fire: {
    title: "Fireplace",
    category: "Appliances",
    w: 2.69,
    h: 1.56,
    d: 1.17,
    color: "#caa382",
    draw: fireplace,
    surface: true,
  },
};
export function model(i: Item, title?: string) {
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
  else if (i.kind === "armory") armory(b, i.color, i.rack);
  else if (i.kind === "arcade" || i.kind === "nova")
    cabinet(i.kind === "nova", i.favoriteGame)(b, i.color);
  else if (i.kind === "door") door(b, i.color, title);
  else if (i.kind === "tv") television(b, i.color, i.channel);
  else
    spec.draw(b, i.kind === "lamp" && i.off ? shade(i.color, 0.52) : i.color);
  if (i.off && ["fire", "lamp", "candle"].includes(i.kind))
    for (const part of b.group.children) part.visible = false;
  if (i.kind === "lamp" && !i.off) {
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
