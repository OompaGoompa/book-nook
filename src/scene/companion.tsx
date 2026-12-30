import * as T from "three";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { builder, shade, type Shapes } from "./shapes";
import { perch, position, type Outing } from "../roam";
import { place } from "../placement";
import type { Item, Room } from "../model";
import { isPet, type Species, type Visit } from "../companions";

const cream = "#ffebc8",
  ink = "#301d21",
  blush = "#f69683";
export function drawPet(
  b: Shapes,
  color: string,
  species: Species,
  wearable?: Item["wearable"],
) {
  const husky = species === "husky",
    otter = species === "otter",
    rabbit = species === "bunny",
    panda = species === "panda",
    raccoon = species === "raccoon",
    fox = species === "fox",
    dog = species === "dog",
    cat = species === "cat";
  const mask = "#392f34";
  const boots = husky ? cream : fox || panda || raccoon ? mask : color;
  const dark = shade(color, 0.49);
  const head = builder(),
    tail = builder(),
    eyes = builder(),
    smile = builder();
  const { ball, line } = head;
  b.ball(color, 0.076, 0.252, -0.035, 0.503, 0.257, 0.38);
  b.ball(cream, 0.02, 0.178, 0.073, 0.413, 0.171, 0.329);
  for (const d of [-1, 1]) {
    const paw = builder();
    paw.ball(boots, 0, -0.047, 0.059, 0.187, 0.139, 0.21);
    paw.ball(
      boots === mask ? boots : cream,
      0,
      -0.091,
      0.185,
      0.136,
      0.093,
      0.15,
    );
    paw.ball(blush, 0, -0.171, 0.19, 0.064, 0.018, 0.06);
    for (const k of [-1, 1])
      paw.ball("#deac89", k * 0.035, -0.096, 0.327, 0.01, 0.029, 0.008);
    const foot = paw.finish();
    foot.name = d > 0 ? "paw" : "otherPaw";
    foot.position.set(0.345 * d, 0.19, 0.1);
    b.group.add(foot);
    ball(color, 0.147 * d, -0.039, 0, 0.19, 0.181, 0.218);
    if (husky) {
      ball(
        "#fff5e4",
        d * 0.136,
        -0.036,
        0.164,
        0.155,
        0.125,
        0.066,
        0,
        0,
        d * 0.34,
      );
      ball(cream, d * 0.034, 0.03, 0.188, 0.048, 0.135, 0.043, 0, 0, d * 0.15);
    }
    if (otter) {
      ball("#eac395", d * 0.079, -0.081, 0.18, 0.145, 0.107, 0.071);
      for (let k = 0; k < 3; k++)
        line(
          "#48302c",
          0.005,
          [d * 0.14, -0.07 - k * 0.03, 0.235],
          [d * 0.24, -0.066 - k * 0.037, 0.233],
          [d * 0.323, -0.043 - k * 0.052, 0.21],
        );
    }
    if (fox)
      ball(
        cream,
        0.152 * d,
        -0.083,
        0.131,
        0.181,
        0.092,
        0.082,
        0,
        0,
        d * 0.32,
      );
    if (panda || raccoon) {
      if (raccoon)
        ball(cream, 0.15 * d, 0.054, 0.182, 0.15, 0.066, 0.03, 0, 0, -d * 0.22);
      ball(
        mask,
        0.147 * d,
        -0.003,
        0.19,
        raccoon ? 0.151 : 0.102,
        raccoon ? 0.081 : 0.127,
        0.045,
        0,
        0,
        d * 0.39,
      );
    }
    ball(cream, d * 0.064, -0.086, 0.227, 0.093, 0.073, 0.051);
    const x = 0.138 * d;
    if (husky) eyes.ball("#53acd3", x, 0.006, 0.225, 0.057, 0.065, 0.033);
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
    if (fox || husky) {
      ear.tube(mask, 0, 0.104, 0, 0.01, 0.274, 0.152, 0, 0, 5);
      ear.tube(color, 0, 0.063, 0, 0.041, 0.212, 0.158, 0, 0, 5);
      ear.tube(cream, 0, 0.059, 0.064, 0.007, 0.163, 0.091, 0, 0, 5);
    } else if (otter) {
      ear.ball(color, 0, 0, 0, 0.078, 0.068, 0.044);
      ear.ball(dark, 0, 0, 0.033, 0.05, 0.043, 0.022);
    } else if (panda || raccoon) {
      ear.ball(panda ? mask : color, 0, 0.024, 0, 0.124, 0.126, 0.076);
      ear.ball(panda ? "#946868" : mask, 0, 0.03, 0.044, 0.078, 0.082, 0.04);
    } else if (cat) {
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
    dog || panda || fox || raccoon || husky || otter ? ink : "#783c3c",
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
  else if (panda) tail.ball(mask, 0.068, 0.037, 0.016, 0.113);
  else if (husky) {
    for (let k = 0; k < 11; k++) {
      const a = k * 0.41;
      tail.ball(
        k > 7 ? cream : color,
        0.22 * Math.sin(a),
        0.2 - 0.198 * Math.cos(a),
        -0.016 * k,
        0.106,
        0.1,
        0.083,
      );
    }
  } else if (otter) {
    tail.line(
      dark,
      0.093,
      [0, 0, 0],
      [0.23, 0.022, -0.09],
      [0.32, 0.083, 0.018],
      [0.37, 0.095, 0.177],
    );
  } else if (fox || raccoon) {
    for (let j = 0; j < 7; j++) {
      const c = fox ? (j >= 5 ? cream : color) : j % 2 === 0 ? mask : color;
      const radius = 0.085 + 0.042 * Math.sin((j * Math.PI) / 6);
      tail.ball(
        c,
        0.101 * Math.sin(j * 0.42),
        0.073 * j,
        -0.024 * j,
        radius,
        0.102,
        radius,
      );
    }
  } else {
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
  if (wearable === "Explorer" || wearable === "Sailor") {
    const trail = wearable === "Explorer",
      coat = trail ? "#20625a" : "#253d68",
      stripe = trail ? "#f3b13f" : "#fff6d8";
    b.ball(coat, 0.1, 0.277, -0.073, 0.432, 0.268, 0.378);
    for (let j = 0; j < 3; j++)
      b.ball(
        stripe,
        0.12 + j * 0.104,
        0.299,
        -0.074,
        0.037,
        0.273 - j * j * 0.013,
        0.386 - j * j * 0.016,
      );
    b.ball(coat, -0.13, 0.329, 0.125, 0.328, 0.109, 0.303);
    b.ball(stripe, -0.101, 0.252, 0.448, 0.072, 0.079, 0.026);
    b.ball("#b95b32", -0.101, 0.25, 0.468, 0.039, 0.042, 0.017);
    if (!trail) {
      head.tube("#fff6dc", 0, 0.272, -0.02, 0.166, 0.082, 0.141);
      head.tube(coat, 0, 0.234, -0.02, 0.145, 0.03);
      head.ball("#ce5037", 0, 0.329, -0.02, 0.047);
    } else {
      b.box("#934426", 0.392, 0.378, 0.175, 0.228, 0.213, 0.169, 0.048);
      b.box("#d27f42", 0.392, 0.405, 0.252, 0.22, 0.101, 0.051, 0.02);
      b.ball(stripe, 0.392, 0.39, 0.279, 0.028);
    }
  }
  if (wearable === "Scarf") {
    b.ball("#26658b", -0.158, 0.321, 0.157, 0.309, 0.105, 0.257);
    for (let j = 0; j < 3; j++)
      b.box(
        j === 1 ? "#f8be56" : "#215071",
        -0.054,
        0.306 - j * 0.068,
        0.412,
        0.136,
        0.072,
        0.049,
        0.012,
        -0.18,
      );
  }
  if (wearable === "Bow") {
    for (const d of [-1, 1])
      ball(
        "#c64248",
        0.167 + d * 0.083,
        0.173,
        0.162,
        0.095,
        0.067,
        0.045,
        0,
        0,
        d * 0.26,
      );
    ball("#ffc15c", 0.167, 0.172, 0.195, 0.044);
  }
  if (wearable === "Crown") {
    head.tube("#edaa30", 0, 0.202, 0.045, 0.144, 0.086, 0.134);
    for (let j = 0; j < 6; j++) {
      const x = 0.112 * Math.cos((j * Math.PI) / 3),
        z = 0.045 + 0.112 * Math.sin((j * Math.PI) / 3);
      head.tube("#ffcb48", x, 0.271, z, 0.005, 0.104, 0.054);
      ball("#ffe5a1", x, 0.326, z, 0.021);
    }
    ball("#26a992", 0, 0.217, 0.184, 0.03, 0.038, 0.023);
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

// Only one floor pet explores at a time. Sample the path with the editor's collision rules.
function path(room: Room, item: Item) {
  const angle = Math.random() * Math.PI * 2;
  for (let j = 0; j < 8; j++) {
    const a = angle + (j * Math.PI) / 4;
    const dx = Math.sin(a) * 0.9,
      dz = Math.cos(a) * 0.9;
    let clear = true;
    for (let step = 1; step <= 9; step++) {
      const x = item.x + (step * dx) / 9,
        z = item.z + (step * dz) / 9;
      const point = place(room, { ...item, x, z }, false)?.items.find(
        (i) => i.id === item.id,
      );
      if (!point || point.y > 0 || point.x !== x || point.z !== z) {
        clear = false;
        break;
      }
    }
    if (clear) return { dx, dz };
  }
  return { dx: 0, dz: 0 };
}
export function Companion({
  object,
  playmate,
  trip,
  happy,
  visit,
  item,
  room,
  active,
  resting,
}: {
  object: T.Group;
  trip?: Outing;
  playmate?: Outing;
  happy?: boolean;
  item: Item;
  room: Room;
  active: boolean;
  resting: boolean;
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
      paw: bone("paw"),
      other: bone("otherPaw"),
      right: bone("right"),
      left: bone("left"),
      sleep: bone("sleep"),
      eyes: bone("eyes"),
    };
  }, [object]);
  const [idle, choose] = useState<Visit["reaction"]>();
  const walk = useRef({ dx: 0, dz: 0 });
  const action =
    visit?.reaction ??
    (happy
      ? "Dance"
      : trip
        ? "Wake"
        : resting
          ? "Nap"
          : active
            ? idle
            : undefined);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useLayoutEffect(() => {
    choose(undefined);
    walk.current = { dx: 0, dz: 0 };
    object.position.set(0, 0, 0);
    if (reduced || !active || resting || trip || happy) return;
    const residents = room.items.filter((o) => isPet(o) && !o.parent);
    const rank = residents.findIndex((o) => o.id === item.id);
    const habits: Visit["reaction"][] =
      item.nature === "Playful"
        ? ["Play", "Dance", "Wake", "Play", "Pet"]
        : item.nature === "Sleepy"
          ? ["Nap", "Pet", "Nap", "Wake", "Nap"]
          : ["Wake", "Play", "Wake", "Pet", "Nap"];
    let n = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      // Offset each resident's walk. All other reactions stay in place.
      const cycle = n++;
      const activity = habits[(cycle + rank) % habits.length];
      const mode =
        room.light === "Night" && cycle % 2 === 0
          ? "Nap"
          : activity === "Wake" && cycle % residents.length !== rank
            ? "Pet"
            : activity;
      const step = mode === "Wake" ? path(room, item) : { dx: 0, dz: 0 };
      const rotation = (item.angle * Math.PI) / 180;
      walk.current = {
        dx: step.dx * Math.cos(rotation) - step.dz * Math.sin(rotation),
        dz: step.dz * Math.cos(rotation) + step.dx * Math.sin(rotation),
      };
      choose(mode);
    }, 18000);
    return () => clearInterval(timer);
  }, [object, active, room, item, resting, reduced, trip, happy]);
  const departure = useRef(0);
  useLayoutEffect(() => {
    departure.current = performance.now();
  }, [trip, playmate]);
  useLayoutEffect(() => {
    elapsed.current = action ? 0 : 5;
    invalidate();
  }, [visit, object, invalidate, action, trip, happy]);
  useFrame((_, dt) => {
    const journey = trip ? Math.max(1, trip.distance * 0.7) : 0;
    const duration = trip
      ? journey * 2 + 5
      : action === "Wake" && !visit
        ? 4.8
        : action === "Play" || action === "Dance"
          ? 2.9
          : 1.85;
    const t = (elapsed.current = Math.min(
      duration,
      trip
        ? (performance.now() - departure.current) / 1000
        : elapsed.current + Math.min(dt, 0.065),
    ));
    const u = t / duration,
      wave = Math.sin(u * Math.PI),
      power = reduced ? 0 : wave;
    const visiting =
      trip && t >= journey && (trip.stay || t <= duration - journey);
    const sleep = action === "Nap" || !!(visiting && perch(trip.kind));
    const play =
      visiting &&
      (trip.kind === "toy" ||
        trip.kind === "mouse" ||
        room.items.some((o) => o.id === trip.target && isPet(o)));
    const snack = visiting && trip.kind === "bowl";
    const stroll =
      action === "Wake" && !visit && !reduced ? Math.sin(u * Math.PI) ** 2 : 0;
    const step = Math.sin(14 * t) * (trip ? (visiting ? 0 : wave) : stroll);
    object.position.set(
      (stroll * walk.current.dx) / item.scale,
      Math.abs(step) * 0.034,
      (stroll * walk.current.dz) / item.scale,
    );
    object.rotation.y = 0;
    if (trip) {
      const pct = Math.min(
        1,
        (trip.stay ? t : Math.min(t, duration - t)) / journey,
      );
      const pt = position(trip, pct),
        a = (item.angle * Math.PI) / 180,
        dx = pt.x - item.x,
        dz = pt.z - item.z;
      object.position.set(
        (dx * Math.cos(a) - dz * Math.sin(a)) / item.scale,
        pt.y / item.scale + Math.abs(step) * 0.042,
        (dz * Math.cos(a) + dx * Math.sin(a)) / item.scale,
      );
      const at = room.items.find((o) => o.id === trip.target);
      if (at && (snack || play))
        object.rotation.y = Math.atan2(at.x - pt.x, at.z - pt.z) - a;
      if (at && sleep) object.rotation.y = (at.angle * Math.PI) / 180 - a;
      if (!visiting && t > 0 && t < duration) {
        const next = position(
          trip,
          Math.max(0, Math.min(1, pct + (t < journey ? 0.012 : -0.012))),
        );
        const yaw = Math.atan2(next.x - pt.x, next.z - pt.z) - a;
        object.rotation.y =
          Math.atan2(Math.sin(yaw), Math.cos(yaw)) *
          Math.min(1, t * 4, (duration - t) * 4);
      }
    }
    let beat = action === "Dance" || play ? Math.sin(14 * t) * power : 0;
    if (playmate && !reduced) {
      const arrival = Math.max(1, playmate.distance * 0.7);
      const clock = (performance.now() - departure.current) / 1000;
      const at = position(playmate, Math.min(1, clock / arrival));
      const angle =
        Math.atan2(at.x - item.x, at.z - item.z) - (item.angle * Math.PI) / 180;
      object.rotation.y =
        Math.atan2(Math.sin(angle), Math.cos(angle)) *
        Math.min(1, clock * 2, Math.max(0, (arrival + 5.7 - clock) * 1.6));
      beat =
        clock > arrival && clock < arrival + 5
          ? Math.sin((clock - arrival) * 10) * 0.72
          : 0;
      if (clock < arrival + 5.7) invalidate();
    }
    const high = action === "High five" ? Math.min(1, power * 1.6) : 0;
    rig.paw.rotation.x = -1.84 * high - 0.83 * Math.max(0, beat);
    rig.paw.rotation.z = 0.31 * high * Math.sin(t * 13);
    rig.paw.position.y = 0.19 + 0.21 * high + Math.max(0, step) * 0.06;
    rig.other.position.y = 0.19 + Math.max(0, -step) * 0.06;
    rig.other.rotation.x = 0.83 * Math.min(0, beat);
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
        : action === "Treat" || snack
          ? power * (0.2 + 0.16 * Math.sin(24 * t))
          : -0.1 * power,
      0.13 + 0.76 * tracking,
      sleep ? 0.14 : power * 0.22 * Math.sin(t * 6) + beat * 0.34,
    );
    rig.head.position.y = sleep
      ? 0.287
      : 0.43 +
        power *
          (snack
            ? -0.119 + 0.046 * Math.sin(14 * t)
            : action === "Treat"
              ? -0.064
              : 0.043) +
        0.06 * Math.abs(beat);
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
