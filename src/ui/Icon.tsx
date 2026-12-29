const paths = {
  home: "M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4v-6a3 3 0 0 0-6 0v6H5a2 2 0 0 1-2-2Z",
  more: "M5 12a.85.85 0 1 0 0 .01ZM12 12a.85.85 0 1 0 0 .01ZM19 12a.85.85 0 1 0 0 .01Z",
  listen: "M6 3l14 9-14 9Z",
  pauseAudio: "M7 4h3v16H7zM14 4h3v16h-3z",
  next: "m9 5 7 7-7 7",
  expand:
    "M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1v-5",
  shrink: "M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6",
  paw: "M8 13q4-6 8 0l2 3q3 6-3 5l-3-1-3 1q-6 1-3-5ZM3 7a2 2.6 0 1 0 .1 0M9 2a2 2.8 0 1 0 .1 0M15 2a2 2.8 0 1 0 .1 0M21 7a2 2.6 0 1 0 .1 0",
  spark: "M10 3q1 9 8 10-7 1-8 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6",
  play: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM4 6q10 0 14 14M4 18Q14 19 19 5",
  treat: "M15 3a4 4 0 0 0 6 5Q24 20 12 22A10 10 0 1 1 15 3ZM8 9h1m6 5h1m-7 2h1",

  room: "M12 2 2 7.4v9.2L12 22l10-5.4V7.4L12 2Zm0 20V12L2 7.4M12 12l10-4.6M7 5l10 5",
  books: "M3 4h4v16H3zM10 4h3v16h-3zM15.5 5l3.3-.8 3.6 14.9-3.3.8zM4 8h2m5 8h1",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  list: "M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5",
  filters:
    "M3 7h3m4 0h11M3 17h10m4 0h4M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  stats: "M4.5 19.5v-7m7.5 7.5V4.5m7.5 15v-11",
  settings:
    "M9.4 4 10 2h4l.6 2 2 1.2 2.3-.4 2 3.5-1.7 1.9v3.6l1.7 1.9-2 3.5-2.3-.4-2 1.2-.6 2h-4l-.6-2-2-1.2-2.3.4-2-3.5 1.7-1.9v-3.6L3.1 8.3l2-3.5 2.3.4L9.4 4ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  down: "m6 9 6 6 6-6",
  edit: "m4 15-1 6 6-1L21 8a2 2 0 0 0 0-3l-2-2a2 2 0 0 0-3 0L4 15Zm9-9 5 5",
  camera:
    "M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  reset:
    "M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 2.8c-1 .6-1 1-1 2.2m0 3v.2",
  close: "M6 6l12 12M6 18 18 6",
  undo: "m8 4-6 6 6 6M2 10h12a7 7 0 0 1 7 7v2",
  redo: "m16 4 6 6-6 6m6-6H10a7 7 0 0 0-7 7v2",
  heart:
    "M12 21S2 15 2 8a5.6 5.6 0 0 1 10-3 5.6 5.6 0 0 1 10 3c0 7-10 13-10 13Z",
  rotate: "M21 4v6h-6m6 0a9 9 0 1 0-2 8",
  dance:
    "M9 17V5l12-3v13M9 9l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  copy: "M9 9h12v12H9zM6 15H3V3h12v3",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
};
import { useRef } from "react";
export type Glyph = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "stats" ? 2.6 : 1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Btn({
  name,
  title,
  click,
  label,
  size,
  pressed,
  className,
  disabled = false,
}: {
  name: Glyph;
  title: string;
  click: () => void;
  label?: string;
  size?: number;
  pressed?: boolean;
  className?: string;
  disabled?: boolean;
}) {
  // Consume the touch before changing layers. Otherwise a compatibility
  // click can land on the editor or book revealed underneath this button.
  const touch = useRef<{ id: number; x: number; y: number } | null>(null);
  return (
    <button
      type="button"
      aria-label={title}
      aria-pressed={pressed}
      className={className}
      title={title}
      disabled={disabled}
      onTouchStart={(e) => {
        const first = e.touches[0];
        touch.current =
          e.touches.length === 1
            ? { id: first.identifier, x: first.clientX, y: first.clientY }
            : null;
      }}
      onTouchCancel={() => (touch.current = null)}
      onTouchEnd={(e) => {
        const start = touch.current;
        touch.current = null;
        if (!e.cancelable) return;
        e.preventDefault();
        const end = e.changedTouches[0];
        if (
          !disabled &&
          !e.touches.length &&
          start?.id === end.identifier &&
          Math.hypot(end.clientX - start.x, end.clientY - start.y) < 12
        ) {
          click();
        }
      }}
      onClick={click}
    >
      <Icon name={name} size={size} />
      {label}
    </button>
  );
}
