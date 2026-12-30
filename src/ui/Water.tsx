import { useRef, useState } from "react";
import { waterPour } from "../levels";
import "./water.css";

const liquids = [
  "#ff5173",
  "#ffc13e",
  "#329dfa",
  "#32e4b0",
  "#aa78ff",
  "#ff8053",
  "#d7ee49",
  "#f377cf",
];
const labels = [
  "rose",
  "gold",
  "blue",
  "mint",
  "violet",
  "orange",
  "lime",
  "pink",
];
const marks = ["✿", "◆", "●", "▲", "✦", "■", "✚", "♥"];
export function Water({
  board,
  commit,
  win,
}: {
  board: number[][];
  commit: (board: number[][]) => void;
  win: boolean;
}) {
  const [active, choose] = useState(-1);
  const [tip, hint] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const tubes = useRef<(HTMLButtonElement | null)[]>([]);
  const busy = useRef(false);
  async function select(to: number) {
    if (win || busy.current) return;
    hint("");
    if (to === active) return choose(-1);
    if (active < 0) {
      if (board[to].length) choose(to);
      return;
    }
    const next = waterPour(board, active, to);
    if (next === board) {
      if (board[to].length) choose(to);
      hint(
        board[to].length === 4
          ? "Full tube selected"
          : "Choose an empty tube or match the top color",
      );
      return;
    }
    const from = tubes.current[active]!,
      dest = tubes.current[to]!,
      container = stage.current!;
    const color = liquids[board[active].at(-1)!];
    choose(-1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      busy.current = true;
      const glass = from.querySelector<HTMLElement>(".vial")!;
      const x = dest.offsetLeft - from.offsetLeft,
        y = dest.offsetTop - from.offsetTop;
      const side =
        dest.offsetLeft + dest.offsetWidth / 2 > container.clientWidth / 2
          ? -1
          : 1;
      const tilt =
        "translate(" +
        x +
        "px," +
        (y - 25) +
        "px) rotate(" +
        -side * 73 +
        "deg)";
      from.style.zIndex = "3";
      const stream = container.querySelector<HTMLElement>(".stream")!;
      stream.style.left = dest.offsetLeft + dest.offsetWidth / 2 + "px";
      stream.style.top = dest.offsetTop + dest.offsetHeight * 0.12 - 24 + "px";
      stream.style.background = color;
      const motion = glass.animate(
        [
          { transform: "translateY(-10px)" },
          { transform: tilt, offset: 0.34 },
          { transform: tilt, offset: 0.7 },
          { transform: "none" },
        ],
        { duration: 420, easing: "ease-in-out" },
      );
      stream.animate(
        [
          { transform: "scaleY(0)" },
          { transform: "scaleY(1)", offset: 0.3 },
          { transform: "scaleY(1)", offset: 0.85 },
          { transform: "scaleY(0)" },
        ],
        { delay: 145, duration: 160 },
      );
      await motion.finished.catch(() => {});
      from.style.zIndex = "";
      busy.current = false;
      if (!stage.current) return;
    }
    commit(next);
  }
  return (
    <div ref={stage} className="water-lab">
      <span className="stream" />
      <div className="vial-rows">
        {[
          board.slice(0, Math.ceil(board.length / 2)),
          board.slice(Math.ceil(board.length / 2)),
        ].map((row, r) => (
          <div className="vial-row" key={r}>
            {row.map((liquid, j) => {
              const i = j + r * Math.ceil(board.length / 2);
              return (
                <button
                  ref={(el) => {
                    tubes.current[i] = el;
                  }}
                  key={i}
                  aria-label={
                    "Tube " +
                    (i + 1) +
                    ", " +
                    (liquid.map((n) => labels[n]).join(" then ") || "empty")
                  }
                  aria-pressed={active === i}
                  onClick={() => select(i)}
                >
                  <span
                    className="vial"
                    data-complete={
                      liquid.length === 4 && new Set(liquid).size === 1
                    }
                  >
                    <span className="glass">
                      {liquid.map((n, k) => (
                        <span
                          className="layer"
                          key={k}
                          style={{ backgroundColor: liquids[n] }}
                        >
                          {marks[n]}
                        </span>
                      ))}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <span className="water-tip" aria-live="polite">
        {win
          ? "All colors sorted"
          : tip ||
            (active < 0
              ? "Select a tube"
              : "Tap a matching color or empty tube")}
      </span>
    </div>
  );
}
