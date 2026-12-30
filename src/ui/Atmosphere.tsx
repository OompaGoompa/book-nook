import { useEffect, useState } from "react";
import type { Room } from "../model";
import { edit } from "../storage";
import { Modal } from "./Entry";
import { useStore } from "../storage";

export function localSky(room: Room, date: Date) {
  const hour = date.getHours();
  const light = room.daylight
    ? hour < 6 || hour >= 21
      ? "Night"
      : hour >= 17
        ? "Evening"
        : "Morning"
    : room.light;
  const weather =
    room.weather === "Changing"
      ? (["Clear", "Rain", "Clear", "Snow"] as const)[
          Math.floor(date.getTime() / 1800000) % 4
        ]
      : room.weather;
  return { ...room, light, weather } as Room;
}
export function useSky(room: Room) {
  const [date, set] = useState(() => new Date());
  useEffect(() => {
    if (!room.daylight && room.weather !== "Changing") return;
    const update = () => set(new Date());
    update();
    const timer = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [room.daylight, room.weather]);
  return localSky(room, date);
}

// Original filtered noise, with a gentle envelope and isolated embers. No recordings.
let context: AudioContext | undefined, gain: GainNode | undefined;
const sounds = ["Off", "Rain", "Fireplace", "Breeze"] as const;
type Sound = (typeof sounds)[number];
let playing: Sound = "Off",
  volume = 0.26;
async function sound(name: Sound) {
  const previous = context;
  context = undefined;
  gain = undefined;
  playing = "Off";
  if (previous) void previous.close();
  if (name === "Off") return;
  const ctx = new AudioContext();
  context = ctx;
  const master = ctx.createGain();
  gain = master;
  master.connect(ctx.destination);
  master.gain.value = 0;
  const rate = ctx.sampleRate,
    len = rate * 9;
  const data = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const channel = data.getChannelData(c);
    let brown = 0,
      crackle = 0,
      soft = 0;
    for (let j = 0; j < len; j++) {
      const white = Math.random() * 2 - 1;
      brown = 0.993 * brown + 0.065 * white;
      soft = 0.74 * soft + 0.25 * white;
      if (Math.random() < 5 / rate) crackle = Math.random() * 0.95;
      crackle *= 0.994;
      channel[j] =
        name === "Fireplace"
          ? brown * 0.34 + white * crackle
          : name === "Rain"
            ? 0.54 * soft + 0.09 * white + 0.24 * brown
            : brown * (0.31 + 0.17 * Math.sin((j * 4 * Math.PI) / len));
    }
  }
  const source = ctx.createBufferSource();
  source.buffer = data;
  source.loop = true;
  source.connect(master);
  source.start();
  master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.45);
  await ctx.resume();
  playing = name;
}
export function Atmosphere({ room, close }: { room: Room; close: () => void }) {
  const [active, select] = useState(playing),
    [level, change] = useState(volume),
    [error, warn] = useState(false);
  const low = useStore((s) => s.data!.low);
  return (
    <Modal title="Atmosphere" close={close}>
      <div className="bp-weather">
        <label>
          Outside the window
          <select
            value={room.weather ?? "Clear"}
            onChange={(e) =>
              edit({ ...room, weather: e.target.value as Room["weather"] })
            }
          >
            {["Clear", "Rain", "Snow", "Storm", "Changing"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Scenery
          <select
            value={room.scenery ?? "Evergreen"}
            onChange={(e) =>
              edit({ ...room, scenery: e.target.value as Room["scenery"] })
            }
          >
            {["Evergreen", "Cherry blossom", "Autumn", "Alpine"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {room.weather === "Changing" && (
          <p>The view changes every half hour.</p>
        )}
        <label>
          <input
            type="checkbox"
            checked={!!room.daylight}
            onChange={() => edit({ ...room, daylight: !room.daylight })}
          />{" "}
          Follow local time
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!room.still}
            onChange={() => edit({ ...room, still: !room.still })}
          />{" "}
          Still room
        </label>
        <p>
          {low
            ? "Low graphics pauses automatic motion."
            : "Still room pauses weather and roaming pets."}
        </p>
        <strong>Background sounds</strong>
        <div>
          {sounds.map((n) => (
            <button
              key={n}
              aria-pressed={active === n}
              onClick={async () => {
                try {
                  await sound(n);
                  select(n);
                  warn(false);
                } catch {
                  warn(true);
                  select("Off");
                }
              }}
            >
              {n}
            </button>
          ))}
        </div>
        {error && <p role="alert">Sound unavailable. Try tapping again.</p>}
        <label>
          Volume{" "}
          <input
            aria-label="Sound volume"
            type="range"
            min={0}
            max={0.7}
            step={0.01}
            value={level}
            onChange={(e) => {
              volume = Number(e.target.value);
              change(volume);
              if (gain && context)
                gain.gain.setTargetAtTime(volume, context.currentTime, 0.04);
            }}
          />
        </label>
      </div>
    </Modal>
  );
}
