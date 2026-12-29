import { useLayoutEffect, useRef, useState } from "react";
import type { Item, Room } from "../model";
import { place } from "../placement";
import { edit } from "../storage";
import { Btn } from "./Icon";

export type Preview = React.RefObject<
  ((id: string, candidate?: Room) => void) | null
>;
export function Rotation({
  room,
  item,
  snap,
  preview,
  notify,
}: {
  room: Room;
  item: Item;
  snap: boolean;
  preview: Preview;
  notify: (message: string) => void;
}) {
  const gesture = useRef<{ pointer: number; next?: Room } | null>(null);
  const [angle, setAngle] = useState<number>();
  const start = ((Math.round(item.angle) % 360) + 360) % 360;
  const step = snap ? 15 : 1;
  useLayoutEffect(() => {
    setAngle(undefined);
    return () => {
      if (gesture.current) preview.current?.(item.id);
      gesture.current = null;
    };
  }, [room, item, preview, snap]);
  function turn(value: number) {
    const next = place(room, { ...item, angle: value % 360 }, snap);
    if (!gesture.current) {
      if (next) edit(next);
      else notify("Move away from nearby objects to turn.");
      return;
    }
    if (!next) return;
    setAngle(value);
    gesture.current.next = next;
    preview.current?.(item.id, next);
  }
  function finish(pointer: number, cancel = false) {
    const active = gesture.current;
    if (!active || active.pointer !== pointer) return;
    gesture.current = null;
    setAngle(undefined);
    if (!cancel && active.next) edit(active.next);
    else {
      preview.current?.(item.id);
      if (!cancel) notify("Move away from nearby objects to turn.");
    }
  }
  return (
    <div className="turn-control">
      <Btn
        name="rotate"
        title="Turn left"
        click={() => turn((start + 360 + step) % 360)}
      />
      <input
        aria-label="Rotation"
        type="range"
        min={0}
        max={360}
        step={step}
        value={angle ?? start}
        aria-valuetext={(angle ?? start) + " degrees"}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          gesture.current = { pointer: e.pointerId };
        }}
        onChange={(e) => turn(e.currentTarget.valueAsNumber)}
        onPointerUp={(e) => finish(e.pointerId)}
        onPointerCancel={(e) => finish(e.pointerId, true)}
        onLostPointerCapture={(e) => finish(e.pointerId, true)}
      />
      <span>{angle ?? start}°</span>
      <Btn
        name="rotate"
        title="Turn right"
        click={() => turn((start + 360 - step) % 360)}
      />
    </div>
  );
}
