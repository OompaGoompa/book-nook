import { useRef, useState, type PointerEvent } from "react";
import type { Room, Item } from "../model";
import { align, dims, place, spec } from "../placement";
import { edit } from "../storage";
import { Modal } from "./Entry";
import "./plan.css";

type Props = { room: Room; item: Item; snap: boolean; toggle: () => void };
export function FloorPlan(props: Props) {
  const [open, set] = useState(false);
  return (
    <>
      <button className="plan-launch" onClick={() => set(true)}>
        <svg
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M7 18H2V2H18V18H12M2 9H9V2M13 9H18" />
        </svg>
        Floor plan
      </button>
      {open && <Plan {...props} close={() => set(false)} />}
    </>
  );
}

function Plan({
  room,
  item,
  snap,
  toggle,
  close,
}: Props & { close: () => void }) {
  const [draft, set] = useState(room);
  const [guides, draw] = useState<number[][]>([]);
  const [blocked, warn] = useState<Item>();
  const active = useRef<{ id: number; x: number; z: number; before: Room }>(
    null,
  );
  const current = draft.items.find((o) => o.id === item.id)!;
  const chosen = blocked ?? current;
  const others = draft.items.filter((o) => !spec(o).wall && o.id !== item.id);
  function move(x: number, z: number) {
    const proposed = { ...current, x, z };
    const { next, guides } = align(room, proposed, snap);
    draw(guides);
    warn(next ? undefined : proposed);
    if (next) set(next);
  }
  function turn(direction: number) {
    const next = place(
      room,
      { ...current, angle: (current.angle + direction * 15 + 360) % 360 },
      false,
    );
    draw([]);
    warn(next ? undefined : current);
    if (next) set(next);
  }
  function point(e: PointerEvent<SVGSVGElement>) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
    return { x: p.x / 100, z: p.y / 100 };
  }
  function track(e: PointerEvent<SVGSVGElement>) {
    const a = active.current;
    if (!a || a.id !== e.pointerId) return;
    const p = point(e);
    move(p.x - a.x, p.z - a.z);
  }
  function shape(o: Item, selected = false) {
    const [w, d] = dims({ ...o, angle: 0 }).map((v) => v * 100);
    return (
      <g
        key={o.id}
        transform={`translate(${100 * o.x} ${100 * o.z}) rotate(${-o.angle})`}
        opacity={selected ? 1 : o.kind === "rug" ? 0.26 : 0.7}
      >
        <rect
          x={-w}
          y={-d}
          width={w * 2}
          height={d * 2}
          rx={Math.min(w, d, 11)}
          fill={selected && blocked ? "#bd5043" : o.color}
          stroke={selected ? "#fff7d8" : "#e9ddd8"}
          strokeWidth={selected ? 5 : 2}
        />
        <path
          d={`M${-w * 0.55} ${d * 0.65}h${w * 1.1}`}
          stroke="#fff7e7"
          strokeWidth={4}
          strokeLinecap="round"
        />
        {selected && (
          <>
            <circle
              r={Math.max(w, d) + 9}
              stroke={blocked ? "#ff9e89" : "#ffd481"}
              strokeWidth="4"
              strokeDasharray="10 6"
              fill="none"
            />
            <circle r="8" fill="#fff" stroke="#253936" strokeWidth="3" />
          </>
        )}
      </g>
    );
  }
  return (
    <Modal title="Floor plan" close={close}>
      <section className="floor-plan">
        <strong>{spec(item).title}</strong>
        <p>
          Tap a spot or drag anywhere to move. The white stripe marks the front.
        </p>
        <svg
          role="application"
          tabIndex={0}
          aria-label="Place selected furniture"
          viewBox="-424 -324 848 648"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = point(e),
              [w, d] = dims(current);
            const near =
              Math.abs(p.x - current.x) < Math.max(w, 0.3) &&
              Math.abs(p.z - current.z) < Math.max(d, 0.3);
            active.current = {
              id: e.pointerId,
              x: near ? p.x - current.x : 0,
              z: near ? p.z - current.z : 0,
              before: draft,
            };
            if (!near) move(p.x, p.z);
          }}
          onPointerMove={track}
          onPointerUp={(e) => {
            if (active.current?.id === e.pointerId) active.current = null;
          }}
          onPointerCancel={() => {
            if (active.current) set(active.current.before);
            active.current = null;
            warn(undefined);
            draw([]);
          }}
          onKeyDown={(e) => {
            const j = [
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
            ].indexOf(e.key);
            if (j < 0) return;
            e.preventDefault();
            const step = (j % 2 ? 1 : -1) * (snap ? 0.125 : 0.025);
            move(
              current.x + (j < 2 ? step : 0),
              current.z + (j > 1 ? step : 0),
            );
          }}
        >
          <defs>
            <pattern
              id="tiles"
              patternUnits="userSpaceOnUse"
              width="50"
              height="50"
            >
              <path
                d="M0 50V0H50"
                fill="none"
                stroke="#92b2a6"
                strokeWidth="2"
                opacity=".3"
              />
            </pattern>
          </defs>
          <rect
            x="-400"
            y="-300"
            width="800"
            height="600"
            rx="10"
            fill="url(#tiles)"
            stroke="#9bb7ab"
            strokeWidth="5"
          />
          {others
            .sort(
              (a, b) =>
                (a.kind === "rug" ? -1 : a.y) - (b.kind === "rug" ? -1 : b.y),
            )
            .map((o) => shape(o))}
          {guides.map(([axis, line]) => (
            <path
              key={axis}
              d={
                axis
                  ? "M-400 " + line * 100 + "h800"
                  : "M" + line * 100 + " -300v600"
              }
              stroke="#ffda77"
              strokeWidth="4"
              strokeDasharray="12 6"
            />
          ))}
          {shape(chosen, true)}
        </svg>
        <div role="status">
          {blocked
            ? "Space occupied · try another spot"
            : guides.length
              ? "Aligned"
              : current.parent
                ? "On a surface"
                : "On the floor"}
        </div>
        <div className="plan-tools">
          <button onClick={() => turn(1)} aria-label="Rotate left 15 degrees">
            ↶ 15°
          </button>
          <button onClick={toggle} aria-pressed={snap}>
            Snap {snap ? "on" : "off"}
          </button>
          <button onClick={() => turn(-1)} aria-label="Rotate right 15 degrees">
            15° ↷
          </button>
        </div>
        <button
          className="primary"
          disabled={!!blocked || draft === room}
          onClick={() => {
            edit(draft);
            close();
          }}
        >
          Place here
        </button>
      </section>
    </Modal>
  );
}
