import * as T from "three";
import { stoneWalls } from "./cave";
import { builder, landscape, linen, shade, rng, texture } from "./shapes";
export function shell(
  wall: string,
  floor: string,
  light: string,
  paper = "Plain",
  curtains = "#fff2d6",
  scenery = "Evergreen",
) {
  const { box, tube, panel, haze, ball, finish, group } = builder("wood"),
    rand = rng();
  const wood =
    floor === "Walnut" ? "#925a41" : floor === "Birch" ? "#e6bc8f" : "#d49359";
  const trim = shade(wood, 0.65);
  if (floor === "Slate") {
    box("#222337", 0, -0.222, 0, 8.4, 0.354, 6.6, 0.08);
    box("#a56a44", 0, -0.142, 0, 8.42, 0.038, 6.62, 0.017);
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 9; i++) {
        box(
          shade("#68697d", 0.72 + rand() * 0.46),
          (i - 4) * 0.924,
          -0.065,
          (j - 3) * 0.93,
          0.918,
          0.13,
          0.924,
          0.021,
        );
      }
  } else {
    box("#673821", 0, -0.22, 0, 8.36, 0.35, 6.56, 0.085);
    box(trim, 0, -0.095, 0, 8.4, 0.15, 6.6, 0.045);
    for (let j = 0; j < 18; j++) {
      const z = -3.06 + (j + 0.5) * 0.34;
      for (let x = -4.05; x < 4.05;) {
        const w = Math.min(
          4.05 - x,
          x === -4.05 ? 0.72 + (j % 3) * 0.82 : 2.65,
        );
        box(
          shade(wood, 0.82 + rand() * 0.32),
          x + w / 2,
          -0.043,
          z,
          w - 0.006,
          0.086,
          0.337,
          0.009,
        );
        x += w;
      }
    }
  }
  if (paper === "Stone") {
    const rock = builder("plain");
    stoneWalls(rock, wall, curtains, light, scenery);
    const result = finish();
    result.add(rock.finish());
    return result;
  }
  box(wall, 0, 2.48, -3.12, 8.36, 5, 0.21, 0.025);
  box(wall, -4.1, 2.48, 0, 0.21, 5, 6.3, 0.025);
  if (paper !== "Plain") {
    for (const side of [false, true]) {
      const print = texture(side ? 768 : 1024, 448, (g) => {
        g.fillStyle = g.strokeStyle = paper === "Stars" ? "#ffe2a5" : "#fff0c8";
        g.lineWidth = 1.6;
        for (let j = 0; j < 11; j++)
          for (let k = -1; k < 16; k++) {
            g.save();
            g.translate(30 + 70 * k + (j % 2) * 35, 24 + j * 46);
            if (paper === "Stars") {
              const radius = (j + k) % 3 === 0 ? 13 : 6;
              g.beginPath();
              for (let m = 0; m < 4; m++) {
                g.lineTo(0, -radius);
                g.lineTo(1.8, -1.8);
                g.rotate(Math.PI / 2);
              }
              g.fill();
              g.beginPath();
              g.arc(24, 16, 1.7, 0, Math.PI * 2);
              g.fill();
            } else {
              g.beginPath();
              g.moveTo(0, 18);
              g.lineTo(0, -13);
              g.stroke();
              for (const dir of [-1, 1])
                for (let l = 0; l < 2; l++) {
                  g.beginPath();
                  g.ellipse(
                    dir * 6,
                    9 - 12 * l,
                    8,
                    3,
                    dir * -0.72,
                    0,
                    Math.PI * 2,
                  );
                  g.fill();
                }
              g.beginPath();
              g.ellipse(0, -14, 3, 6, 0, 0, Math.PI * 2);
              g.fill();
            }
            g.restore();
          }
      });
      const layer = panel(
        print,
        side ? -3.988 : 0,
        3.16,
        side ? 0 : -3.007,
        side ? 6.15 : 8.08,
        3.6,
        0,
        side ? Math.PI / 2 : 0,
        0,
        paper === "Stars" ? 0.49 : 0.26,
      );
      layer.renderOrder = -2;
    }
  }
  const board = shade(wall, 0.56);
  for (let i = 0; i < 2; i++) {
    const wallBox = (
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => (i ? box(c, -4 + z, y, -x, d, h, w) : box(c, x, y, -3 + z, w, h, d));
    const length = i ? 6.2 : 8.2;
    wallBox(board, 0, 0.64, 0.005, length, 1.28, 0.05);
    for (let j = -length / 2; j < length / 2; j += 0.68)
      wallBox(shade(board, 1.16), j, 0.64, 0.046, 0.06, 1.28, 0.055);
    for (const y of [0.09, 1.23, 1.31])
      wallBox(
        y === 1.31 ? trim : shade(board, 1.3),
        0,
        y,
        0.064,
        length,
        0.104,
        0.126,
      );
    wallBox(trim, 0, 5, -0.084, length + 0.18, 0.115, 0.26);
    wallBox(shade(trim, 1.3), 0, 4.912, 0.018, length, 0.065, 0.164);
    wallBox(shade(trim, 0.74), 0, 4.853, 0.006, length, 0.046, 0.11);
    wallBox("#c79152", 0, 4.888, 0.103, length, 0.012, 0.012);
    wallBox(trim, length / 2 - 0.043, 2.5, -0.055, 0.13, 5, 0.28);
  }
  box(trim, -3.94, 2.49, -2.94, 0.15, 5, 0.15);
  haze("#45200e", 0, 0.009, -2.69, 8, 0.7, 0.54);
  haze("#45200e", -3.66, 0.009, 0, 0.68, 6, 0.62);
  haze("#361e08", -3.63, 2.44, -2.963, 0.74, 4.9, 0.38, true);
  haze("#ffde85", -3.04, 0.019, 0.24, 2.34, 4.94, 0.39);
  // A soft contact gradient follows the wall moldings, even in low graphics.
  for (const side of [false, true]) {
    const wash = texture(512, 384, (g) => {
      const shade = g.createLinearGradient(0, 0, 0, 384);
      for (const [p, color] of [
        [0, "#24150ec2"],
        [0.15, "#3015082c"],
        [0.44, "#30150800"],
        [0.69, "#30150800"],
        [1, "#35140877"],
      ] as const)
        shade.addColorStop(p, color);
      g.fillStyle = shade;
      g.fillRect(0, 0, 512, 384);
      const corner = g.createLinearGradient(
        side ? 512 : 0,
        0,
        side ? 0 : 512,
        0,
      );
      corner.addColorStop(0, "#29161aa1");
      corner.addColorStop(0.24, "#29161a00");
      corner.addColorStop(0.93, "#29161a00");
      corner.addColorStop(1, "#29161a55");
      g.fillStyle = corner;
      g.fillRect(0, 0, 512, 384);
    });
    panel(
      wash,
      side ? -3.988 : 0,
      3.13,
      side ? 0 : -3.006,
      side ? 6.05 : 8.08,
      3.52,
      0,
      side ? Math.PI / 2 : 0,
      0,
      0.78,
    ).renderOrder = -1;
  }
  // Window and pleated drapes
  const z = 0.19;
  panel(
    landscape(true, light, scenery),
    -3.968,
    2.97,
    z,
    2.92,
    3.1,
    0,
    Math.PI / 2,
    light === "Night" ? -0.12 : light === "Evening" ? -0.16 : 0.18,
  );
  for (const s of [-1, 1]) {
    box(linen, -3.88, 2.98, z + s * 1.49, 0.22, 3.27, 0.125, 0.018);
    box(linen, -3.88, 2.98 + s * 1.55, z, 0.22, 0.14, 3.1, 0.02);
    box("#f2d59f", -3.914, 2.98, z + s * 0.5, 0.11, 3.05, 0.057);
  }
  box("#f2d59f", -3.91, 3.03, z, 0.11, 0.062, 3.05);
  box(wood, -3.78, 1.409, z, 0.56, 0.11, 3.42, 0.03);
  tube(trim, -3.56, 4.66, z, 0.031, 3.98, 0.031, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    const drape = builder("cloth");
    ball(trim, -3.56, 4.66, z + s * 2, 0.083);
    for (let j = 0; j < 6; j++) {
      const x = -3.56 - 0.076 * Math.cos(j * 2.6),
        a = z + s * (1.14 + j * 0.129);
      drape.line(
        j % 2 ? shade(curtains, 0.87) : curtains,
        0.099,
        [x, 4.64, a],
        [x, 4.14, a],
        [x, 2.34, z + s * (1.58 + j * 0.068)],
        [x, 1.96, z + s * (1.55 + j * 0.079)],
        [x, 0.43 + 0.053 * Math.sin(j), z + s * (1.26 + j * 0.119)],
      );
    }
    const fabric = drape.finish();
    fabric.name = "drape";
    group.add(fabric);
    box("#c48743", -3.56, 2.04, z + s * 1.755, 0.362, 0.12, 0.56, 0.05);
  }
  if (light !== "Night") {
    const sun = texture(512, 512, (g) => {
      g.transform(1, -0.32, 0, 1, 0, 142);
      g.fillStyle = "#fff1ab";
      g.filter = "blur(7px)";
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 3; j++)
          g.fillRect(12 + i * 251, 34 + j * 112, 232, 102);
    });
    const ray = panel(
      sun,
      -1.69,
      0.045,
      0.46,
      light === "Morning" ? 4.42 : 5.1,
      4.75,
      -Math.PI / 2,
      0,
      0,
      light === "Morning" ? 0.16 : 0.105,
    );
    ray.material.blending = T.AdditiveBlending;
    ray.renderOrder = -1;
    const glow = texture(256, 256, (g) => {
      const a = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      a.addColorStop(0, "#fff0bba0");
      a.addColorStop(1, "#ffedaa00");
      g.fillStyle = a;
      g.fillRect(0, 0, 256, 256);
    });
    const windowLight = panel(
      glow,
      -3.32,
      2.98,
      z,
      4.8,
      4.86,
      0,
      Math.PI / 2,
      0,
      0.47,
    );
    windowLight.material.blending = T.AdditiveBlending;
  }
  return finish();
}
