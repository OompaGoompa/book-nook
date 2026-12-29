import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Room, Item } from "../model";
import type { Seat } from "../sanctuary";
import { builder, clean, shade } from "./shapes";
import { model } from "./models";
import { Companion } from "./companion";
import { isPet } from "../companions";

// The overview is a cutaway. Close its open sides only while seated.
function interior(wall: string, color: string, stone: boolean) {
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
  blanket.box(shade(color, 0.8), 0, -0.163, 0.16, 1.44, 0.31, 1.06, 0.145);
  for (const side of [-1, 1]) {
    blanket.box(color, side * 0.7, -0.03, 0.05, 0.212, 0.46, 1.18, 0.1);
    blanket.box(
      shade(color, 1.12),
      side * 0.7,
      0.17,
      0.05,
      0.231,
      0.1,
      1.15,
      0.048,
    );
  }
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
  const { size, invalidate } = useThree();
  const eye = useMemo(() => new T.PerspectiveCamera(78, 1, 0.022, 30), []);
  const { walls, lap } = useMemo(
    () => interior(room.wall, item.color, room.paper === "Stone"),
    [room.wall, item.color, room.paper],
  );
  const pet = room.items.find((i) => i.id === seat.pet && isPet(i));
  const friend = useMemo(() => (pet ? model(pet) : null), [pet]);
  const facing = Math.atan2(item.x + 1.9, item.z + 1.1);
  const h = T.MathUtils.clamp(item.scale * 1.92, 1.48, 2.62);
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
  useFrame(({ gl, scene }, dt) => {
    const aspect = size.width / size.height;
    const fov = T.MathUtils.clamp(88 / Math.sqrt(aspect * 1.95), 54, 94);
    eye.position.set(item.x, h, item.z);
    eye.aspect = aspect;
    eye.fov = fov;
    const factor = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.08) * 21);
    yaw.current += factor * (seat.gaze.x - yaw.current);
    pitch.current += factor * (seat.gaze.y - pitch.current);
    eye.zoom += (seat.gaze.zoom - eye.zoom) * factor;
    eye.rotation.set(-0.05 + pitch.current, facing + yaw.current, 0, "YXZ");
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
    gl.render(scene, eye);
  }, 1);
  return (
    <>
      <primitive object={walls} />
      <group position={[item.x, h, item.z]} rotation-y={facing}>
        <group position={[0, -0.635, -1.08]}>
          <primitive object={lap} />
          {friend && pet && (
            <group ref={body}>
              <group
                scale={0.464}
                position={[0, 0.012, -0.035]}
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
