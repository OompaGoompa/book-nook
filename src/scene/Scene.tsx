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
import { type Item, type Room, onShelf } from "../model";
import { world, type Slot } from "../layout";
import { shell } from "./room";
import { model } from "./models";
import { spec } from "../placement";
import { clean } from "./shapes";
import { Books, Lift } from "./Books";
export type View = { action: "home" | "in" | "out" | "find"; target?: string };
export interface SceneProps {
  covers: () => void;
  room: Room;
  slots: Map<string, Slot>;
  low: boolean;
  view: View;
  selected?: string;
  matched?: Set<string>;
  open: (id: string) => void;
  editing: boolean;
  pick: (item: Item) => void;
  move: (item: Item, x: number, z: number) => void;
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
  const obj = useMemo(() => model(item), [item]);
  return (
    <group
      userData={{ shelf: onShelf(item.kind) ? item : null }}
      position={[item.x, item.y, item.z]}
      rotation-y={(item.angle * Math.PI) / 180}
      scale={item.scale}
      onPointerDown={(e) => down(e, item)}
    >
      {item.model ? <Custom source={item.model} /> : <Model object={obj} />}
      {props.editing && props.chosen === item.id && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.068}>
          <ringGeometry args={[0.677, 0.717, 64]} />
          <meshBasicMaterial color="#ffce66" transparent depthTest={false} />
        </mesh>
      )}
      {onShelf(item.kind) && (
        <Books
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
  const [focused, focus] = useState<string>();
  const controls = useRef<Controls>(null!);
  const base = Math.min(
    (size.height - (size.width < 700 ? 164 : 119)) / 9.32,
    (size.width - 20) / 10.95,
  );
  const zoom = Math.max(19, base);
  const target = useRef<{
    aim: T.Vector3;
    zoom: number;
    position: T.Vector3;
  } | null>(null);
  const roomModel = useMemo(
    () => shell(room.wall, room.floor, room.light),
    [room.wall, room.floor, room.light],
  );
  const aim = () => new T.Vector3(0, size.width < 700 ? 2.14 : 1.97, 0);
  const home = () => ({
    aim: aim(),
    zoom,
    position: aim().add(new T.Vector3(8, 7.35, 13)),
  });
  useLayoutEffect(() => {
    const v = home();
    camera.position.copy(v.position);
    camera.zoom = v.zoom;
    camera.lookAt(v.aim);
    camera.updateProjectionMatrix();
    if (controls.current) controls.current.target.copy(v.aim);
    target.current = null;
    invalidate();
  }, [size, room.id]);
  useEffect(() => {
    const s = view.target && slots.get(view.target);
    if (view.action === "home") focus(undefined);
    if (view.action === "find" && s) {
      focus(s.shelf.id);
      const aim = new T.Vector3(...world(s.shelf, s.position));
      target.current = {
        aim,
        zoom: zoom * 3.35,
        position: new T.Vector3(...world(s.shelf, [0, 1, 13]))
          .sub(new T.Vector3(s.shelf.x, s.shelf.y, s.shelf.z))
          .add(aim),
      };
    } else if (view.action === "home") target.current = home();
    else
      target.current = {
        position: camera.position.clone(),
        aim: controls.current.target.clone(),
        zoom: T.MathUtils.clamp(
          camera.zoom * (view.action === "in" ? 1.38 : 0.73),
          zoom * 0.58,
          zoom * 8,
        ),
      };
    invalidate();
  }, [view]);
  useFrame(() => {
    const v = target.current;
    if (!v) return;
    camera.position.lerp(v.position, 0.24);
    controls.current.target.lerp(v.aim, 0.24);
    camera.zoom = T.MathUtils.lerp(camera.zoom, v.zoom, 0.24);
    camera.updateProjectionMatrix();
    controls.current.update();
    if (
      Math.abs(camera.zoom - v.zoom) < 0.05 &&
      camera.position.distanceTo(v.position) < 0.01
    )
      target.current = null;
    else invalidate();
  });
  const drag = useRef<{
    x: number;
    y: number;
    i: Item;
    s?: Slot;
    offset: T.Vector3;
  } | null>(null);
  function down(e: ThreeEvent<PointerEvent>, i: Item, s?: Slot) {
    if (e.button !== 0 || (!editing && !s) || selected) return;
    e.stopPropagation();
    document.body.style.cursor = "grabbing";
    controls.current.enabled = false;
    const p = e.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -i.y),
      new T.Vector3(),
    );
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      i,
      s: editing ? undefined : s,
      offset: (p || new T.Vector3()).sub(new T.Vector3(i.x, i.y, i.z)),
    };
  }
  useEffect(() => {
    const ghost = document.createElement("div");
    ghost.className = "drag-label";
    function preview(e: PointerEvent) {
      const d = drag.current;
      if (!d || Math.hypot(d.x - e.clientX, d.y - e.clientY) < 6) return;
      if (!ghost.isConnected) document.body.appendChild(ghost);
      ghost.textContent = d.s?.book.title || spec(d.i).title;
      ghost.style.left = e.clientX + "px";
      ghost.style.top = e.clientY + "px";
    }
    function stop(e: PointerEvent) {
      ghost.remove();
      document.body.style.cursor = "";
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      controls.current.enabled = true;
      if (e.type === "pointercancel") return;
      const { x, y, i, s } = d;
      if (Math.hypot(x - e.clientX, y - e.clientY) < 6) {
        if (s) props.open(s.book.id);
        else props.pick(i);
        return;
      }
      const b = gl.domElement.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - b.left)) / b.width - 1,
          1 - (2 * (e.clientY - b.top)) / b.height,
        ),
        camera,
      );
      if (s) {
        for (const hit of ray.intersectObjects(scene.children, true)) {
          let obj: T.Object3D | null = hit.object;
          while (obj && !obj.userData.shelf) obj = obj.parent;
          if (!obj) continue;
          const sh = obj.userData.shelf as Item,
            loc = obj.worldToLocal(hit.point.clone());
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
          props.drop(s.book.id, sh, row, before?.book.id);
          break;
        }
      } else {
        const v = ray.ray
          .intersectPlane(
            new T.Plane(new T.Vector3(0, 1, 0), -i.y),
            new T.Vector3(),
          )
          ?.sub(d.offset);
        if (spec(i).wall) {
          const point = ray.ray.intersectPlane(
            new T.Plane(new T.Vector3(0, 0, 1), -i.z),
            new T.Vector3(),
          );
          if (point)
            props.move(
              { ...i, y: Math.max(0.01, point.y - (spec(i).h * i.scale) / 2) },
              point.x,
              i.z,
            );
        } else if (v) props.move(i, v.x, v.z);
      }
    }
    window.addEventListener("pointermove", preview);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      ghost.remove();
      window.removeEventListener("pointermove", preview);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [props]);
  const grouped = useMemo(
    () =>
      room.items.map((i) => ({
        item: i,
        list: [...slots.values()].filter(
          (s) => s.shelf.id === i.id && selected !== s.book.id,
        ),
      })),
    [slots, room.items, selected],
  );
  const night = room.light === "Night",
    evening = room.light === "Evening",
    lift = selected && slots.get(selected);
  return (
    <>
      <OrbitControls
        ref={controls as never}
        makeDefault
        enableDamping={false}
        target={undefined}
        maxPolarAngle={1.49}
        minPolarAngle={0.09}
        minZoom={zoom * 0.58}
        maxZoom={zoom * 8}
        onStart={() => {
          target.current = null;
          focus(undefined);
        }}
      />
      <hemisphereLight
        args={[
          night ? "#849bea" : "#fffaf1",
          "#ffd9bb",
          night ? 1.07 : evening ? 1.28 : 2.01,
        ]}
      />
      <directionalLight
        position={[-3.4, 7, 3.5]}
        intensity={night ? 0.61 : 1.69}
        color={night ? "#a3baff" : evening ? "#ffad67" : "#fff0d2"}
        castShadow={!low}
        shadow-mapSize={[1536, 1536]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.012}
        shadow-radius={3}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight
        position={[-2.95, 3, 0]}
        color="#ffebbf"
        intensity={night ? 0 : evening ? 4 : 8}
        distance={6}
      />
      {night && (
        <pointLight
          position={[0, 3.8, -0.84]}
          color="#ffb959"
          intensity={6.5}
          distance={6}
        />
      )}
      <Model object={roomModel} />
      {room.items
        .filter((o) => o.kind === "lamp")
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
          visible={!focused || editing || item.id === focused}
          key={item.id}
        >
          <Things item={item} slots={list} props={props} down={down} />
        </group>
      ))}
      {lift && <Lift key={lift.book.id} slot={lift} onCover={props.covers} />}
    </>
  );
}
export default function Scene(props: SceneProps) {
  return (
    <Canvas
      key={String(props.low)}
      orthographic
      camera={{ position: [8, 9.35, 13], near: 0.01, far: 100 }}
      shadows={props.low ? false : "soft"}
      frameloop="demand"
      dpr={props.low ? 0.875 : [1.35, 2]}
      gl={{ antialias: !props.low, preserveDrawingBuffer: true, alpha: true }}
    >
      <Inside {...props} />
    </Canvas>
  );
}
