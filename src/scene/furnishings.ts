import { texture, shade, gold, type Shapes } from "./shapes";

export function television(
  { box, panel, ball }: Shapes,
  c: string,
  channel = 1,
) {
  box(c, 0, 0.75, 0, 2.26, 1.45, 0.18, 0.08);
  box("#161e31", 0, 0.76, 0.072, 2.12, 1.29, 0.07, 0.049);
  ball(channel ? "#89ffca" : "#ff805d", 0.89, 0.073, 0.1, 0.018);
  if (!channel) return;
  const screen = texture(768, 432, (g) => {
    const night = channel === 3;
    const grad = g.createLinearGradient(0, 0, 0, 430);
    grad.addColorStop(0, ["", "#2d6697", "#56376e", "#102455"][channel]);
    grad.addColorStop(0.65, ["", "#ffe3a4", "#ffa067", "#46b4ac"][channel]);
    grad.addColorStop(1, "#16254d");
    g.fillStyle = grad;
    g.fillRect(0, 0, 768, 432);
    g.fillStyle = "#fff1bb";
    g.beginPath();
    g.arc(
      channel === 2 ? 550 : 300,
      channel === 1 ? 218 : 142,
      64,
      0,
      Math.PI * 2,
    );
    g.fill();
    if (night) {
      for (let k = 0; k < 76; k++)
        g.fillRect((k * 91) % 768, (k * k * 97) % 231, 3, 3);
      for (let k = 0; k < 98; k++) {
        g.fillStyle = "rgba(78,255,183,.14)";
        g.fillRect(
          k * 8,
          50 + Math.sin(0.07 * k) * 50,
          8,
          110 + Math.sin(0.2 * k) * 47,
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ["#436080", "#243b56", "#11263b"][j];
      g.beginPath();
      g.moveTo(0, 432);
      for (let x = 0; x <= 768; x += 12)
        g.lineTo(
          x,
          212 +
            61 * j +
            Math.sin(x / 69 + channel + j) * 42 +
            Math.cos(x / 22 + j) * 11,
        );
      g.lineTo(768, 432);
      g.fill();
    }
    if (channel === 1) {
      g.fillStyle = "#307388";
      g.fillRect(0, 269, 768, 164);
      for (let k = 0; k < 39; k++) {
        g.fillStyle = "#ffe5ac";
        g.fillRect(
          301 + Math.cos(k * 21) * k * 1.4 - 37,
          270 + k * 4,
          60 + 20 * Math.cos(k),
          2,
        );
      }
    }
  });
  panel(screen, 0, 0.76, 0.114, 2.04, 1.15);
}
export const extras = {
  mouse: {
    title: "Felt mouse",
    category: "Pet care",
    keywords: "play toy",
    w: 0.49,
    d: 0.46,
    h: 0.25,
    color: "#9786c2",
    draw: ({ ball, line }: Shapes, c: string) => {
      ball(c, 0, 0.105, 0, 0.124, 0.11, 0.162);
      for (const s of [-1, 1]) {
        ball(c, s * 0.092, 0.183, 0.048, 0.059, 0.061, 0.03);
        ball("#ffb5aa", s * 0.092, 0.185, 0.069, 0.044, 0.041, 0.011);
        ball("#261c35", s * 0.052, 0.131, 0.139, 0.016);
      }
      ball("#e48589", 0, 0.089, 0.164, 0.022);
      line(
        "#c5837f",
        0.011,
        [0, 0.084, -0.13],
        [0.058, 0.024, -0.207],
        [0.184, 0.02, -0.142],
        [0.193, 0.02, -0.038],
      );
    },
  },
  tv: {
    title: "Television",
    category: "Appliances",
    keywords: "screen tv wall",
    w: 2.26,
    h: 1.5,
    d: 0.23,
    color: "#573724",
    wall: true,
    draw: television,
  },
  stand: {
    title: "Book stand",
    category: "Decor",
    keywords: "table current reading display",
    w: 0.49,
    d: 0.29,
    h: 0.75,
    small: true,
    color: "#925434",
    draw: ({ box }: Shapes, c: string) => {
      box(c, 0, 0.049, 0, 0.49, 0.098, 0.29, 0.015);
      box("#273753", 0, 0.405, -0.009, 0.45, 0.66, 0.085, 0.009, 0, 0, -0.14);
      box(gold, 0, 0.105, 0.118, 0.46, 0.038, 0.03, 0.008);
      for (const x of [-0.17, 0.17])
        box(c, x, 0.197, -0.086, 0.04, 0.31, 0.046, 0.007);
    },
  },
  petbed: {
    title: "Pet bed",
    category: "Pet care",
    keywords: "pillow nap pet sleep",
    w: 1.46,
    h: 0.33,
    d: 1.21,
    color: "#44747a",
    draw: ({ ball, box }: Shapes, c: string) => {
      box(c, 0, 0.114, 0, 1.46, 0.22, 1.21, 0.107);
      ball("#ffe0ab", 0, 0.192, 0, 0.659, 0.097, 0.525);
      for (const s of [-1, 1])
        box(shade(c, 1.3), s * 0.645, 0.197, 0, 0.173, 0.276, 1.09, 0.086);
      box(c, 0, 0.196, -0.515, 1.39, 0.28, 0.18, 0.089);
      box(gold, 0, 0.122, 0.604, 0.176, 0.077, 0.021, 0.009);
    },
  },
  bowl: {
    title: "Treat bowl",
    category: "Pet care",
    keywords: "feed food pet",
    w: 0.55,
    h: 0.22,
    d: 0.55,
    color: "#439d96",
    draw: ({ ball, tube, hoop }: Shapes, c: string) => {
      tube(c, 0, 0.097, 0, 0.23, 0.183, 0.269);
      hoop("#ffdfa1", 0, 0.19, 0, 0.216, 0.024, Math.PI / 2);
      tube("#5b3223", 0, 0.181, 0, 0.205, 0.028);
      for (let k = 0; k < 19; k++)
        ball(
          k % 2 ? "#b3632f" : "#e3a54f",
          Math.cos(k * 2.4) * 0.04 * Math.sqrt(k),
          0.214 - k * 0.001,
          Math.sin(k * 2.4) * 0.04 * Math.sqrt(k),
          0.04,
        );
    },
  },
  toy: {
    title: "Yarn ball",
    category: "Pet care",
    keywords: "play toy pet",
    w: 0.42,
    h: 0.39,
    d: 0.42,
    color: "#d85650",
    draw: ({ ball, hoop }: Shapes, c: string) => {
      ball(c, 0, 0.191, 0, 0.19);
      for (let k = 0; k < 12; k++)
        hoop(
          k % 4 ? shade(c, 1.32) : "#f7be66",
          0,
          0.191,
          0,
          0.187,
          0.012,
          k * 0.46,
          k * 0.61,
        );
    },
  },
  firefly: {
    title: "Firefly lamp",
    category: "Lighting",
    w: 0.46,
    h: 0.64,
    d: 0.46,
    small: true,
    color: "#265352",
    draw: ({ tube, ball, hoop, haze }: Shapes, c: string) => {
      tube(c, 0, 0.069, 0, 0.194, 0.131, 0.218);
      tube(gold, 0, 0.572, 0, 0.155, 0.044, 0.171);
      for (let k = 0; k < 6; k++)
        hoop(gold, 0, 0.341, 0, 0.236, 0.008, 0, k * 0.53);
      for (let k = 0; k < 12; k++) {
        const x = 0.13 * Math.cos(k * 2),
          y = 0.198 + 0.024 * k,
          z = Math.sin(k * 2) * 0.113;
        ball("#ffe987", x, y, z, 0.021);
        haze("#ffbb35", x, y, z, 0.236, 0.236, 0.67, true);
      }
    },
  },
};
