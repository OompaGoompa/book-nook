import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vector } from "../layout";
export function texture(
  w: number,
  h: number,
  paint: (g: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
export function rng(seed = 32) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
export function shade(hex: string, f: number) {
  return "#" + new T.Color(hex).multiplyScalar(f).getHexString();
}
function grain(woven: boolean) {
  const noise = rng(42);
  const map = texture(512, 512, (g) => {
    const pixels = g.createImageData(512, 512);
    for (let j = 0; j < 512; j++)
      for (let i = 0; i < 512; i++) {
        const t =
          j +
          Math.sin(i * 0.012 + Math.sin(j * 0.047)) * 3 +
          Math.sin(i * 0.037 + j * 0.04);
        const k = woven
          ? 217 +
            noise() * 32 +
            12 * Math.sin(i * 1.57) * Math.sin(j * 1.57) +
            7 * Math.sin((i + j) * 0.785)
          : 234 +
            noise() * 15 +
            5 * Math.sin(t * 1.6) +
            7 * Math.sin(t * 0.18) -
            15 * Math.max(0, Math.sin(t * 0.49)) ** 10;
        pixels.data.set([k, k, k, 255], (j * 512 + i) * 4);
      }
    g.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
let woodTexture: T.CanvasTexture | undefined;
let clothTexture: T.CanvasTexture | undefined;
export function builder(surface: "cloth" | "wood" | "plain" = "plain") {
  const group = new T.Group(),
    parts: T.BufferGeometry[] = [];
  function add(
    geo: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    if (surface !== "plain") {
      const p = g.attributes.position,
        n = g.attributes.normal,
        uv = [];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const side = Math.abs(n.getX(i)) > 0.75,
          top = Math.abs(n.getY(i)) > 0.75;
        const u = side ? z : x,
          v = top ? z : y;
        uv.push(u * 0.68, v * (surface === "wood" ? 1.28 : 0.77));
      }
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    }
    const color = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    add(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  function ball(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    add(
      new T.SphereGeometry(1, w > 0.1 ? 28 : 14, w > 0.1 ? 18 : 10).scale(
        w,
        h,
        d,
      ),
      c,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }
  function tube(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    bottom = r,
    rz = 0,
    rx = 0,
    n = r >= 0.22 ? 48 : 28,
  ) {
    add(new T.CylinderGeometry(r, bottom, h, n), c, x, y, z, rx, 0, rz);
  }
  function line(c: string, r: number, ...points: Vector[]) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.max(6, points.length * 4),
        r,
        r > 0.05 ? 14 : 8,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  function hoop(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    rx = 0,
    ry = 0,
  ) {
    add(new T.TorusGeometry(r, t, 8, 40), c, x, y, z, rx, ry);
  }
  function panel(
    map: T.Texture,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rx = 0,
    ry = 0,
    glow = 0,
    opacity = 1,
  ) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        opacity,
        depthWrite: false,
        side: T.DoubleSide,
        color: new T.Color().multiplyScalar(1 + glow),
      }),
    );
    m.rotation.set(rx, ry, 0);
    m.position.set(x, y, z);
    m.raycast = () => {};
    group.add(m);
    return m;
  }
  function haze(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    a = 0.4,
    wall = false,
  ) {
    const map = texture(128, 128, (g) => {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, c);
      grad.addColorStop(0.45, c + "9a");
      grad.addColorStop(1, c + "00");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    });
    panel(map, x, y, z, w, d, wall ? 0 : -Math.PI / 2, 0, 0, a);
  }
  function finish() {
    if (parts.length) {
      const mesh = new T.Mesh(
        mergeGeometries(parts),
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness:
            surface === "wood" ? 0.59 : surface === "cloth" ? 0.94 : 0.71,
          map:
            surface === "plain"
              ? null
              : surface === "wood"
                ? (woodTexture ??= grain(false))
                : (clothTexture ??= grain(true)),
        }),
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      parts.forEach((p) => p.dispose());
    }
    return group;
  }
  return { box, ball, tube, line, hoop, panel, haze, finish, group, add };
}
export type Shapes = ReturnType<typeof builder>;
export const oak = "#b97543",
  dark = "#603826",
  gold = "#cf903d",
  linen = "#ffdfac",
  green = "#487244";
export function clean(group: T.Object3D) {
  group.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (o instanceof T.InstancedMesh) o.dispose();
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        if (m.map !== woodTexture && m.map !== clothTexture) m.map?.dispose();
        m.dispose();
      }
    }
  });
}
export function landscape(
  window = false,
  light = "Morning",
  scenery = "Evergreen",
) {
  return texture(512, 640, (g) => {
    const random = rng(45);
    const alpine = scenery === "Alpine",
      autumn = scenery === "Autumn",
      spring = scenery === "Cherry blossom";
    const sky = g.createLinearGradient(0, 0, 0, 640);
    const night = light === "Night",
      sunset = light === "Evening";
    sky.addColorStop(
      0,
      night ? "#132047" : sunset ? "#955d80" : window ? "#95cfe3" : "#437073",
    );
    sky.addColorStop(
      0.52,
      night ? "#6374aa" : sunset ? "#ffac66" : window ? "#fff5c8" : "#ffcf8d",
    );
    sky.addColorStop(1, "#fdf0af");
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 640);
    if (night) {
      g.fillStyle = "#fff6cb";
      for (let k = 0; k < 94; k++) {
        g.beginPath();
        g.arc(random() * 512, random() * 320, 1 + random() * 2, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = "#fff1b0";
    g.beginPath();
    g.arc(340, 196, 66, 0, 7);
    g.fill();
    (night
      ? ["#52598b", "#363e73", "#2b3757", "#1c2744"]
      : alpine
        ? ["#fff9f0", "#c1d4da", "#a4b9c6", "#8399af"]
        : autumn
          ? ["#fbce87", "#dd9349", "#be6939", "#824538"]
          : spring
            ? ["#f7c1c5", "#cc99ae", "#967993", "#536566"]
            : ["#c8b788", "#8da896", "#5e8777", "#275853"]
    ).forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, 640);
      for (let x = 0; x <= 512; x += 4)
        g.lineTo(
          x,
          290 +
            i * 77 +
            59 * Math.sin(x / 111 + i * 2) +
            22 * Math.sin(x / 49 + i),
        );
      g.lineTo(512, 640);
      g.fill();
    });
    if (alpine) {
      for (let k = 0; k < 6; k++) {
        const x = -40 + k * 128,
          y = 182 + random() * 122;
        g.fillStyle = night ? "#3c4e7a" : "#83a6bc";
        g.beginPath();
        g.moveTo(x - 179, y + 214);
        g.lineTo(x, y);
        g.lineTo(x + 185, y + 214);
        g.fill();
        g.fillStyle = night ? "#a1add4" : "#fffaff";
        g.beginPath();
        g.moveTo(x - 61, y + 73);
        g.lineTo(x, y);
        g.lineTo(x + 63, y + 73);
        g.lineTo(x + 14, y + 48);
        g.lineTo(x, y + 69);
        g.lineTo(x - 14, y + 51);
        g.fill();
      }
    }
    for (let i = 0; i < 60; i++) {
      const x = random() * 512,
        y = 540 + random() * 160,
        h = (0.45 + random()) * 160;
      g.fillStyle = (
        alpine
          ? ["#2b5167", "#3b667a", "#f0f5ef"]
          : autumn
            ? ["#98462a", "#b74f24", "#f2a538"]
            : spring
              ? ["#864f6a", "#f19aa9", "#d78e9f"]
              : ["#183e37", "#325648", "#456949"]
      )[i % 3];
      if (spring || autumn) {
        g.fillRect(x - 4, y - h, 8, h);
        for (let k = 0; k < 7; k++) {
          g.beginPath();
          g.arc(
            x + random() * 47 - 23,
            y - h + random() * 39,
            13 + random() * 15,
            0,
            7,
          );
          g.fill();
        }
        continue;
      }
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.moveTo(x, y - h + (j * h) / 6);
        g.lineTo(x - h * (0.1 + j * 0.023), y - h * 0.52 + (j * h) / 6);
        g.lineTo(x + h * (0.1 + j * 0.023), y - h * 0.52 + (j * h) / 6);
        g.fill();
      }
    }
    if (window && !night)
      for (let i = 0; i < 740; i++) {
        const x = random() * 512,
          y = random() * 640;
        if (Math.min(x, 512 - x) + y * 0.32 > 133) continue;
        g.fillStyle = (
          spring
            ? ["#f7c9cf", "#f4a2b7", "#ffe7ee", "#db719b"]
            : autumn
              ? ["#ae4e30", "#e57432", "#fbbc44", "#d95628"]
              : alpine
                ? ["#cbd9e3", "#f0f5fa", "#dbedee", "#fff"]
                : ["#658941", "#94ad41", "#bace63", "#e2ce52"]
        )[i % 4];
        g.beginPath();
        g.ellipse(
          x,
          y,
          6 + random() * 14,
          5 + random() * 8,
          random() * 6,
          0,
          7,
        );
        g.fill();
      }
  });
}
