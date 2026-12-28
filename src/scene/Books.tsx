import * as T from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { artwork } from "../art";
import { type Slot, world } from "../layout";
import type { Book } from "../model";
import { clean, texture } from "./shapes";

function binding(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const sheen = g.createLinearGradient(x, y, x + w, y);
  for (const [offset, color] of [
    [0, "#18080070"],
    [0.018, "#ffffff44"],
    [0.054, "#ffffff10"],
    [0.069, "#190a003a"],
    [0.078, "#ffefdc32"],
    [0.12, "#ffffff00"],
    [0.97, "#ffffff00"],
    [1, "#240f0033"],
  ] as const)
    sheen.addColorStop(offset, color);
  g.fillStyle = sheen;
  g.fillRect(x, y, w, h);
}
function paint(
  g: CanvasRenderingContext2D,
  b: Book,
  x: number,
  y: number,
  w: number,
  h: number,
  map: T.Texture,
  invalidate: () => void,
) {
  const art = artwork(b, false, 0.24, h > 960 ? 3 : h > 480 ? 2 : 1);
  g.drawImage(art, x, y, w, h);
  art.width = art.height = 1;
  if (!b.cover) return;
  const image = new Image();
  image.onload = () => {
    const ratio = Math.min(w / image.width, h / image.height),
      iw = image.width * ratio,
      ih = image.height * ratio;
    g.fillStyle = b.color;
    g.fillRect(x, y, w, h);
    g.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    binding(g, x, y, w, h);
    map.needsUpdate = true;
    invalidate();
  };
  image.src = b.cover;
}
const unit = new T.BoxGeometry();
function batch(
  slots: Slot[],
  matched: Set<string> | undefined,
  low: boolean,
  invalidate: () => void,
) {
  const n = Math.ceil(Math.sqrt(slots.length)),
    u = Math.min(
      Math.floor(3072 / (n * 4)),
      low ? 32 : slots.length <= 9 ? 160 : slots.length > 150 ? 36 : 82,
    ),
    dim = n * u * 4;
  const atlas = texture(dim, dim, () => {});
  const g = atlas.image.getContext("2d") as CanvasRenderingContext2D;
  const geos = slots.map(({ pose, book: b, size, position }, i) => {
    const geo = unit.clone();
    const x = (i % n) * u * 4,
      y = Math.floor(i / n) * u * 4;
    g.fillStyle = b.color;
    g.fillRect(x, y, 4 * u, 4 * u);
    paint(g, b, x + u, y, u * 2.75, u * 4, atlas, invalidate);
    const spine = artwork(
      b,
      true,
      pose === "Flat" ? size[1] / size[0] : size[0] / size[1],
      u > 120 ? 2 : 1,
    );
    g.drawImage(spine, x, y, u * 0.87, u * 4);
    spine.width = spine.height = 1;
    const edge = x + u * 3.83;
    const paper = g.createLinearGradient(edge, y, edge, y + 4 * u);
    paper.addColorStop(0, "#aa734b");
    paper.addColorStop(0.06, "#f4d7ac");
    paper.addColorStop(0.45, "#fff4d4");
    paper.addColorStop(1, "#dab184");
    g.fillStyle = paper;
    g.fillRect(edge, y, u * 0.135, u * 4);
    g.fillStyle = "#76452350";
    for (let px = 1; px < u * 0.13; px += 2)
      g.fillRect(edge + px, y, 0.75, u * 4);
    const uv = geo.attributes.uv;
    for (let j = 0; j < 24; j++) {
      const face = Math.floor(j / 4),
        spine = face === 4,
        front = face === 0,
        pages = [2, 3, 5].includes(face);
      const a = spine ? 0 : front ? 1 : pages ? 3.82 : 0.89,
        w = spine ? 0.87 : front ? 2.75 : pages ? 0.16 : 0.08;
      uv.setXY(
        j,
        (x + u * (a + w * (0.008 + 0.984 * uv.getX(j)))) / dim,
        1 - (y + u * 4 * (0.008 + 0.984 * (1 - uv.getY(j)))) / dim,
      );
    }
    if (pose === "Flat") geo.rotateZ(Math.PI / 2);
    if (pose === "Facing out") geo.rotateY(-Math.PI / 2);
    geo.scale(...size);
    geo.translate(...position);
    return geo;
  });
  const merged = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  const mesh = new T.Mesh(
    merged,
    new T.MeshStandardMaterial({
      map: atlas,
      roughness: 0.85,
      emissiveMap: matched ? null : atlas,
      emissive: matched ? "#bb7928" : "#ffffff",
      emissiveIntensity: matched ? 0.36 : 0.17,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function Batch({
  list,
  matched,
  low,
  dim,
  down,
}: {
  list: Slot[];
  matched?: Set<string>;
  low: boolean;
  dim: boolean;
  down: (e: ThreeEvent<PointerEvent>, s: Slot) => void;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const obj = useMemo(
    () => batch(list, dim ? undefined : matched, low, invalidate),
    [list, dim, matched, low, invalidate],
  );
  obj.material.transparent = dim;
  obj.material.opacity = dim ? 0.16 : 1;
  useEffect(() => () => clean(obj), [obj]);
  return (
    <primitive
      object={obj}
      onPointerDown={(e: ThreeEvent<PointerEvent>) =>
        down(e, list[Math.floor(e.faceIndex! / 12)])
      }
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    />
  );
}
export function Books({
  list,
  matched,
  low,
  down,
}: {
  list: Slot[];
  matched?: Set<string>;
  low: boolean;
  down: (e: ThreeEvent<PointerEvent>, s: Slot) => void;
}) {
  const groups = useMemo(
    () => [
      list.filter((s) => !matched || matched.has(s.book.id)),
      list.filter((s) => matched && !matched.has(s.book.id)),
    ],
    [list, matched],
  );
  return groups.map((group, i) =>
    group.length ? (
      <Batch
        key={i}
        list={group}
        dim={!!i}
        matched={matched}
        low={low}
        down={down}
      />
    ) : null,
  );
}
export function Lift({
  slot: s,
  onCover,
}: {
  slot: Slot;
  onCover: () => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const group = useRef<T.Group>(null);
  const map = useMemo(() => {
    const m = texture(816, 1200, () => {});
    paint(m.image.getContext("2d")!, s.book, 0, 0, 816, 1200, m, invalidate);
    return m;
  }, [s, invalidate]);
  useEffect(() => () => map.dispose(), [map]);
  const progress = useRef(0);
  useFrame(({ camera, size }, dt) => {
    const obj = group.current!;
    progress.current = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? 1
      : Math.min(1, progress.current + Math.min(dt, 0.06) * 3.4);
    const t = 1 - (1 - progress.current) ** 3;
    const phone = size.width < 700;
    const target = new T.Vector3(
      phone ? 0 : -0.265,
      phone ? 0.49 : 0,
      -0.85,
    ).unproject(camera);
    obj.position.set(...world(s.shelf, s.position)).lerp(target, t);
    obj.quaternion
      .setFromEuler(new T.Euler(0, (s.shelf.angle * Math.PI) / 180 + 1.57, 0))
      .slerp(camera.quaternion, t);
    obj.scale.setScalar(
      0.52 +
        t *
          (Math.min(
            size.height * (phone ? 0.375 : 0.52),
            size.width * (phone ? 0.82 : 0.49),
          ) /
            camera.zoom -
            0.52),
    );
    if (t < 1) invalidate();
  });
  return (
    <group
      ref={group}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 9) onCover();
      }}
    >
      <mesh renderOrder={999}>
        <boxGeometry args={[0.68, 1, 0.123]} />
        <meshStandardMaterial transparent color={s.book.color} />
      </mesh>
      <mesh renderOrder={1000} position={[0, 0, 0.063]}>
        <planeGeometry args={[0.68, 1]} />
        <meshBasicMaterial transparent map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}
