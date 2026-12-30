import { useRef, useState } from "react";
import { Water } from "./Water";
import { earnWin } from "../rewards";
import { current, save } from "../storage";
import {
  modes,
  fresh,
  valid,
  solved,
  trace,
  trails,
  ends,
  blend,
  recipe,
  pour,
} from "../puzzles";
const colors = ["#ff8397", "#ffd06a", "#68caff", "#7defbe"];
const signs = ["✿", "◆", "●", "▲"];
const names = ["Rose", "Honey", "Ocean", "Mint"];
const hints = [
  "Drag or tap from symbol to symbol. Paths can’t cross.",
  "Mix the target shade, one drop at a time.",
  "Tap two pieces to swap them and rebuild the picture.",
  "Tap two jars. Move the top gem onto a match or into an empty jar.",
  "Pour the top layer into a matching or empty tube. Collect each color in one tube.",
];
export function Puzzles({ id, cheer }: { id: string; cheer: React.ReactNode }) {
  const [mode, choose] = useState(() => current().puzzleMode?.[id] ?? 0);
  return (
    <>
      <div className="play-tabs puzzle-tabs">
        {[4, 0, 1, 2, 3].map((k) => (
          <button
            aria-pressed={mode === k}
            key={k}
            onClick={() => {
              choose(k);
              const d = current();
              save({ ...d, puzzleMode: { ...d.puzzleMode, [id]: k } });
            }}
          >
            {modes[k]}
          </button>
        ))}
      </div>
      <Board key={mode} {...{ id, mode, cheer }} />
    </>
  );
}
function Board({
  id,
  mode,
  cheer,
}: {
  id: string;
  mode: number;
  cheer: React.ReactNode;
}) {
  const key = id + "-" + mode;
  const [state, update] = useState(() => {
    const stored = current().puzzles?.[key];
    return stored && valid(mode, stored.level, stored.board)
      ? stored
      : { level: 0, board: fresh(mode, 0) };
  });
  const [active, select] = useState(-1);
  const [past, remember] = useState<number[][][]>([]);
  const drawing = useRef(-1);
  const pending = useRef<typeof state | null>(null);
  function flush() {
    const record = pending.current;
    if (!record) return;
    pending.current = null;
    const d = current();
    const next = solved(mode, record.level, record.board)
      ? earnWin(d, "puzzle-" + mode, record.level)
      : d;
    save({ ...next, puzzles: { ...d.puzzles, [key]: record } });
  }
  const { level, board } = state,
    win = solved(mode, level, board);
  function commit(next: number[][], stage = level, undo = false) {
    if (!undo && stage === level)
      remember((list) => [...list.slice(-49), board]);
    const record = { board: next, level: stage };
    update(record);
    // A single stroke can cross several tiles. Write the library once on lift.
    pending.current = record;
    if (drawing.current === -1) flush();
  }
  function start(next: number) {
    remember([]);
    select(-1);
    commit(fresh(mode, next), next, true);
  }
  const routes = trails(level);
  function draw(cell: number, down = false) {
    if (win) return;
    const result = trace(routes, board, active, cell, down);
    if (result.paths !== board) {
      select(result.active);
      commit(result.paths);
    }
  }
  function pair(i: number) {
    if (active === i) return select(-1);
    if (active < 0) {
      if (mode === 2 || board[i].length) select(i);
      return;
    }
    if (mode === 2) {
      const tiles = [...board[0]];
      [tiles[i], tiles[active]] = [tiles[active], tiles[i]];
      commit([tiles]);
    } else {
      const next = pour(board, active, i);
      if (next !== board) commit(next);
      else return select(board[i].length ? i : -1);
    }
    select(-1);
  }
  const target = recipe(level);
  const accuracy =
    target.length === board[0].length && mode === 1
      ? Math.round(
          (100 *
            names
              .slice(0, 3)
              .reduce(
                (count, _, k) =>
                  count +
                  Math.min(
                    board[0].filter((v) => v === k).length,
                    target.filter((v) => v === k).length,
                  ),
                0,
              )) /
            target.length,
        )
      : null;
  return (
    <section className="puzzle-stage">
      <div className="play-caption">
        <b>{win ? "Solved!" : "Level " + (level + 1)}</b>
        <span>
          {mode === 0
            ? board.filter(
                (p, i) =>
                  p.length > 1 && ends(routes[i]).includes(p[p.length - 1]),
              ).length +
              " / " +
              routes.length +
              " pairs"
            : mode === 1
              ? board[0].length + " / " + target.length + " drops"
              : modes[mode]}
        </span>
      </div>
      <p role="status">
        {win
          ? cheer || "Beautiful work!"
          : accuracy !== null
            ? accuracy + "% of drops match. Undo a drop and try another color."
            : hints[mode]}
      </p>
      {mode === 0 && (
        <div
          className="trails"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = e.pointerId;
            const btn = (e.target as HTMLElement).closest("button");
            if (btn) draw(Number(btn.dataset.cell), true);
          }}
          onPointerMove={(e) => {
            if (drawing.current !== e.pointerId) return;
            const r = e.currentTarget.getBoundingClientRect(),
              x = Math.floor(((e.clientX - r.left) * 5) / r.width),
              y = Math.floor(((e.clientY - r.top) * 5) / r.height);
            if (x >= 0 && x < 5 && y >= 0 && y < 5) draw(y * 5 + x);
          }}
          onLostPointerCapture={() => {
            drawing.current = -1;
            flush();
          }}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {board.map((p, i) => (
              <polyline
                key={i}
                points={p
                  .map(
                    (v) =>
                      (v % 5) * 20 + 10 + "," + (Math.floor(v / 5) * 20 + 10),
                  )
                  .join(" ")}
                stroke={colors[i]}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </svg>
          {Array.from({ length: 25 }, (_, n) => {
            const pin = routes.findIndex((p) => ends(p).includes(n)),
              owner = board.findIndex((p) => p.includes(n));
            return (
              <button
                key={n}
                data-cell={n}
                aria-label={
                  "Cell " +
                  (n + 1) +
                  (pin >= 0
                    ? ", " + names[pin]
                    : owner >= 0
                      ? ", " + names[owner] + " path"
                      : "")
                }
                onClick={(e) => {
                  if (!e.detail) draw(n, true);
                }}
              >
                {pin >= 0 ? (
                  <span style={{ background: colors[pin] }}>{signs[pin]}</span>
                ) : owner < 0 ? (
                  "·"
                ) : active === owner && board[active].at(-1) === n ? (
                  "●"
                ) : (
                  ""
                )}
              </button>
            );
          })}
        </div>
      )}
      {mode === 1 && (
        <div className="paint-lab">
          <div>
            {[target, board[0]].map((drops, k) => (
              <div key={k}>
                <span style={{ background: blend(drops) }} />
                {k ? "Your mix" : "Target"}
              </div>
            ))}
          </div>
          <strong>
            {Array.from({ length: target.length }, (_, i) => (
              <span
                key={i}
                style={{ color: colors[board[0][i]] || "#ffffff66" }}
              >
                {signs[board[0][i]] || "○"}
              </span>
            ))}
          </strong>
          <div>
            {names.slice(0, 3).map((name, n) => (
              <button
                disabled={win || board[0].length === target.length}
                style={{
                  background: blend([n]),
                  color: n === 1 ? "#392216" : "white",
                }}
                key={n}
                onClick={() => commit([[...board[0], n]])}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      {mode === 2 && (
        <div className="postcards">
          {board[0].map((tile, i) => (
            <button
              aria-label={"Picture piece " + (tile + 1)}
              aria-pressed={active === i}
              key={i}
              disabled={win}
              onClick={() => pair(i)}
              style={{
                backgroundImage: "url('./mark.svg')",
                backgroundPosition:
                  (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 50 + "%",
              }}
            />
          ))}
        </div>
      )}
      {mode === 4 && (
        <Water
          key={level + ":" + JSON.stringify(board)}
          {...{ board, win, commit }}
        />
      )}
      {mode === 3 && (
        <div className="gem-jars">
          {board.map((jar, i) => (
            <button
              key={i}
              aria-label={
                "Jar " + (i + 1) + " " + jar.map((d) => names[d]).join(" ")
              }
              disabled={win}
              aria-pressed={active === i}
              onClick={() => pair(i)}
            >
              {jar.map((gem, k) => (
                <span style={{ background: colors[gem] }} key={k}>
                  {signs[gem]}
                </span>
              ))}
            </button>
          ))}
        </div>
      )}
      <div className="play-actions">
        {win ? (
          <button className="primary" onClick={() => start(level + 1)}>
            Next level
          </button>
        ) : (
          <button
            className="soft"
            disabled={!past.length}
            onClick={() => {
              select(-1);
              commit(past[past.length - 1], level, true);
              remember(past.slice(0, -1));
            }}
          >
            Undo
          </button>
        )}
        <button className="soft" onClick={() => start(level)}>
          Restart
        </button>
      </div>
    </section>
  );
}
