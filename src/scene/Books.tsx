import * as T from "three";
import { useLayoutEffect, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { artwork } from "../art";
import { bindingFor, type Jacket } from "../binding";
import { type Slot, world } from "../layout";
import type { Book } from "../model";
import { clean, texture } from "./shapes";
import { Slipcases } from "./Slipcases";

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
function loadCover(
  b: Book,
  map: T.Texture,
  invalidate: () => void,
  draw: (image: HTMLImageElement, jacket?: Jacket) => void,
) {
  if (!b.cover) return;
  const image = new Image();
  const cancel = () => {
    image.onload = null;
    image.onerror = null;
    image.removeAttribute("src");
  };
  map.addEventListener("dispose", cancel);
  image.onerror = () => map.removeEventListener("dispose", cancel);
  image.onload = () => {
    map.removeEventListener("dispose", cancel);
    draw(image, bindingFor(b, image));
    map.needsUpdate = true;
    invalidate();
  };
  image.src = b.cover;
}
export function paint(
  g: CanvasRenderingContext2D,
  b: Book,
  x: number,
  y: number,
  w: number,
  h: number,
  map: T.Texture,
  invalidate: () => void,
  wrap?: (jacket: Jacket) => void,
) {
  g.imageSmoothingQuality = "high";
  const art = artwork(b, false, 0.24, h > 960 ? 3 : h > 480 ? 2 : 1);
  g.drawImage(art, x, y, w, h);
  art.width = art.height = 1;
  loadCover(b, map, invalidate, (image, jacket) => {
    if (jacket) wrap?.(jacket);
    const ratio = Math.min(w / image.width, h / image.height),
      iw = image.width * ratio,
      ih = image.height * ratio;
    g.fillStyle = jacket?.color ?? b.color;
    g.fillRect(x, y, w, h);
    g.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    binding(g, x, y, w, h);
  });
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
    const drawSpine = (jacket?: Jacket) => {
      if (jacket) {
        g.fillStyle = jacket.color;
        g.fillRect(x, y, u, 4 * u);
        g.fillRect(x + 3.75 * u, y, 0.07 * u, 4 * u);
      }
      const ratio =
        pose === "Flat"
          ? size[1] / size[0]
          : pose === "Facing out"
            ? size[2] / size[1]
            : size[0] / size[1];
      const spine = artwork(b, true, ratio, u > 120 ? 2 : 1, jacket);
      g.drawImage(spine, x, y, u * 0.87, u * 4);
      spine.width = spine.height = 1;
    };
    drawSpine();
    paint(g, b, x + u, y, u * 2.75, u * 4, atlas, invalidate, drawSpine);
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
// The shared atlas handles distant books. Only spend extra pixels where the
// front of a book is large enough to see, with a fixed budget per shelf.
function Details({
  list,
  base,
}: {
  list: Slot[];
  base: T.MeshStandardMaterial;
}) {
  const group = useMemo(() => new T.Group(), [list, base]);
  const cache = useMemo(() => new Map<Slot, T.Mesh>(), [group]);
  const last = useMemo(() => new T.Matrix4(), [group]);
  const projection = useMemo(() => new T.Matrix4(), []);
  const point = useMemo(() => new T.Vector3(), []);
  useEffect(
    () => () => {
      clean(group);
      group.clear();
      cache.clear();
    },
    [group, cache],
  );
  const modelView = useMemo(() => new T.Matrix4(), []);
  useFrame(({ camera: overview, scene, size, gl, invalidate }) => {
    const eye = scene.userData.readingEye as T.PerspectiveCamera | undefined;
    const camera = eye ?? overview;
    group.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    modelView.multiplyMatrices(camera.matrixWorldInverse, group.matrixWorld);
    projection.multiplyMatrices(camera.projectionMatrix, modelView);
    if (last.equals(projection)) return;
    last.copy(projection);
    const worldScale = list[0]?.shelf.scale || 1;
    const candidates: { slot: Slot; distance: number }[] = [];
    for (const slot of list) {
      const [w, h, d] = slot.size;
      point.set(...slot.position);
      point.z += d / 2;
      const depth = eye ? -point.clone().applyMatrix4(modelView).z : 1;
      if (depth <= 0) continue;
      const scale =
        worldScale *
        (eye
          ? (size.height * eye.projectionMatrix.elements[5]) / (2 * depth)
          : camera.zoom);
      const pixels = Math.max(w, h) * scale * gl.getPixelRatio();
      if (pixels < (list.length <= 9 ? 500 : 185)) continue;
      point.applyMatrix4(projection);
      if (
        Math.abs(point.x) > 1 + (w * scale) / size.width ||
        Math.abs(point.y) > 1 + (h * scale) / size.height ||
        Math.abs(point.z) > 1
      )
        continue;
      candidates.push({ slot, distance: point.x ** 2 + point.y ** 2 });
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const wanted = new Set<Slot>();
    let remaining = 4100000;
    for (const { slot } of candidates) {
      const face = slot.pose === "Facing out";
      const cost = face ? 816 * 1200 : 960 * 480;
      if (cost > remaining) continue;
      remaining -= cost;
      wanted.add(slot);
    }
    for (const [slot, mesh] of cache) {
      if (wanted.has(slot)) continue;
      group.remove(mesh);
      clean(mesh);
      cache.delete(slot);
    }
    let added = 0;
    for (const slot of wanted) {
      if (cache.has(slot)) continue;
      // Spread uploads over frames during a pinch.
      if (++added > 2) {
        last.identity();
        invalidate();
        break;
      }
      const {
        book,
        pose,
        size: [w, h, d],
        position,
      } = slot;
      const flat = pose === "Flat",
        face = pose === "Facing out";
      const width = flat ? h : w,
        height = flat ? w : h;
      let map: T.CanvasTexture;
      if (face) {
        map = texture(816, 1200, () => {});
        paint(
          map.image.getContext("2d")!,
          book,
          0,
          0,
          816,
          1200,
          map,
          invalidate,
        );
      } else {
        map = new T.CanvasTexture(artwork(book, true, width / height, 2));
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 8;
        const high = map.image as HTMLCanvasElement;
        loadCover(book, map, invalidate, (_, jacket) => {
          if (!jacket) return;
          const spine = artwork(book, true, width / height, 2, jacket);
          // artwork leaves its canvas scaled for typesetting. Copy pixel
          // for pixel or a close-up only shows the top left quarter.
          const ctx = high.getContext("2d")!;
          ctx.resetTransform();
          ctx.drawImage(spine, 0, 0);
          spine.width = spine.height = 1;
        });
      }
      const material = new T.MeshStandardMaterial({
        map,
        roughness: base.roughness,
        emissiveMap: base.emissiveMap ? map : null,
        emissive: base.emissive,
        emissiveIntensity: base.emissiveIntensity,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new T.Mesh(new T.PlaneGeometry(width, height), material);
      mesh.position.set(...position);
      mesh.position.z += d / 2 + 0.0003;
      if (flat) mesh.rotation.z = Math.PI / 2;
      mesh.raycast = () => {};
      mesh.receiveShadow = true;
      group.add(mesh);
      cache.set(slot, mesh);
    }
  });
  return <primitive object={group} />;
}

function Batch({
  list,
  matched,
  low,
  dim,
  lifted,
  detail,
  down,
}: {
  list: Slot[];
  matched?: Set<string>;
  low: boolean;
  dim: boolean;
  lifted?: string;
  detail: boolean;
  down: (e: ThreeEvent<PointerEvent>, s: Slot) => void;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const obj = useMemo(
    () => batch(list, dim ? undefined : matched, low, invalidate),
    [list, dim, matched, low, invalidate],
  );
  // Collapse one box's triangles in place while lifted. Opening Listen
  // must not decode every jacket and upload another full atlas.
  useLayoutEffect(() => {
    if (!lifted) return;
    const i = list.findIndex((slot) => slot.book.id === lifted);
    if (i < 0) return;
    const index = obj.geometry.index!,
      start = i * 36;
    const saved = index.array.slice(start, start + 36);
    index.array.fill(0, start, start + 36);
    index.needsUpdate = true;
    invalidate();
    return () => {
      index.array.set(saved, start);
      index.needsUpdate = true;
      invalidate();
    };
  }, [lifted, list, obj, invalidate]);
  obj.material.transparent = dim;
  obj.material.opacity = dim ? 0.16 : 1;
  useEffect(() => () => clean(obj), [obj]);
  return (
    <>
      {detail && !dim && !low && <Details list={list} base={obj.material} />}
      <primitive
        object={obj}
        onPointerDown={(e: ThreeEvent<PointerEvent>) =>
          down(e, list[Math.floor(e.faceIndex! / 12)])
        }
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
    </>
  );
}
export function Books({
  lifted,
  detail,
  list,
  matched,
  low,
  down,
}: {
  lifted?: string;
  detail: boolean;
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
  return (
    <>
      <Slipcases list={list} matched={matched} down={down} />
      {groups.map((group, i) =>
        group.length ? (
          <Batch
            key={i}
            list={group}
            dim={!!i}
            lifted={lifted}
            detail={detail}
            matched={matched}
            low={low}
            down={down}
          />
        ) : null,
      )}
    </>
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
    const m = texture(1080, 1600, () => {});
    paint(m.image.getContext("2d")!, s.book, 0, 0, 1080, 1600, m, invalidate);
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
