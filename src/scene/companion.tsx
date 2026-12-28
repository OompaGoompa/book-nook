import * as T from "three";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { builder, shade, type Shapes } from "./shapes";
import type { Species, Visit } from "../companions";

const cream = "#ffebc8",
  ink = "#301d21",
  blush = "#f69683";
export function drawPet(b: Shapes, color: string, species: Species) {
  const rabbit = species === "bunny",
    dog = species === "dog",
    cat = species === "cat";
  const dark = shade(color, 0.49);
  const head = builder(),
    tail = builder(),
    eyes = builder(),
    smile = builder();
  const { ball, line } = head;
  b.ball(color, 0.076, 0.252, -0.035, 0.503, 0.257, 0.38);
  b.ball(cream, 0.02, 0.178, 0.073, 0.413, 0.171, 0.329);
  for (const d of [-1, 1]) {
    b.ball(color, 0.345 * d, 0.143, 0.159, 0.202, 0.139, 0.21);
    b.ball(cream, 0.345 * d, 0.099, 0.285, 0.136, 0.093, 0.15);
    for (const k of [-1, 1])
      b.ball(
        "#deac89",
        0.345 * d + k * 0.035,
        0.094,
        0.427,
        0.01,
        0.029,
        0.008,
      );
    ball(color, 0.147 * d, -0.039, 0, 0.19, 0.181, 0.218);
    ball(cream, d * 0.064, -0.086, 0.227, 0.093, 0.073, 0.051);
    const x = 0.138 * d;
    eyes.ball(ink, x, 0.006, 0.225, 0.048, 0.058, 0.032);
    eyes.ball("#fffdf0", x - 0.012, 0.026, 0.253, 0.014);
    smile.line(
      ink,
      0.013,
      [x - 0.05, -0.004, 0.222],
      [x, 0.023, 0.241],
      [x + 0.05, -0.004, 0.22],
    );
    ball(blush, 0.204 * d, -0.065, 0.197, 0.041, 0.017, 0.012, 0, 0.31 * d);
    line(
      ink,
      0.008,
      [0, -0.085, 0.278],
      [0.032 * d, -0.111, 0.278],
      [0.064 * d, -0.103, 0.276],
    );
    const ear = builder();
    if (cat) {
      ear.tube(color, 0, 0.057, 0, 0.014, 0.235, 0.16, 0, 0, 4);
      ear.tube(blush, 0, 0.05, 0.047, 0.006, 0.144, 0.086, 0, 0, 4);
      for (const y of [-0.064, -0.102])
        line(
          "#76472e",
          0.006,
          [0.137 * d, y, 0.23],
          [0.245 * d, y, 0.236],
          [0.345 * d, y * 1.2, 0.22],
        );
    } else if (dog) {
      ear.ball(
        shade(dark, 0.68),
        0.075 * d,
        -0.125,
        0.115,
        0.107,
        0.233,
        0.084,
        d * 0.29,
      );
      ear.ball(dark, 0.109 * d, -0.238, 0.138, 0.111, 0.138, 0.076);
    } else {
      ear.ball(color, 0, 0.145, 0, 0.092, 0.239, 0.075);
      ear.ball(blush, 0, 0.16, 0.045, 0.052, 0.176, 0.035);
    }
    const e = ear.finish();
    e.name = d < 0 ? "left" : "right";
    e.position.set(
      d * (rabbit ? 0.115 : dog ? 0.281 : 0.187),
      dog ? 0.16 : 0.193,
      -0.02,
    );
    head.group.add(e);
  }
  ball(color, 0, 0.037, -0.012, 0.318, 0.259, 0.258);
  ball(
    dog ? ink : "#783c3c",
    0,
    -0.058,
    0.274,
    dog ? 0.065 : 0.035,
    dog ? 0.045 : 0.025,
    0.025,
  );
  if (cat) {
    for (const i of [-1, 0, 1]) {
      ball(
        dark,
        0.071 * i,
        0.227,
        0.142,
        0.02,
        0.068,
        0.03,
        -0.18 * i,
        0,
        -0.55,
      );
      b.ball(dark, 0.16 + 0.108 * i, 0.467, -0.052, 0.03, 0.044, 0.127);
    }
  }
  if (dog) {
    ball("#ea807a", 0, -0.137, 0.264, 0.04, 0.045, 0.016);
    ball(cream, 0, 0.06, 0.216, 0.051, 0.134, 0.032, 0, 0, -0.16);
    for (const d of [-1, 1])
      ball(cream, 0.14 * d, 0.096, 0.207, 0.04, 0.019, 0.019, -d * 0.12);
  }
  if (rabbit) tail.ball(cream, 0.11, 0.046, 0.03, 0.142);
  else {
    tail.line(
      color,
      0.071,
      [0, 0, 0],
      [0.13, 0.045, 0],
      [0.207, 0.176, 0],
      [0.17, 0.319, 0.045],
    );
    tail.ball(cream, 0.17, 0.323, 0.045, 0.077, 0.093, 0.076);
  }
  const h = head.finish(),
    t = tail.finish(),
    awake = eyes.finish(),
    rest = smile.finish();
  h.name = "head";
  t.name = "tail";
  awake.name = "eyes";
  rest.name = "sleep";
  rest.visible = false;
  h.add(awake, rest);
  h.position.set(-0.175, 0.43, 0.174);
  t.position.set(0.411, 0.19, -0.107);
  b.group.add(h, t);
}

