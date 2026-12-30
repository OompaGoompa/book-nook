import { useEffect, useState, useRef } from "react";
import { type Item } from "../model";
import { earnWin } from "../rewards";
import { Pad } from "./Pad";
import { activeRoom, current, edit, save } from "../storage";
import { directions, steer, startRound, rebound, crawl } from "../arcade";
const runes = [
  ["◆", "Diamond"],
  ["♜", "Tower"],
  ["✦", "Spark"],
  ["♠", "Spade"],
  ["⚔︎", "Swords"],
  ["♛", "Crown"],
  ["⚓︎", "Anchor"],
  ["♣", "Club"],
];
const stars = [
  ["☾", "Moon"],
  ["★", "Star"],
  ["☀︎", "Sun"],
  ["✶", "Nova"],
  ["☄︎", "Comet"],
  ["◎", "Orbit"],
  ["✺", "Corona"],
  ["✧", "Vega"],
];
const colors = [
  "#83fbe9",
  "#ffb376",
  "#ff81ba",
  "#cee581",
  "#b8b3ff",
  "#f6e48d",
  "#ff9685",
  "#7db4fe",
];
function deal(total: number) {
  const cards = Array.from({ length: 2 * total }, (_, i) => i % total);
  for (let k = cards.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [cards[k], cards[j]] = [cards[j], cards[k]];
  }
  return cards;
}
export function Arcade({
  item,
  score,
  cheer,
}: {
  item: Item;
  score: (key: string, n: number) => void;
  cheer: React.ReactNode;
}) {
  const nova = item.kind === "nova";
  const [game, pick] = useState(item.favoriteGame ?? 0);
  const scores = current().scores ?? {};
  const wins = games.filter((g) => scores[g] > 0).length;
  const level = current().arcadeLevels?.[games[game]] ?? 0;
  function advance() {
    const d = current();
    save({
      ...d,
      arcadeLevels: { ...d.arcadeLevels, [games[game]]: level + 1 },
    });
  }
  const room = activeRoom(current());
  function update(changes: Partial<Item>) {
    edit({
      ...room,
      items: room.items.map((o) =>
        o.id === item.id ? { ...o, ...changes } : o,
      ),
    });
  }
  return (
    <>
      <div className="play-tabs">
        {games.map((title, i) => (
          <button key={i} aria-pressed={game === i} onClick={() => pick(i)}>
            {title}
          </button>
        ))}
      </div>
      {game === 0 ? (
        <Pairs key={level} {...{ nova, score, cheer, level, advance }} />
      ) : (
        <Action
          key={game + "-" + level}
          {...{ game, nova, score, cheer, level, advance }}
        />
      )}
      <div className="play-actions">
        <b>Best · {scores[games[game]] ?? "—"}</b>
        <button
          className="soft"
          disabled={game === item.favoriteGame}
          onClick={() => update({ favoriteGame: game })}
        >
          {game === item.favoriteGame
            ? "★ Cabinet favorite"
            : "☆ Set as favorite"}
        </button>
      </div>
      <details className="arcade-skins">
        <summary>Cabinet finishes · {wins} / 4 scores</summary>
        <div className="case-picks">
          {[
            ["Original", nova ? "#963467" : "#188b92"],
            ["Solar", "#eb8e27"],
            ["Aurora", "#6246c0"],
          ].map(([name, color], k) => (
            <button
              className="soft"
              key={k}
              disabled={wins < k}
              aria-pressed={color === item.color}
              onClick={() => update({ color })}
            >
              {name}
              {wins < k ? " · " + k + " best" + (k > 1 ? "s" : "") : ""}
            </button>
          ))}
        </div>
      </details>
    </>
  );
}
const games = ["Pairs", "Star snake", "Brick burst", "Moon maze"];
type Props = {
  level: number;
  advance: () => void;
  nova: boolean;
  score: (key: string, n: number) => void;
  cheer: React.ReactNode;
};
function Pairs({ nova, score, cheer, level, advance }: Props) {
  const total = 6 + Math.min(2, Math.floor(level / 2));
  const [deck, shuffle] = useState(() => deal(total)),
    [open, flip] = useState<number[]>([]),
    [pairs, match] = useState<number[]>([]),
    [moves, count] = useState(0);
  const faces = nova ? stars : runes;
  const won = pairs.length === total;
  useWin(won, 0, level);
  useEffect(() => {
    if (open.length !== 2) return;
    const timer = setTimeout(() => flip([]), 750);
    return () => clearTimeout(timer);
  }, [open]);
  function turn(i: number) {
    if (open.length > 1 || open.includes(i) || pairs.includes(deck[i])) return;
    if (!open.length) {
      flip([i]);
      return;
    }
    count(moves + 1);
    if (deck[i] === deck[open[0]]) {
      if (pairs.length === total - 1)
        score("Pairs", Math.max(1, 106 + 12 * (total - 6) - (moves + 1)));
      match([...pairs, deck[i]]);
      flip([]);
    } else flip([open[0], i]);
  }
  return (
    <>
      <div className={"rune-game" + (nova ? " nova" : "")}>
        <strong>{won ? "Board cleared!" : "Find the matching pairs"}</strong>
        <p role="status">
          {won && cheer ? (
            <>
              {cheer}
              <br />
            </>
          ) : null}
          Level {level + 1} · {pairs.length} / {total} pairs · {moves}{" "}
          {moves === 1 ? "turn" : "turns"}
        </p>
        <div className={total > 6 ? "rune-board advanced" : "rune-board"}>
          {deck.map((face, i) => {
            const found = pairs.includes(face),
              visible = found || open.includes(i);
            return (
              <button
                key={i}
                aria-label={
                  "Tile " +
                  (i + 1) +
                  (visible ? ", " + faces[face][1] : "") +
                  (found ? ", matched" : "")
                }
                aria-disabled={visible || open.length > 1}
                data-found={found}
                data-open={visible}
                style={{ color: visible ? colors[face] : undefined }}
                onClick={() => turn(i)}
              >
                {visible ? faces[face][0] : nova ? "✧" : "◇"}
              </button>
            );
          })}
        </div>
        <button
          className="rune-reset"
          onClick={() => {
            shuffle(deal(total));
            count(0);
            flip([]);
            match([]);
          }}
        >
          {won ? "Play again" : "Restart"}
        </button>
        {won && (
          <button className="rune-reset ml-2" onClick={advance}>
            Next level
          </button>
        )}
      </div>
    </>
  );
}
function useWin(won: boolean, game: number, level: number) {
  useEffect(() => {
    if (won) {
      const d = current(),
        next = earnWin(d, "arcade-" + game, level);
      if (next !== d) save(next);
    }
  }, [won, game, level]);
}
function Action({
  game,
  nova,
  score,
  cheer,
  level,
  advance,
}: Props & { game: number }) {
  const [s, set] = useState(() => startRound(level));
  const [running, run] = useState(false),
    [started, begin] = useState(false);
  useWin(s.won, game, level);
  const drag = useRef([0, 0]);
  const snake = game === 1,
    brick = game === 2;
  useEffect(() => {
    if (!running || s.ended || game === 3) return;
    let frame = 0,
      previous = performance.now(),
      elapsed = 0;
    const pace = Math.max(135, 260 - level * 8);
    const animate = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - previous));
      previous = now;
      elapsed += dt;
      if (snake) {
        if (elapsed >= pace) {
          elapsed -= pace;
          set((old) => (old.ended ? old : crawl(old)));
        }
      } else {
        const steps = (dt * (1 + Math.min(0.48, level * 0.026))) / 20;
        set((old) => {
          let next = old;
          for (let left = steps; left > 0 && !next.ended; left -= 1)
            next = rebound(next, Math.min(1, left));
          return next;
        });
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    const pause = () => {
      if (document.hidden) run(false);
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [game, running, s.ended, snake, level]);
  useEffect(() => {
    if (s.points) score(games[game], s.points);
  }, [score, s.points, game]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const i = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].indexOf(
        e.key,
      );
      if (i < 0 || (game === 2 && i !== 0 && i !== 3)) return;
      e.preventDefault();
      if (game === 3 || running) set((old) => steer(old, game, directions[i]));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [game, running]);
  function restart() {
    run(false);
    begin(false);
    set(startRound(level));
  }
  function move(i: number) {
    if (game === 3 || running) set((old) => steer(old, game, directions[i]));
  }
  return (
    <div className={"rune-game action-game" + (nova ? " nova" : "")}>
      <div className="scoreline">
        <span>Level {level + 1}</span>
        <strong role="status">
          {s.ended
            ? (s.won ? "Cleared!" : "Round over") + " · " + s.points
            : game === 3
              ? s.moves + " moves"
              : s.points +
                " points" +
                (brick ? "  ·  " + "♥".repeat(s.lives) : "")}
        </strong>
      </div>
      <p>
        {s.won && cheer
          ? cheer
          : brick
            ? "Drag the paddle to bounce the ball"
            : snake
              ? `Collect ${5 + Math.min(14, level)} stars · Swipe or use the pad`
              : "Reach the star · Hold to keep moving"}
      </p>
      <svg
        className="pixel-stage"
        viewBox="0 0 100 100"
        role="img"
        aria-label={games[game] + " board"}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId) || s.ended)
            return;
          if (brick) {
            const rect = e.currentTarget.getBoundingClientRect();
            const paddle = Math.max(
              13,
              Math.min(87, ((e.clientX - rect.left) * 100) / rect.width),
            );
            if (running) set((old) => ({ ...old, paddle }));
            return;
          }
          const x = e.clientX - drag.current[0],
            y = e.clientY - drag.current[1];
          if (Math.max(Math.abs(x), Math.abs(y)) < 20) return;
          move(Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 3) : y < 0 ? 1 : 2);
          drag.current = [e.clientX, e.clientY];
        }}
      >
        {brick ? (
          <>
            {s.bricks.map((k) => (
              <rect
                key={k}
                rx="1.5"
                x={5 + (k % 7) * 13}
                y={7 + Math.floor(k / 7) * 7}
                width="12"
                height="5.7"
                fill={colors[Math.floor(k / 7)]}
              />
            ))}
            <rect
              x={s.paddle - 13}
              y="90"
              width="26"
              height="4"
              rx="2"
              fill="var(--glow)"
            />
            <circle cx={s.x} cy={s.y} r="2.2" fill="white" />
          </>
        ) : (
          <g transform="scale(.90909)">
            {!snake &&
              [...s.map].map((v, i) =>
                v === "#" ? (
                  <rect
                    key={i}
                    x={(i % 11) * 10 + 0.3}
                    y={Math.floor(i / 11) * 10 + 0.3}
                    width="9.4"
                    height="9.4"
                    rx="1.8"
                    fill="#655896"
                  />
                ) : null,
              )}
            {(snake ? s.trail : [s.position]).map((n, i) => (
              <rect
                key={i}
                className="traveler"
                style={{
                  transform:
                    "translate(" +
                    ((n % 11) * 10 + 0.7) +
                    "px," +
                    (Math.floor(n / 11) * 10 + 0.7) +
                    "px)",
                }}
                width="8.6"
                height="8.6"
                rx={i ? 2 : 4}
                fill={i ? "var(--glow)" : "#fff4df"}
              />
            ))}
            <text
              x={snake ? (s.star % 11) * 10 : 100}
              y={snake ? Math.floor(s.star / 11) * 10 + 9 : 109}
              fill="#ffce56"
              fontSize="11"
            >
              ★
            </text>
          </g>
        )}
      </svg>
      <div className="console-pad">
        <Pad
          game={game}
          key={String(running) + String(s.ended)}
          move={move}
          disabled={s.ended || (game !== 3 && !running)}
        />
        <div className="game-keys">
          {s.won && (
            <button className="rune-reset" onClick={advance}>
              Next level
            </button>
          )}
          {!s.ended && game !== 3 && (
            <button
              className="rune-reset"
              onClick={() => {
                begin(true);
                run(!running);
              }}
            >
              {running ? "Pause" : started ? "Resume" : "Start"}
            </button>
          )}
          <button
            className={"rune-reset" + (!s.ended || s.won ? " secondary" : "")}
            onClick={restart}
          >
            {s.ended ? "Play again" : "Restart"}
          </button>
        </div>
      </div>
    </div>
  );
}
