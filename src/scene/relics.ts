import { ExtrudeGeometry, Shape } from "three";
import type { Shapes } from "./shapes";
import type { Item } from "../model";
export type Rack = NonNullable<Item["rack"]>;
export const initialRack: Rack = [
  { design: 0, finish: 0 },
  { design: 1, finish: 1 },
  { design: 2, finish: 2 },
];
export const designs = [
  "Ember rifle",
  "Twin fangs",
  "Tidebreaker",
  "Iron crescent",
  "Moon spear",
  "Sun king",
  "Dusk revolver",
  "Star blaster",
  "Brass coach",
  "Comet blade",
];
export const minutes = [0, 0, 0, 0, 15, 60, 0, 0, 0, 0];
export const finishes = [
  ["Amber", "#ffa439", "#f2b453", "#9e4121", "#adc6d9"],
  ["Orchid", "#ef8df9", "#d7c9fb", "#723f84", "#bbbde5"],
  ["Jade", "#3ffad3", "#ffd678", "#196266", "#c6edfb"],
  ["Frost", "#83c7ff", "#d9ecff", "#30437d", "#99b5e7"],
];
// Display and inspection share the same beveled models, merged into the case in the room.
export function mount(
  b: Shapes,
  piece: NonNullable<Rack[number]>,
  y = 0,
  z = 0,
) {
  const { design, finish } = piece;
  const [, jewel, trim, grip, blade] = finishes[finish],
    iron = "#313049",
    ink = "#181a2e",
    edge = "#fffdf0";
  const block = (
    c: string,
    x: number,
    v: number,
    w: number,
    h: number,
    d = 0.084,
    r = 0,
  ) => b.box(c, x, y + v, z, w, h, d, 0.008, r);
  function cut(color: string, points: number[], depth = 0.075, dz = 0) {
    const shape = new Shape();
    shape.moveTo(points[0], points[1]);
    for (let k = 2; k < points.length; k += 2)
      shape.lineTo(points[k], points[k + 1]);
    shape.closePath();
    const g = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      bevelSegments: 1,
    });
    b.add(g, color, 0, y, z + dz - depth / 2);
  }
  function gem(x: number, v: number, r: number) {
    block(trim, x, v, r * 1.64, r * 1.64, 0.115, Math.PI / 4);
    b.ball(jewel, x, y + v, z, r * 0.75, r * 0.75, 0.079);
    for (const side of [-1, 1])
      b.ball(edge, x - r * 0.17, y + v + r * 0.21, z + side * 0.074, 0.009);
  }
  function wrap(x: number, w: number) {
    block(grip, x, 0, w, 0.108, 0.086);
    for (let k = 1; k < 9; k++)
      block(
        k % 2 ? iron : trim,
        x - w / 2 + (w * k) / 9,
        0,
        0.018,
        0.111,
        0.093,
        -0.24,
      );
    for (const s of [-1, 1])
      block(trim, x + w * s * 0.5, 0, 0.048, 0.143, 0.109);
  }
  if (design === 6) {
    // A pair of mirror-image pearl handled miniatures.
    for (const side of [-1, 1]) {
      const x = (v: number) => v * side;
      cut(
        grip,
        [
          x(0.85),
          0.02,
          x(1.19),
          0.1,
          x(1.35),
          -0.19,
          x(1.14),
          -0.24,
          x(1.02),
          -0.065,
          x(0.83),
          -0.08,
        ],
        0.102,
      );
      cut(
        trim,
        [x(1.09), 0.014, x(1.16), 0.04, x(1.293), -0.168, x(1.168), -0.19],
        0.11,
      );
      block(iron, x(0.597), 0.088, 1.01, 0.133, 0.105);
      block(blade, x(0.47), 0.141, 0.751, 0.044, 0.113);
      block(trim, x(0.131), 0.088, 0.081, 0.164, 0.12);
      block(iron, x(0.201), 0.179, 0.07, 0.054);
      block(trim, x(0.788), 0.074, 0.353, 0.232, 0.127);
      for (let j = -1; j <= 1; j++)
        block(iron, x(0.788), 0.077 + j * 0.067, 0.272, 0.048, 0.136);
      gem(x(1.184), -0.095, 0.052);
      gem(x(0.786), 0.074, 0.058);
    }
    return;
  }
  if (design === 7) {
    cut(
      "#535873",
      [
        -1.31, 0.16, -0.55, 0.12, -0.32, 0.21, 0.31, 0.18, 0.59, 0.08, 0.58,
        -0.04, 0.25, -0.127, -0.3, -0.096, -0.57, -0.236, -0.82, -0.213, -0.714,
        -0.048, -1.309, -0.142,
      ],
      0.094,
    );
    block(grip, -0.03, 0.048, 0.992, 0.23, 0.117);
    block(blade, 0.881, 0.038, 0.803, 0.117, 0.102);
    block(iron, 1.172, 0.035, 0.315, 0.22, 0.129);
    for (let j = 0; j < 5; j++)
      block(
        j === 4 ? trim : jewel,
        0.513 + j * 0.142,
        0.038,
        0.061,
        0.244,
        0.14,
        -0.15,
      );
    block(iron, -0.02, 0.052, 0.789, 0.134, 0.126);
    block(jewel, -0.02, 0.055, 0.725, 0.062, 0.13);
    gem(-0.051, 0.028, 0.154);
    block(trim, -1.276, 0.01, 0.059, 0.309, 0.109);
    block(jewel, 1.319, 0.038, 0.035, 0.155, 0.138);
    for (let j = 0; j < 3; j++)
      block(trim, -0.893 - j * 0.09, 0.034, 0.032, 0.127, 0.1, -0.26);
    return;
  }
  if (design === 8) {
    cut(
      grip,
      [
        -1.331, -0.195, -0.695, -0.023, -0.346, -0.075, 0.361, -0.038, 0.761,
        0.086, -0.516, 0.112, -0.876, 0.07, -1.332, 0.105,
      ],
      0.114,
    );
    block(trim, -1.293, -0.047, 0.077, 0.301, 0.12);
    block(trim, -0.262, 0.033, 0.484, 0.201, 0.12);
    block(iron, -0.262, 0.033, 0.418, 0.149, 0.128);
    for (const v of [0.047, 0.138]) {
      block(iron, 0.641, v, 1.4, 0.086, 0.123);
      block(blade, 0.641, v + 0.02, 1.394, 0.02, 0.13);
    }
    for (const x of [0.053, 0.674, 1.263])
      block(trim, x, 0.09, 0.064, 0.2, 0.133);
    gem(-0.263, 0.034, 0.09);
    for (const x of [-1.142, -1.008, -0.874])
      block(trim, x, -0.008, 0.047, 0.047, 0.145, Math.PI / 4);
    return;
  }
  if (design === 9) {
    wrap(-0.99, 0.56);
    cut(
      "#76bde4",
      [-0.68, 0.061, 0.81, 0.174, 1.36, 0.056, 0.87, -0.12, -0.66, -0.086],
    );
    cut(
      "#c8ffff",
      [-0.64, 0.025, 1.35, 0.055, 0.86, -0.12, -0.65, -0.085],
      0.083,
    );
    for (const s of [-1, 1]) {
      cut(
        trim,
        [
          -0.73,
          0,
          -0.87,
          0.22 * s,
          -0.54,
          0.176 * s,
          -0.294,
          0.216 * s,
          -0.48,
          0.046 * s,
        ],
        0.102,
      );
    }
    for (let j = 0; j < 6; j++)
      block(
        j % 2 ? jewel : grip,
        -0.32 + j * 0.204,
        0.023,
        0.064,
        0.064,
        0.099,
        Math.PI / 4,
      );
    gem(-0.64, 0, 0.124);
    gem(-1.31, 0, 0.078);
    return;
  }
  if (design === 0) {
    cut(
      grip,
      [
        -1.3, -0.176, -0.81, -0.04, -0.58, -0.076, -0.1, -0.065, 0.45, -0.018,
        0.58, 0.056, -0.51, 0.104, -0.78, 0.043, -1.32, 0.016,
      ],
    );
    block(iron, 0.416, 0.085, 1.84, 0.074);
    block(blade, 0.45, 0.105, 1.77, 0.019, 0.088);
    block(trim, 1.3, 0.085, 0.088, 0.109, 0.098);
    block(trim, -1.297, -0.083, 0.049, 0.209, 0.099, 0.12);
    block(iron, -0.338, 0.028, 0.43, 0.169, 0.109);
    block(trim, -0.338, 0.029, 0.32, 0.091, 0.114);
    block(ink, -0.34, 0.03, 0.28, 0.071, 0.12);
    for (let j = 0; j < 4; j++)
      block(trim, j * 0.098 + 0.082, 0.008, 0.031, 0.11, 0.099, -0.23);
    gem(-0.325, 0.03, 0.064);
    gem(-1.131, -0.04, 0.05);
    for (const s of [-1, 1]) block(trim, -0.324 + s * 0.13, 0.133, 0.034, 0.09);
    block(iron, -0.324, 0.181, 0.508, 0.053);
    block(trim, -0.09, 0.181, 0.071, 0.084, 0.106);
    b.ball(jewel, -0.049, y + 0.181, z, 0.019, 0.032, 0.032);
    return;
  }
  if (design === 1) {
    for (const s of [-1, 1]) {
      wrap(s * 1.041, 0.471);
      block(trim, s * 0.781, 0, 0.063, 0.332, 0.099, -s * 0.14);
      cut(blade, [
        s * 0.76,
        0.102,
        s * 0.05,
        0.076,
        s * 0.238,
        -0.063,
        s * 0.765,
        -0.104,
      ]);
      cut(
        edge,
        [
          s * 0.74,
          -0.016,
          s * 0.053,
          0.071,
          s * 0.241,
          -0.063,
          s * 0.74,
          -0.099,
        ],
        0.079,
      );
      gem(s * 0.779, 0, 0.074);
      gem(s * 1.289, 0, 0.055);
    }
    return;
  }
  if (design === 3 || design === 4) {
    block(grip, -0.164, 0, 2.205, 0.083, 0.081);
    wrap(-0.891, 0.702);
    for (let k = 0; k < 5; k++) block(trim, 0.49 + k * 0.081, 0, 0.033, 0.104);
    if (design === 3) {
      for (const s of [-1, 1]) {
        cut(blade, [
          0.795,
          0,
          0.611,
          s * 0.24,
          0.91,
          s * 0.206,
          1.178,
          s * 0.236,
          1.045,
          0,
        ]);
        cut(
          edge,
          [
            0.623,
            s * 0.232,
            0.909,
            s * 0.166,
            1.163,
            s * 0.228,
            0.91,
            s * 0.206,
          ],
          0.079,
        );
      }
    } else {
      cut(blade, [0.668, 0, 0.823, 0.158, 1.37, 0, 0.823, -0.158]);
      cut(edge, [0.699, 0, 1.366, 0, 0.831, -0.155], 0.08);
      for (const s of [-1, 1])
        cut(trim, [0.67, 0, 0.508, s * 0.208, 0.791, s * 0.081]);
    }
    gem(0.896, 0, 0.098);
    gem(-1.28, 0, 0.059);
    return;
  }
  wrap(-0.978, 0.578);
  cut(
    blade,
    [-0.64, 0.106, 0.953, 0.086, 1.35, 0, 0.953, -0.086, -0.64, -0.106],
  );
  cut(edge, [-0.64, -0.017, 1.33, 0, 0.94, -0.085, -0.64, -0.106], 0.08);
  cut(grip, [-0.63, 0.028, 0.842, 0, -0.63, -0.028], 0.09);
  for (const s of [-1, 1]) {
    cut(
      trim,
      [
        -0.736,
        0,
        -0.784,
        s * 0.193,
        -0.59,
        s * 0.234,
        -0.647,
        s * 0.152,
        -0.516,
        s * 0.041,
      ],
      0.104,
    );
    if (design === 5) {
      cut(
        trim,
        [
          -0.612,
          s * 0.103,
          -0.203,
          s * 0.234,
          -0.356,
          s * 0.111,
          -0.046,
          s * 0.156,
          -0.212,
          s * 0.069,
          -0.527,
          0,
        ],
        0.089,
      );
      for (let k = 0; k < 3; k++)
        block(
          trim,
          -0.33 + 0.131 * k,
          s * 0.036,
          0.044,
          0.044,
          0.099,
          Math.PI / 4,
        );
    }
  }
  gem(-0.632, 0, 0.102);
  gem(-1.285, 0, 0.084);
}