// Animate only for a visit. At rest the demand renderer goes back to sleep.
export function Companion({
  object,
  visit,
}: {
  object: T.Group;
  visit?: Visit;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const elapsed = useRef(5);
  const toy = useRef<T.Group>(null!);
  const rig = useMemo(() => {
    const bone = (n: string) => object.getObjectByName(n)!;
    return {
      head: bone("head"),
      tail: bone("tail"),
      right: bone("right"),
      left: bone("left"),
      sleep: bone("sleep"),
      eyes: bone("eyes"),
    };
  }, [object]);
  const action = visit?.reaction;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useLayoutEffect(() => {
    elapsed.current = visit ? 0 : 5;
    invalidate();
  }, [visit, object, invalidate]);
  useFrame((_, dt) => {
    const duration = action === "Play" ? 2.9 : 1.85;
    const t = (elapsed.current = Math.min(
      duration,
      elapsed.current + Math.min(dt, 0.065),
    ));
    const u = t / duration,
      wave = Math.sin(u * Math.PI),
      power = reduced ? 0 : wave;
    const sleep = action === "Nap";
    const shut =
      sleep ||
      (action === "Pet" && u < 0.9) ||
      (action === "Treat" && u > 0.33 && u < 0.94);
    rig.eyes.visible = !shut;
    rig.sleep.visible = shut;
    const tracking = action === "Play" ? Math.sin(u * 4 * Math.PI) * power : 0;
    rig.head.rotation.set(
      sleep
        ? 0.23
        : action === "Treat"
          ? power * (0.2 + 0.16 * Math.sin(24 * t))
          : -0.1 * power,
      0.13 + 0.76 * tracking,
      sleep ? 0.14 : power * 0.22 * Math.sin(t * 6),
    );
    rig.head.position.y = sleep
      ? 0.287
      : 0.43 + power * (action === "Treat" ? -0.064 : 0.043);
    rig.tail.rotation.z = sleep ? -0.77 : 0.53 * power * Math.sin(15 * t);
    rig.left.rotation.z = 0.27 + 0.24 * power * Math.sin(t * 12);
    rig.right.rotation.z = -0.27 - 0.25 * power * Math.sin(t * 12 + 0.6);
    const prop = toy.current;
    prop.visible = u < 1 && (action === "Treat" || action === "Play");
    if (prop.visible) {
      const jump = 1 - (2 * ((u * 5) % 1) - 1) ** 2;
      prop.position.set(
        -0.12 + tracking * 0.59,
        action === "Play" ? 0.12 + 0.35 * jump * power : 0.13,
        0.705,
      );
      prop.rotation.x = power * t * 5;
      prop.scale.setScalar(reduced ? 1 : Math.min(1, wave * 4));
    }
    if (t < duration && !reduced) invalidate();
  });
  return (
    <group ref={toy} visible={false}>
      {action === "Play" ? (
        <>
          <mesh>
            <sphereGeometry args={[0.114, 20, 16]} />
            <meshStandardMaterial color="#d7534a" />
          </mesh>
          <mesh>
            <torusGeometry args={[0.11, 0.012, 8, 24]} />
            <meshStandardMaterial color="#ffe2a0" />
          </mesh>
        </>
      ) : (
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.095, 0.095, 0.052, 7]} />
          <meshStandardMaterial color="#f1b453" />
        </mesh>
      )}
    </group>
  );
}
