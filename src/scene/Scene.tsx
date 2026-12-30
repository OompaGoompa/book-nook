import {
  Canvas,
  useThree,
  useFrame,
  type ThreeEvent,
} from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { parseModel } from "./custom";
import { useState, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import * as T from "three";
import type { OrbitControls as Controls } from "three/examples/jsm/controls/OrbitControls.js";
import { type Book, type Item, type Room, onShelf } from "../model";
import { anchoredPan } from "./gesture";
import { world, type Slot } from "../layout";
import { shell } from "./room";
import { pixelRatio, photograph } from "./quality";
import { model } from "./models";
import { align, spec } from "../placement";
import { clean } from "./shapes";
import type { Seat } from "../sanctuary";
import { Breeze } from "./Embers";
import { Chair } from "./Chair";
import { Weather } from "./Weather";
import { Companion } from "./companion";
import { isPet, type Visit } from "../companions";
import { Books, Lift, paint } from "./Books";
import { fitCase, gesturePage, type ShelfView } from "../shelfView";
export type View = { action: "home" | "in" | "out" };
const shelfZoomLimit = 6.5;
const visitAngle = 0.14;
export interface SceneProps {
  seat?: Seat;
  library: Book[];
  destinations?: Room[];
  outing?: import("../roam").Outing;
  happy?: boolean;
  obscured?: boolean;
  capture: React.RefObject<(() => string) | null>;
  snap: boolean;
  resting?: boolean;
  full: boolean;
  visit?: Visit;
  greet: (id: string) => void;
  watching?: string;
  inspect: (id: string | undefined, zoomed: boolean) => void;
  covers: () => void;
  display?: { item: Item; list: Slot[] };
  shelfView?: ShelfView;
  browse: (id: string) => void;
  lens: { amount: number };
  turn: (dir: number) => void;
  flip: (dir: number) => void;
  dismiss: () => void;
  room: Room;
  slots: Map<string, Slot>;
  low: boolean;
  view: View;
  selected?: string;
  matched?: Set<string>;
  open: (id: string) => void;
  editing: boolean;
  pick: (item: Item) => void;
  move: (item: Item, candidate?: Room) => void;
  preview: React.RefObject<((id: string, candidate?: Room) => void) | null>;
  drop: (id: string, shelf: Item, row: number, before?: string) => void;
  chosen?: string;
}
function Model({ object }: { object: T.Object3D }) {
  useEffect(() => () => clean(object), [object]);
  return <primitive object={object} />;
}
function Custom({ source }: { source: string }) {
  const [obj, set] = useState<T.Group>();
  useEffect(() => {
    let live = true;
    parseModel(source)
      .then((group) => (live ? set(group) : clean(group)))
      .catch(() => set(undefined));
    return () => {
      live = false;
    };
  }, [source]);
  return obj ? <Model object={obj} /> : null;
}
function TableCover({ book }: { book: Book }) {
  const invalidate = useThree((s) => s.invalidate);
  const ref = useRef<T.MeshBasicMaterial>(null!);
  useLayoutEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 408;
    canvas.height = 600;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    paint(canvas.getContext("2d")!, book, 0, 0, 408, 600, map, invalidate);
    ref.current.map = map;
    ref.current.needsUpdate = true;
    invalidate();
    return () => map.dispose();
  }, [book, invalidate]);
  return (
    <mesh position={[0, 0.408, 0.036]} rotation-x={-0.14}>
      <planeGeometry args={[0.436, 0.642]} />
      <meshBasicMaterial ref={ref} />
    </mesh>
  );
}
function Things({
  item,
  slots,
  props,
  down,
}: {
  item: Item;
  slots: Slot[];
  props: SceneProps;
  down: (e: ThreeEvent<PointerEvent>, i: Item, s?: Slot) => void;
}) {
  const label = item.destination
    ? props.destinations?.find((r) => r.id === item.destination)?.name
    : undefined;
  const obj = useMemo(() => model(item, label), [item, label]);
  const book =
    item.kind === "stand"
      ? (props.library.find((b) => b.id === item.displayBook) ??
        props.library.find((b) => b.status === "Reading") ??
        props.library[0])
      : undefined;
  const marked =
    props.watching &&
    !props.selected &&
    !props.editing &&
    !props.shelfView?.covers
      ? slots.find((s) => s.book.id === props.watching)
      : undefined;
  return (
    <group
      name={"item-" + item.id}
      userData={{ shelf: onShelf(item.kind) ? item : null }}
      position={[item.x, item.y, item.z]}
      rotation-y={
        item.id === props.visit?.id ? visitAngle : (item.angle * Math.PI) / 180
      }
      scale={item.scale}
      onPointerDown={(e) => down(e, item)}
    >
      {item.model ? <Custom source={item.model} /> : <Model object={obj} />}
      {book && <TableCover book={book} />}
      {isPet(item) && (
        <Companion
          object={obj}
          item={item}
          room={props.room}
          trip={props.outing?.pet === item.id ? props.outing : undefined}
          happy={props.happy || props.outing?.target === item.id}
          playmate={props.outing?.target === item.id ? props.outing : undefined}
          active={
            !props.editing &&
            !props.low &&
            !props.visit &&
            !props.shelfView &&
            !props.seat &&
            !props.obscured &&
            !props.room.still &&
            isPet(item) &&
            !item.parent
          }
          resting={!!props.resting && !props.editing && !props.visit}
          visit={item.id === props.visit?.id ? props.visit : undefined}
        />
      )}
      {props.editing && props.chosen === item.id && (
        <mesh
          rotation-x={-Math.PI / 2}
          position-y={0.068}
          scale={[spec(item).w * 0.81, spec(item).d * 0.82, 1]}
          raycast={() => {}}
        >
          <ringGeometry args={[0.677, 0.717, 64]} />
          <meshBasicMaterial color="#ffce66" transparent depthTest={false} />
        </mesh>
      )}
      {marked && (
        <mesh
          position={[
            marked.position[0],
            marked.position[1] - marked.size[1] / 2 + 0.012,
            marked.position[2] + marked.size[2] / 2 + 0.004,
          ]}
          raycast={() => {}}
        >
          <boxGeometry args={[marked.size[0] * 0.93, 0.022, 0.009]} />
          <meshBasicMaterial color="#ffd780" toneMapped={false} />
        </mesh>
      )}
      {onShelf(item.kind) && (
        <Books
          lifted={props.selected}
          detail={!props.obscured && !props.selected && !props.editing}
          list={slots}
          low={props.low}
          matched={props.matched}
          down={(e, s) => down(e, item, s)}
        />
      )}
    </group>
  );
}
function Inside(props: SceneProps) {
  const { room, low, slots, view, selected, editing } = props;
  const { size, camera, invalidate, gl, scene } = useThree();
  const { capture } = props;
  useEffect(() => {
    capture.current = () =>
      photograph(gl, scene, camera as T.OrthographicCamera, room.light, low);
    return () => {
      capture.current = null;
    };
  }, [gl, scene, camera, room.light, low, capture]);
  const { display, shelfView: mode } = props;
  const compact = size.width < 700;
  const physical = !!display && !mode?.covers;
  const next = useRef(props);
  next.current = props;
  const pan = useRef(new T.Vector2());
  const focusPan = useRef<T.Vector2 | null>(null);
  const fit = display
    ? fitCase(display.item, size.width, Math.max(150, size.height - 188))
    : 1;
  const friend = room.items.find((i) => i.id === props.visit?.id);
  const seat = props.seat,
    chair = room.items.find((i) => i.id === seat?.id);
  const lock = !!seat || !!display || !!selected || !!friend;
  const manual = window.matchMedia("(pointer: coarse)").matches;
  const enabled = !lock && !manual;
  const controls = useRef<Controls>(null!);
  const base =
    props.full && !editing
      ? Math.min(
          (size.height - 25) / (compact ? 8.74 : 9.42),
          (size.width - 5) / 10.5,
        )
      : compact
        ? Math.min(
            (size.width - 8) / 10.5,
            (size.height - (editing ? 24 : 236)) / 8.65,
          )
        : Math.min(
            (size.height - (editing ? 90 : 195)) / 9.32,
            (size.width - 20) / 10.95,
          );
  const zoom = Math.max(19, base);
  const target = useRef<{
    aim: T.Vector3;
    zoom: number;
    position: T.Vector3;
  } | null>(null);
  const roomModel = useMemo(
    () =>
      shell(
        room.wall,
        room.floor,
        room.light,
        room.paper,
        room.curtains,
        room.scenery,
      ),
    [
      room.wall,
      room.floor,
      room.light,
      room.paper,
      room.curtains,
      room.scenery,
    ],
  );
  const garland = useMemo(() => {
    if (!display) return;
    const lights = room.items.find((i) => i.kind === "lights");
    if (!lights) return;
    const strand = model(lights),
      item = display.item;
    strand.scale.setScalar((item.width + 0.42) / 7.2);
    strand.position.set(
      0,
      item.height + (item.kind === "arch" ? 0.36 : 0.1),
      -2.78,
    );
    return strand;
  }, [
    room.items,
    display?.item.width,
    display?.item.height,
    display?.item.kind,
  ]);
  const home = () => {
    const offset = compact && !editing && !props.full ? 4 : 0;
    const aim = new T.Vector3(
      0,
      compact ? 2.06 - offset / zoom : props.full ? 2.23 : 1.97,
      0,
    );
    return {
      aim,
      zoom,
      position: aim
        .clone()
        .add(
          compact ? new T.Vector3(6.4, 6.2, 13) : new T.Vector3(8, 7.35, 13),
        ),
    };
  };
  function frame(factor = 1) {
    const item = display!.item;
    const z = fit * T.MathUtils.clamp(factor, 1, shelfZoomLimit);
    const dx = Math.max(0, ((item.width + 0.22) * z - size.width + 22) / 2);
    const dy = Math.max(
      0,
      ((item.height + 0.04) * z - size.height + (compact ? 266 : 188)) / 2,
    );
    pan.current.clamp(new T.Vector2(-dx, -dy), new T.Vector2(dx, dy));
    const aim = new T.Vector3(
      pan.current.x / z,
      item.height / 2 + (pan.current.y - 26) / z,
      -2.46,
    );
    return {
      aim,
      zoom: z,
      position: aim.clone().add(new T.Vector3(0, 0.001, 14)),
    };
  }
  function apply(v: ReturnType<typeof home>, weight = 1) {
    camera.position.lerp(v.position, weight);
    controls.current.target.lerp(v.aim, weight);
    camera.zoom = T.MathUtils.lerp(camera.zoom, v.zoom, weight);
    camera.lookAt(controls.current.target);
    camera.updateProjectionMatrix();
    controls.current.update();
    invalidate();
  }
  const initialized = useRef(false);
  useLayoutEffect(() => {
    if (!controls.current) return;
    pan.current.set(0, 0);
    focusPan.current = null;
    let dest = home();
    if (friend) {
      const z =
        Math.min((size.height - 212) / 2.45, size.width / 2.43) / friend.scale;
      const aim = new T.Vector3(
        friend.x,
        friend.y +
          0.44 * friend.scale -
          Math.min(105, size.height * 0.127) / Math.max(1, z),
        friend.z,
      );
      // Face the open side during visits, even when a pet is against a wall.
      const a = visitAngle;
      const position = aim
        .clone()
        .add(new T.Vector3(Math.sin(a) * 12, 5.4, Math.cos(a) * 12));
      dest = { aim, position, zoom: Math.max(zoom, z) };
    } else if (
      props.full &&
      !display &&
      compact &&
      size.height > size.width * 1.25
    ) {
      const aim = new T.Vector3(-0.24, 1.9, 0);
      dest = {
        aim,
        zoom: Math.min((size.height - 102) / 8.2, zoom * 1.92),
        position: aim.clone().add(new T.Vector3(3.25, 5.6, 14)),
      };
    } else if (display) {
      const found =
        mode?.focus && display.list.find((s) => s.book.id === mode.focus);
      if (found && !mode?.covers) {
        const span = found.box;
        const factor = span
          ? T.MathUtils.clamp(
              (size.width - 42) / (fit * (span.width + 0.08)),
              1,
              4.6,
            )
          : 2.65;
        const z = fit * factor;
        pan.current.set(
          (span ? span.left + span.width / 2 : found.position[0]) * z,
          (found.position[1] - display.item.height / 2) * z,
        );
        dest = frame(factor);
        focusPan.current = pan.current.clone();
      } else dest = frame();
    }
    if (
      !initialized.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      target.current = null;
      apply(dest);
    } else {
      target.current = dest;
      invalidate();
    }
    initialized.current = true;
  }, [
    size.width,
    size.height,
    room.id,
    friend?.id,
    props.full,
    mode?.id,
    mode?.covers,
    mode?.focus,
    editing,
    fit,
  ]);
  useEffect(() => {
    if (display || friend || !controls.current) return;
    if (view.action === "home") target.current = home();
    else {
      const newZoom = T.MathUtils.clamp(
        (target.current?.zoom ?? camera.zoom) *
          (view.action === "in" ? 1.38 : 0.73),
        zoom,
        zoom * 10,
      );
      const center = home().aim;
      const shift = controls.current.target.clone().sub(center);
      const delta = shift
        .clone()
        .clampLength(0, 6.5 * (1 - zoom / newZoom))
        .sub(shift);
      target.current = {
        position: camera.position.clone().add(delta),
        aim: controls.current.target.clone().add(delta),
        zoom: newZoom,
      };
    }
    invalidate();
  }, [view]);
  // Mounting a shelf from Books must preserve its requested focus.
  const previousLens = useRef(props.lens);
  useEffect(() => {
    if (previousLens.current === props.lens) return;
    previousLens.current = props.lens;
    if (!physical) return;
    const delta = props.lens.amount;
    const old = target.current?.zoom ?? camera.zoom;
    const factor = delta
      ? T.MathUtils.clamp(
          (old / fit) * (delta > 0 ? 1.55 : 1 / 1.55),
          1,
          shelfZoomLimit,
        )
      : 1;
    pan.current.multiplyScalar((fit * factor) / old);
    target.current = frame(factor);
    invalidate();
  }, [props.lens]);
  useFrame((_, dt) => {
    const v = target.current;
    if (!v) return;
    const done =
      Math.abs(camera.zoom - v.zoom) < 0.15 &&
      camera.position.distanceTo(v.position) < 0.02;
    apply(v, done ? 1 : 1 - Math.exp(-16 * Math.min(dt, 0.065)));
    if (done) target.current = null;
  });
  // Surface the title nearest the center without a raycast on every book.
  const centers = useMemo(
    () =>
      Array.from(display?.list ?? slots.values(), (slot) => {
        const [x, y, z] = slot.position;
        return {
          id: slot.book.id,
          point: new T.Vector3(
            ...world(slot.shelf, [x, y, z + slot.size[2] / 2]),
          ),
        };
      }),
    [display, slots],
  );
  const projected = useMemo(() => new T.Vector3(), []);
  const last = useRef("");
  useFrame(() => {
    if (selected || friend) return;
    // Keep the dock stable while returning from a pet or the room editor.
    const near =
      !editing &&
      !mode?.covers &&
      Math.min(camera.zoom, target.current?.zoom ?? Infinity) >
        (physical ? fit : zoom) * 1.08;
    let best = Infinity,
      id: string | undefined;
    if (near) {
      camera.updateMatrixWorld();
      for (const slot of centers) {
        if (props.matched && !props.matched.has(slot.id)) continue;
        const p = projected.copy(slot.point).project(camera);
        const x = (p.x * size.width) / 2,
          y = (p.y * size.height) / 2;
        const distance = x * x + y * y;
        if (
          distance < best &&
          Math.abs(x) < size.width * 0.41 &&
          Math.abs(y) < Math.min(130, size.height * 0.31)
        ) {
          best = distance;
          id = slot.id;
        }
      }
    }
    // Shelf edges can clamp the camera away from the book we just moved.
    // Let that book own the shortcut until the reader moves the camera.
    if (focusPan.current && !focusPan.current.equals(pan.current))
      focusPan.current = null;
    if (
      near &&
      focusPan.current &&
      mode?.focus &&
      slots.has(mode.focus) &&
      (!props.matched || props.matched.has(mode.focus))
    )
      id = mode.focus;
    const key = String(near) + (id ?? "");
    if (key !== last.current) {
      last.current = key;
      next.current.inspect(id, near);
    }
  });
  // Preview just the transforms, including anything resting on a moving table.
  // A drag or turn saves once when the user lifts their finger.
  const previewRef = props.preview;
  useLayoutEffect(() => {
    previewRef.current = (id, candidate) => {
      for (const to of (candidate ?? room).items) {
        if (to.id !== id && to.parent !== id) continue;
        const target = scene.getObjectByName("item-" + to.id);
        if (!target) continue;
        target.position.set(to.x, to.y, to.z);
        target.rotation.y = (to.angle * Math.PI) / 180;
      }
      invalidate();
    };
    return () => {
      previewRef.current = null;
    };
  }, [previewRef, room, scene, invalidate]);
  type Hit = { i: Item; s?: Slot; offset: T.Vector3; valid?: Room };
  const hit = useRef<Hit | null>(null);
  const fingers = useRef(new Map<number, T.Vector2>());
  function down(e: ThreeEvent<PointerEvent>, i: Item, s?: Slot) {
    if (e.button !== 0 || selected || fingers.current.size > 1) return;
    e.stopPropagation();
    if (display && !s && !editing) return;
    if (editing || (s && e.pointerType !== "touch"))
      controls.current.enabled = false;
    const p = e.ray.intersectPlane(
      spec(i).wall
        ? new T.Plane(new T.Vector3(0, 0, 1), -i.z)
        : new T.Plane(new T.Vector3(0, 1, 0), -i.y),
      new T.Vector3(),
    );
    hit.current = {
      i,
      s: editing ? undefined : s,
      offset: (p || new T.Vector3()).sub(new T.Vector3(i.x, i.y, i.z)),
    };
  }
  function dropAt(e: PointerEvent, drag: Hit, preview = false) {
    const { i, s, offset } = drag;
    const b = gl.domElement.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      camera,
    );
    const propose = (o: Item, x: number, z: number) => {
      const { next: candidate, guides } = align(
        room,
        { ...o, x, z },
        next.current.snap,
      );
      if (candidate) drag.valid = candidate;
      if (!preview) {
        next.current.move(o, drag.valid);
        return;
      }
      const label = document.querySelector<HTMLElement>(".drag-label");
      if (label)
        label.textContent = candidate
          ? spec(i).title + (guides.length ? " · Aligned" : "")
          : "Space occupied";
      previewRef.current?.(i.id, drag.valid);
    };
    if (s) {
      for (const intersection of ray.intersectObjects(scene.children, true)) {
        let obj: T.Object3D | null = intersection.object;
        while (obj && !obj.userData.shelf) obj = obj.parent;
        if (!obj) continue;
        const sh = obj.userData.shelf as Item,
          loc = obj.worldToLocal(intersection.point.clone());
        const row = T.MathUtils.clamp(
          Math.floor(((loc.y - 0.13) * sh.rows) / (sh.height - 0.28)),
          0,
          sh.rows - 1,
        );
        const before = [...slots.values()].find(
          (v) =>
            v.shelf.id === sh.id &&
            v.row === row &&
            v.position[0] >= loc.x - 0.04 &&
            v.book.id !== s.book.id,
        );
        next.current.drop(s.book.id, sh, row, before?.book.id);
        return;
      }
    } else if (spec(i).wall) {
      const point = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 0, 1), -i.z),
        new T.Vector3(),
      );
      if (point)
        propose(
          { ...i, y: Math.max(0.01, point.y - offset.y) },
          point.x - offset.x,
          i.z,
        );
    } else {
      const v = ray.ray
        .intersectPlane(
          new T.Plane(new T.Vector3(0, 1, 0), -i.y),
          new T.Vector3(),
        )
        ?.sub(offset);
      if (v) propose(i, v.x, v.z);
    }
  }
  useEffect(() => {
    if (seat) return;
    const canvas = gl.domElement,
      points = fingers.current;
    const label = document.createElement("div");
    label.className = "drag-label";
    let timer = 0,
      multi = false,
      moved = false,
      held = false;
    const start = new T.Vector2();
    const reveal = (p: T.Vector2) => {
      const d = hit.current;
      if (!d) return;
      label.textContent = d.s?.book.title || spec(d.i).title;
      label.style.left = p.x + "px";
      label.style.top = p.y + "px";
      if (!label.isConnected) document.body.appendChild(label);
    };
    function revert() {
      const id = hit.current?.i.id;
      if (!editing || !id) return;
      previewRef.current?.(id);
    }
    const local = (p: T.Vector2) => {
      const b = canvas.getBoundingClientRect();
      return new T.Vector2(
        p.x - b.left - size.width / 2,
        size.height / 2 - (physical ? 26 : 0) - (p.y - b.top),
      );
    };
    const roomOffset = () =>
      controls.current.target
        .clone()
        .sub(home().aim)
        .applyQuaternion(camera.quaternion.clone().invert());
    const offset = () => {
      const d = roomOffset();
      return physical
        ? pan.current.clone()
        : new T.Vector2(d.x, d.y).multiplyScalar(camera.zoom);
    };
    function navigate(
      from: T.Vector2,
      to: T.Vector2,
      old: number,
      startPan: T.Vector2,
      ratio: number,
    ) {
      target.current = null;
      const base = physical ? fit : zoom;
      const z = T.MathUtils.clamp(
        old * ratio,
        base,
        base * (physical ? shelfZoomLimit : 10),
      );
      const nextPan = anchoredPan(startPan, old, z, from, to);
      if (physical) {
        pan.current.copy(nextPan);
        apply(frame(z / fit));
        return;
      }
      const range = z - zoom;
      const bounds = new T.Vector2(5.2 * range, 4.2 * range);
      nextPan.clamp(bounds.clone().negate(), bounds);
      const aim = home().aim.add(
        new T.Vector3(nextPan.x / z, nextPan.y / z, 0).applyQuaternion(
          camera.quaternion,
        ),
      );
      const vector = camera.position.clone().sub(controls.current.target);
      apply({ zoom: z, aim, position: vector.add(aim) });
    }
    let pinch:
      | { mid: T.Vector2; distance: number; scale: number; pan: T.Vector2 }
      | undefined;
    function begin(e: PointerEvent) {
      if (e.button !== 0) return;
      const p = new T.Vector2(e.clientX, e.clientY);
      if (e.pointerType === "touch" && !enabled)
        controls.current.enabled = false;
      points.set(e.pointerId, p);
      clearTimeout(timer);
      if (points.size !== 1) {
        revert();
        if (points.size === 2 && !selected && !mode?.covers) {
          const [a, b] = Array.from(points.values());
          target.current = null;
          pinch = {
            mid: local(a.clone().lerp(b, 0.5)),
            distance: Math.max(1, a.distanceTo(b)),
            scale: camera.zoom,
            pan: offset(),
          };
        } else pinch = undefined;
        multi = true;
        hit.current = null;
        label.remove();
        return;
      }
      hit.current = null;
      multi = moved = held = false;
      start.copy(p);
      pinch = undefined;
      if (e.pointerType === "touch" && !mode?.covers && !selected && !editing) {
        timer = window.setTimeout(() => {
          if (!moved && !multi && hit.current?.s) {
            held = true;
            controls.current.enabled = false;
            reveal(start);
          }
        }, 380);
      }
    }
    function move(e: PointerEvent) {
      const prior = points.get(e.pointerId);
      if (!prior) return;
      const pos = new T.Vector2(e.clientX, e.clientY);
      points.set(e.pointerId, pos);
      if (
        !moved &&
        pos.distanceTo(start) <
          (editing && hit.current ? 3 : e.pointerType === "touch" ? 10 : 5) &&
        !multi
      )
        return;
      moved = true;
      clearTimeout(timer);
      if (selected || friend) return;
      if (
        !multi &&
        hit.current &&
        (editing ||
          held ||
          (e.pointerType !== "touch" && hit.current.s && !mode?.covers))
      ) {
        reveal(pos);
        if (editing) dropAt(e, hit.current, true);
        return;
      }
      if (mode?.covers || (!physical && (!manual || e.pointerType !== "touch")))
        return;
      if (points.size === 2 && pinch) {
        const [a, b] = Array.from(points.values());
        navigate(
          pinch.mid,
          local(a.clone().lerp(b, 0.5)),
          pinch.scale,
          pinch.pan,
          a.distanceTo(b) / pinch.distance,
        );
      } else if (points.size === 1) {
        if (physical || camera.zoom > zoom * 1.02) {
          navigate(local(prior), local(pos), camera.zoom, offset(), 1);
        } else if (!multi && !editing) {
          target.current = null;
          const aim = controls.current.target.clone();
          const orbit = new T.Spherical().setFromVector3(
            camera.position.clone().sub(aim),
          );
          orbit.theta = T.MathUtils.clamp(
            orbit.theta - (pos.x - prior.x) * 0.005,
            0,
            1.44,
          );
          orbit.phi = T.MathUtils.clamp(
            orbit.phi - (pos.y - prior.y) * 0.004,
            0.65,
            1.47,
          );
          apply({
            aim,
            zoom,
            position: new T.Vector3().setFromSpherical(orbit).add(aim),
          });
        }
      }
    }
    function stop(e: PointerEvent) {
      if (!points.delete(e.pointerId)) return;
      clearTimeout(timer);
      label.remove();
      revert();
      const d = hit.current;
      hit.current = null;
      if (!points.size && controls.current) controls.current.enabled = enabled;
      if (multi || e.type === "pointercancel") return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      const tap =
        !moved && Math.hypot(dx, dy) < (e.pointerType === "touch" ? 11 : 6);
      const direction = gesturePage(dx, dy);
      if (friend) {
        if (tap && d?.i.id === friend.id) next.current.greet(friend.id);
        return;
      }
      if (selected) {
        if (direction) next.current.flip(direction);
        else if (dy > 55 && dy > Math.abs(dx)) next.current.dismiss();
        return;
      }
      if (tap && d) {
        if (held) return;
        if (d.s) next.current.open(d.s.book.id);
        else if (editing || !onShelf(d.i.kind)) next.current.pick(d.i);
        else if (!display) next.current.browse(d.i.id);
        return;
      }
      if (mode?.covers) {
        if (direction) next.current.turn(direction);
        return;
      }
      if (
        !tap &&
        d &&
        (editing || (!!d.s && (held || e.pointerType !== "touch")))
      )
        dropAt(e, d);
    }
    function wheel(e: WheelEvent) {
      if (!physical || selected) return;
      e.preventDefault();
      const point = local(new T.Vector2(e.clientX, e.clientY));
      navigate(
        point,
        point,
        camera.zoom,
        offset(),
        Math.exp(-e.deltaY * 0.002),
      );
    }
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("pointerdown", begin, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      revert();
      points.clear();
      hit.current = null;
      clearTimeout(timer);
      label.remove();
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerdown", begin, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [
    gl,
    slots,
    display,
    selected,
    editing,
    size,
    fit,
    zoom,
    room,
    friend,
    seat,
  ]);
  const grouped = useMemo(() => {
    const groups = display
      ? [display]
      : room.items.map((item) => ({
          item,
          list: [...slots.values()].filter((s) => s.shelf.id === item.id),
        }));
    return groups;
  }, [slots, room.items, display]);
  const lifted =
    selected &&
    (display?.list.find((s) => s.book.id === selected) || slots.get(selected));
  const night = room.light === "Night",
    evening = room.light === "Evening",
    lift = lifted;
  return (
    <>
      <OrbitControls
        ref={controls as never}
        makeDefault
        enabled={enabled}
        enableDamping={false}
        target={undefined}
        maxPolarAngle={display ? Math.PI / 2 : 1.49}
        minPolarAngle={0.09}
        minZoom={display ? 1 : zoom * 0.58}
        maxZoom={
          friend
            ? 2200
            : display
              ? Math.max(zoom * 8, fit * (shelfZoomLimit + 0.1))
              : zoom * 10
        }
        onStart={() => {
          target.current = null;
        }}
      />
      <hemisphereLight
        args={[
          night ? "#8c9fe9" : "#fffaf1",
          night ? "#aa7877" : "#ecc8b6",
          night ? 0.99 : evening ? 1.16 : 1.61,
        ]}
      />
      <directionalLight
        position={[-3.4, 7, 3.5]}
        intensity={night ? 0.63 : 1.84}
        color={night ? "#a3baff" : evening ? "#ffad67" : "#fff0d2"}
        castShadow={!low}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={19}
        shadow-bias={-0.00032}
        shadow-normalBias={0.008}
        shadow-radius={3}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight
        position={[-2.95, 3, 0]}
        color={night ? "#93befe" : evening ? "#ffad64" : "#fff0cd"}
        intensity={night ? 3.6 : evening ? 7 : 11}
        distance={7}
      />
      {!low && (
        <directionalLight
          position={[4, 4, -3]}
          intensity={night ? 0.38 : 0.52}
          color={evening ? "#ffd298" : "#c2ddff"}
        />
      )}
      {night && room.paper === "Stone" && (
        <directionalLight
          position={[3.8, 3, 5.1]}
          color="#f9d5bc"
          intensity={1.06}
        />
      )}
      {friend && (
        <pointLight
          position={[friend.x, friend.y + 2.3, friend.z + 1.4]}
          color="#ffe0b2"
          intensity={night ? 6 : 2}
          distance={5}
        />
      )}
      {night && (
        <pointLight
          position={[0, 3.8, -0.84]}
          color="#ffb959"
          intensity={6.5}
          distance={6}
        />
      )}
      <Model object={roomModel} />
      <Breeze
        room={room}
        seated={!!seat}
        still={
          !!room.still ||
          low ||
          !!selected ||
          !!display ||
          editing ||
          !!friend ||
          !!props.obscured
        }
      />
      {room.items
        .filter((i) => i.kind === "fire" && !i.off)
        .slice(0, 2)
        .map((f) => (
          <pointLight
            key={"hearth" + f.id}
            position={[
              f.x + Math.sin((f.angle * Math.PI) / 180) * f.scale,
              f.y + 0.72 * f.scale,
              f.z + Math.cos((f.angle * Math.PI) / 180) * f.scale,
            ]}
            color="#ff913e"
            distance={3.7 * f.scale}
            intensity={night ? 3.1 : 1.64}
          />
        ))}
      {seat && chair && (
        <Chair
          seat={seat}
          room={room}
          item={chair}
          low={low}
          obscured={!!props.obscured}
        />
      )}
      {!display &&
        !friend &&
        !selected &&
        (room.weather === "Rain" ||
          room.weather === "Snow" ||
          room.weather === "Storm") && (
          <Weather
            snow={room.weather === "Snow"}
            storm={room.weather === "Storm"}
            still={low || !!room.still || !!props.obscured || editing}
          />
        )}
      {garland && <Model object={garland} />}
      {display && (
        <pointLight
          position={[0, display.item.height * 0.76, 0.48]}
          intensity={night ? 12 : 6}
          color="#ffdfb8"
          distance={7}
        />
      )}
      {lift && (
        <mesh position={[0, 0, 0]} renderOrder={998} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
          <shaderMaterial
            depthWrite={false}
            depthTest={false}
            transparent
            vertexShader="void main(){gl_Position=vec4(position.xy,0.,1.);}"
            fragmentShader="void main(){gl_FragColor=vec4(.06,.035,.02,.55);}"
          />
        </mesh>
      )}
      {room.items
        .filter((o) => o.kind === "lamp" && !o.off)
        .map((o) => (
          <pointLight
            key={o.id}
            position={[o.x, 2.26 * o.scale, o.z]}
            color="#ffb051"
            intensity={night ? 10 : 3}
            distance={4.9}
          />
        ))}
      {grouped.map(({ item, list }) => (
        <group
          key={item.id}
          visible={
            item.id !== seat?.id &&
            item.id !== seat?.pet &&
            (!friend || !blocksVisit(item, friend))
          }
        >
          <Things item={item} slots={list} props={props} down={down} />
        </group>
      ))}
      {lift && <Lift key={lift.book.id} slot={lift} onCover={props.covers} />}
    </>
  );
}
function blocksVisit(item: Item, pet: Item) {
  if (item === pet || item.kind === "rug" || item.id === pet.parent)
    return false;
  const dz = item.z - pet.z;
  const width =
    (onShelf(item.kind) ? item.width : Math.max(spec(item).w, spec(item).d)) *
    item.scale;
  const top =
    item.y + (onShelf(item.kind) ? item.height : spec(item).h) * item.scale;
  return (
    dz > 0 &&
    Math.abs(item.x - pet.x - dz * Math.tan(visitAngle)) <
      width / 2 + 0.6 * pet.scale &&
    top > pet.y + dz * 0.45
  );
}
function density() {
  return pixelRatio(
    window.innerWidth,
    window.innerHeight,
    window.devicePixelRatio,
    window.matchMedia("(pointer: coarse)").matches,
  );
}
export default function Scene(props: SceneProps) {
  const [ratio, setRatio] = useState(density);
  useEffect(() => {
    const resize = () => setRatio(density());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return (
    <Canvas
      key={String(props.low)}
      orthographic
      camera={{ position: [8, 9.35, 13], near: 0.01, far: 100 }}
      shadows={props.low ? false : "soft"}
      frameloop="demand"
      dpr={props.low ? 0.875 : ratio}
      gl={{ antialias: !props.low, preserveDrawingBuffer: true, alpha: true }}
    >
      <Inside {...props} />
    </Canvas>
  );
}
