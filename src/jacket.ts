// Original, deterministic jacket illustrations. No downloaded art or fonts.
import type { Book } from "./model";

export function illustration(
  g: CanvasRenderingContext2D,
  b: Book,
  light: boolean,
) {
  const key = Array.from(b.title).reduce(
    (h, x) => (h * 31 + x.charCodeAt(0)) % 999983,
    19,
  );
  let seed = key || 49;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const theme = /garden|persuasion|flower|emma/i.test(b.title)
    ? 0
    : /wildwood|woods|wood|trees/i.test(b.title)
      ? 1
      : /moss|earth|dune|desert/i.test(b.title)
        ? 2
        : /bell jar|night|star|raven/i.test(b.title)
          ? 3
          : /odyssey|wave|sea|island|wind/i.test(b.title)
            ? 4
            : /orbit|moon|cloud/i.test(b.title)
              ? 5
              : key % 6;
  const foil = light ? "#67422c" : "#f3cb83";
  function dot(x: number, y: number, r: number, c: string) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    color: string,
    w = 2,
  ) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
  }
  function polygon(c: string, ...xy: number[]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.fill();
  }
  g.save();
  g.beginPath();
  g.moveTo(41, 379);
  g.lineTo(41, 288);
  g.arc(162, 288, 121, Math.PI, Math.PI * 2);
  g.lineTo(283, 379);
  g.closePath();
  g.strokeStyle = foil;
  g.lineWidth = 6;
  g.stroke();
  g.clip();
  const colors = [
    ["#213b31", "#59825d"],
    ["#ffdda3", "#76a899"],
    ["#a74232", "#eda061"],
    ["#151933", "#594971"],
    ["#e57858", "#f6de9f"],
    ["#231f41", "#596695"],
  ][theme];
  const grad = g.createLinearGradient(0, 160, 0, 380);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(1, colors[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, 324, 420);
  const stars = () => {
    for (let j = 0; j < 55; j++) {
      const x = random() * 324,
        y = 165 + random() * 198;
      dot(x, y, random() * 2, "#ffe6b0");
      if (j % 8 === 0) {
        line(x - 4, y, x + 4, y, "#ffdea4");
        line(x, y - 6, x, y + 6, "#ffdea4");
      }
    }
  };
  if (theme === 0) {
    for (let i = 0; i < 22; i++) {
      const x = 49 + 218 * random(),
        y = 190 + 157 * random();
      line(162, 403, x, y, "#a7ba78", 3);
      g.save();
      g.translate(x, y);
      g.rotate(random() * 4);
      const col = ["#f4d483", "#f1a38a", "#ea7358", "#fff3c6"][i % 4];
      for (let k = 0; k < 6; k++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.ellipse(0, 10, 5, 9, 0, 0, 7);
        g.fillStyle = col;
        g.fill();
      }
      dot(0, 0, 5, "#ae702b");
      g.restore();
    }
  } else if (theme === 1 || theme === 2) {
    dot(183, 246, 42, "#fff0b4");
    const shades =
      theme === 1
        ? ["#849b80", "#486e60", "#173d3c"]
        : ["#ca6639", "#994037", "#5d2631"];
    shades.forEach((color, j) => {
      g.beginPath();
      g.moveTo(0, 400);
      for (let i = 0; i < 325; i += 3)
        g.lineTo(
          i,
          257 + j * 40 + Math.sin(i / 58 + j * 1.8) * 20 + Math.sin(i / 18) * 5,
        );
      g.lineTo(325, 400);
      g.fillStyle = color;
      g.fill();
    });
    if (theme === 1)
      for (let j = 0; j < 23; j++) {
        const x = random() * 323,
          y = 334 + random() * 85,
          r = 35 + random() * 84;
        for (let t = 0; t < 3; t++)
          polygon(
            "#122e2e",
            x,
            y - r + t * 18,
            x - r * 0.2,
            y - r * 0.4 + t * 18,
            x + r * 0.2,
            y - r * 0.4 + t * 18,
          );
      }
    else
      for (let j = 0; j < 3; j++) {
        const x = 86 + j * 12,
          y = 232 + j * 4;
        line(x - 7, y - 3, x, y, "#633326");
        line(x, y, x + 6, y - 5, "#633326");
      }
  } else if (theme === 3) {
    stars();
    dot(177, 242, 48, "#ffe1a2");
    dot(194, 228, 46, "#28213c");
    for (let i = 0; i < 11; i++) {
      const x = i * 30,
        y = 307 + random() * 54;
      g.fillStyle = "#15162c";
      g.fillRect(x, y, 31, 100);
      polygon("#15162c", x, y, x + 16, y - random() * 45, x + 31, y);
      for (let j = 0; j < 5; j++)
        if (random() > 0.4) {
          g.fillStyle = "#ffbd69";
          g.fillRect(x + 11, y + 10 + j * 13, 6, 8);
        }
    }
  } else if (theme === 4) {
    dot(211, 237, 32, "#fff1bd");
    for (let j = 0; j < 8; j++) {
      const y = 290 + j * 13;
      for (let x = -35; x < 350; x += 27)
        dot(x + (j % 2) * 12, y, 19, ["#387883", "#17536a", "#103c4c"][j % 3]);
    }
    polygon("#fff1cc", 154, 206, 154, 304, 94, 304);
    polygon("#fcba69", 161, 232, 161, 304, 214, 304);
    polygon("#462e25", 88, 308, 226, 308, 205, 326, 111, 326);
  } else {
    stars();
    dot(159, 280, 68, "#e6a571");
    g.save();
    g.translate(159, 280);
    g.rotate(-0.42);
    for (let j = -2; j <= 2; j++) line(-56, j * 18, 56, j * 18, "#bd644a", 6);
    g.strokeStyle = "#ffe9ba";
    g.lineWidth = 8;
    g.beginPath();
    g.ellipse(0, 0, 117, 18, 0, -0.5, 3.65);
    g.stroke();
    g.restore();
  }
  g.restore();
  g.strokeStyle = foil;
  g.lineWidth = 2;
  g.strokeRect(12, 12, 300, 456);
  for (const x of [38, 286])
    for (const y of [38, 442]) {
      polygon(foil, x - 5, y, x, y - 10, x + 5, y, x, y + 10);
    }
}
