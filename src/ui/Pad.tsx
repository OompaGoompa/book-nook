import { useEffect, useState, useRef } from "react";
import "./pad.css";

export function Pad({
  game,
  disabled,
  move,
}: {
  game: number;
  disabled: boolean;
  move: (key: number) => void;
}) {
  const [lit, light] = useState(-1);
  const held = useRef(-1),
    timer = useRef(0);
  const slider = game === 2;
  function stop() {
    held.current = -1;
    light(-1);
    window.clearTimeout(timer.current);
  }
  function press(i: number) {
    if (held.current === i || disabled) return;
    stop();
    held.current = i;
    light(i);
    move(i);
    if (game === 3) {
      const repeat = () => {
        move(i);
        timer.current = window.setTimeout(repeat, 132);
      };
      timer.current = window.setTimeout(repeat, 265);
    }
    if (slider) {
      const repeat = () => {
        move(i);
        timer.current = window.setTimeout(repeat, 36);
      };
      timer.current = window.setTimeout(repeat, 115);
    }
  }
  useEffect(() => {
    function onBlur() {
      window.clearTimeout(timer.current);
      held.current = -1;
      light(-1);
    }
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);
    return () => {
      window.clearTimeout(timer.current);
      held.current = -1;
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
    };
  }, []);
  return (
    <div
      className={"thumb-pad" + (slider ? " horizontal" : "")}
      role="group"
      aria-label="Direction pad"
      onPointerMove={(e) => {
        if (held.current < 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const dx = e.clientX - rect.left - rect.width / 2,
          dy = e.clientY - rect.top - rect.height / 2;
        if (
          Math.abs(dx) > rect.width / 2 + 30 ||
          Math.abs(dy) > rect.height / 2 + 30
        )
          return stop();
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 17)
          press(
            slider || Math.abs(dx) > Math.abs(dy)
              ? dx < 0
                ? 0
                : 3
              : dy < 0
                ? 1
                : 2,
          );
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      {["Left", "Up", "Down", "Right"].map((name, i) =>
        slider && [1, 2].includes(i) ? null : (
          <button
            key={i}
            className={"pad-" + i}
            disabled={disabled}
            aria-label={name}
            data-held={lit === i}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              press(i);
            }}
            onClick={(e) => {
              if (!e.detail) move(i);
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{ transform: "rotate(" + [-90, 0, 180, 90][i] + "deg)" }}
            >
              <path fill="currentColor" d="M12 4 22 16H2Z" />
            </svg>
          </button>
        ),
      )}
    </div>
  );
}
