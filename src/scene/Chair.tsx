import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { onShelf, type Room, type Item } from "../model";
import type { Seat } from "../sanctuary";
import { builder, clean } from "./shapes";
import { model } from "./models";
import { Companion } from "./companion";
import { isPet } from "../companions";

// The overview is a cutaway. Close its open sides only while seated.
function interior(wall: string, stone: boolean) {
  const b = builder("wood");
  b.box(wall, 4.12, 2.5, 0, 0.24, 5, 6.52);
  b.box(wall, 0, 2.5, 3.16, 8.4, 5, 0.24);
  b.box(stone ? "#45435a" : "#f2dfc0", 0, 5.06, 0, 8.4, 0.15, 6.54);
  for (const y of [0.12, 1.18, 4.86]) {
    b.box("#865034", 3.93, y, 0, 0.14, 0.135, 6.2, 0.01);
    b.box("#865034", 0, y, 2.98, 8, 0.135, 0.14, 0.01);
  }
  for (let k = -3; k <= 3; k++)
    b.box(stone ? "#50333a" : "#9a5b36", k, 4.95, 0, 0.114, 0.16, 6.15, 0.015);
  for (let k = -4; k <= 4; k++) {
    b.box("#a6683c", k, 0.62, 3, 0.061, 1.1, 0.06);
    b.box("#a6683c", 3.94, 0.62, k * 0.74, 0.061, 1.1, 0.06);
  }
  const blanket = builder("cloth");
  // Only the lap throw belongs in the foreground. No separate chair in front of the eye.
  const wool = stone ? "#34335c" : "#376357",
    wheat = "#e6b970";
  blanket.box(wool, 0, -0.046, 0.08, 1.21, 0.09, 0.78, 0.043);
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.067;
    blanket.box(
      stone
        ? j % 3 === 0
          ? "#78404a"
          : "#464268"
        : j % 3 === 0
          ? "#467467"
          : "#3c695c",
      x,
      0.001,
      0.08,
      0.032,
      0.004,
      0.73,
    );
    blanket.line(
      j % 2 === 0 ? (stone ? "#c68d61" : "#567c67") : wool,
      0.008,
      [x, 0, -0.293],
      [x, -0.05, -0.323],
      [x + 0.012, -0.125, -0.324],
    );
  }
  for (const z of [-0.23, -0.202, 0.314, 0.338])
    blanket.box(wheat, 0, 0.005, z, 1.16, 0.004, 0.011);
  return { walls: b.finish(), lap: blanket.finish() };
}

// Render with a second optical camera so no chair gesture can change the saved overview.
export function Chair({
  room,
  seat,
  item,
  low,
  obscured,
}: {
  room: Room;
  seat: Seat;
  item: Item;
  low: boolean;
  obscured: boolean;
}) {
  const { size, invalidate, scene } = useThree();
  const eye = useMemo(() => new T.PerspectiveCamera(78, 1, 0.022, 30), []);
  const { walls, lap } = useMemo(
    () => interior(room.wall, room.paper === "Stone"),
    [room.wall, room.paper],
  );
  const pet = room.items.find((i) => i.id === seat.pet && isPet(i));
  const friend = useMemo(() => (pet ? model(pet) : null), [pet]);
  const shelf = room.items.find((o) => onShelf(o.kind));
  // Sit forward on the cushion. Aim at the case, including in rotated layouts.
  const angle = (item.angle * Math.PI) / 180;
  const x = T.MathUtils.clamp(
    item.x + Math.sin(angle) * 0.31 * item.scale,
    -3.32,
    3.32,
  );
  const z = T.MathUtils.clamp(
    item.z + Math.cos(angle) * 0.46 * item.scale,
    -2.32,
    2.32,
  );
  const facing = Math.atan2(x - (shelf?.x ?? 0), z - (shelf?.z ?? 0));
  const h = T.MathUtils.clamp(item.scale * 0.64 + 1.06, 1.42, 2.14);
  const yaw = useRef(0),
    pitch = useRef(0);
  const still =
    room.still || low || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [awake, wake] = useState(false);
  const body = useRef<T.Group>(null);
  useLayoutEffect(
    () => () => {
      clean(walls);
      clean(lap);
      invalidate();
    },
    [walls, lap, invalidate],
  );
  useLayoutEffect(
    () => () => {
      if (friend) clean(friend);
    },
    [friend],
  );
  useLayoutEffect(() => {
    if (obscured) return;
    const draw = () => {
      if (!document.hidden) invalidate();
    };
    window.addEventListener("bp-look", draw);
    const tick = still || !pet ? undefined : setInterval(draw, 110);
    return () => {
      clearInterval(tick);
      window.removeEventListener("bp-look", draw);
    };
  }, [invalidate, still, obscured, pet]);
  useLayoutEffect(() => {
    wake(!!seat.reaction);
    if (!seat.reaction) return;
    const id = setTimeout(() => {
      wake(false);
      invalidate();
    }, 2000);
    return () => clearTimeout(id);
  }, [seat.reaction, invalidate]);
  const visit = useMemo(
    () =>
      pet && seat.reaction
        ? { id: pet.id, tick: seat.reaction, reaction: "Pet" as const }
        : undefined,
    [seat.reaction, pet],
  );
  const aspect = size.width / size.height;
  const fov = T.MathUtils.clamp(88 / Math.sqrt(aspect * 1.95), 54, 94);
  // Keep the pet above the timer and tray at neutral gaze. In landscape the
  // controls share a line. Account for the narrower vertical field of view too.
  const controls = size.height <= 530 ? 108 : 180;
  const clearance = T.MathUtils.clamp(0.5 - controls / size.height, 0.16, 0.29);
  const lens = Math.tan(T.MathUtils.degToRad(fov / 2)) / 1.05;
  const lapDrop = 0.555 * lens * (clearance / 0.29);
  const petSize = 0.47 * lens * Math.min(1, 0.6 + clearance * 1.5);
  // Use the seated lens for texture selection as well as the final draw.
  useLayoutEffect(() => {
    scene.userData.readingEye = eye;
    return () => {
      delete scene.userData.readingEye;
    };
  }, [scene, eye]);
  useFrame((_, dt) => {
    eye.position.set(x, h, z);
    eye.aspect = aspect;
    eye.fov = fov;
    const factor = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.08) * 21);
    yaw.current += factor * (seat.gaze.x - yaw.current);
    pitch.current += factor * (seat.gaze.y - pitch.current);
    eye.zoom += (seat.gaze.zoom - eye.zoom) * factor;
    eye.rotation.set(-0.055 + pitch.current, facing + yaw.current, 0, "YXZ");
    eye.updateProjectionMatrix();
    if (body.current)
      body.current.scale.y = still
        ? 1
        : 1 + 0.024 * Math.sin(performance.now() * 0.0019);
    if (
      Math.abs(yaw.current - seat.gaze.x) +
        Math.abs(pitch.current - seat.gaze.y) +
        Math.abs(eye.zoom - seat.gaze.zoom) >
      0.001
    )
      invalidate();
  }, -1);
  useFrame(({ gl }) => gl.render(scene, eye), 1);
  return (
    <>
      <primitive object={walls} />
      <group position={[x, h, z]} rotation-y={facing}>
        <group position={[0, -lapDrop, -0.876]} scale={0.78}>
          {friend && (
            <primitive object={lap} position-z={0.28} scale-z={1.42} />
          )}
          {friend && pet && (
            <group ref={body} rotation-x={-0.22}>
              <group
                scale={petSize}
                position={[0.04, 0.012, 0.005]}
                rotation-y={0.12}
              >
                <primitive object={friend} />
                <Companion
                  item={pet}
                  room={room}
                  object={friend}
                  active={false}
                  resting={!awake}
                  visit={awake ? visit : undefined}
                />
              </group>
            </group>
          )}
        </group>
        <pointLight
          position={[-0.42, 0.29, -0.43]}
          intensity={0.59}
          distance={2.2}
          color="#ffdaa2"
        />
      </group>
    </>
  );
}
