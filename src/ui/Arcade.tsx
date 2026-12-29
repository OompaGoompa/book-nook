import { useEffect, useState, useRef } from "react";
import { Modal } from "./Entry";
const runes = [
  ["◆", "Diamond"],
  ["♜", "Tower"],
  ["✦", "Spark"],
  ["♠", "Spade"],
  ["⚔︎", "Swords"],
  ["♛", "Crown"],
];
const stars = [
  ["☾", "Moon"],
  ["★", "Star"],
  ["☀︎", "Sun"],
  ["✶", "Nova"],
  ["☄︎", "Comet"],
  ["◎", "Orbit"],
];
const colors = [
  "#83fbe9",
  "#ffb376",
  "#ff81ba",
  "#cee581",
  "#b8b3ff",
  "#f6e48d",
];
function deal() {
  const cards = Array.from({ length: 12 }, (_, i) => i % 6);
  for (let k = cards.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [cards[k], cards[j]] = [cards[j], cards[k]];
  }
  return cards;
}
export function Arcade({ nova, close }: { nova: boolean; close: () => void }) {
  const [deck, shuffle] = useState(deal),
    [open, flip] = useState<number[]>([]),
    [pairs, match] = useState<number[]>([]),
    [moves, count] = useState(0);
  // The room opens on pointerup. Ignore the follow-up click from that same tap.
  const boardPress = useRef(false);
  const faces = nova ? stars : runes;
  const won = pairs.length === 6;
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
      match([...pairs, deck[i]]);
      flip([]);
    } else flip([open[0], i]);
  }
  return (
    <Modal title={nova ? "Nova arcade" : "Rune arcade"} close={close}>
      <div
        className={"rune-game" + (nova ? " nova" : "")}
        onPointerDownCapture={() => {
          boardPress.current = true;
        }}
        onClickCapture={(e) => {
          if (e.detail && !boardPress.current) e.stopPropagation();
          boardPress.current = false;
        }}
      >
        <strong>{won ? "Board cleared!" : "Find the matching pairs"}</strong>
        <p role="status">
          {pairs.length} / 6 pairs · {moves} {moves === 1 ? "turn" : "turns"}
        </p>
        <div className="rune-board">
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
            shuffle(deal());
            count(0);
            flip([]);
            match([]);
          }}
        >
          {won ? "Play again" : "Restart"}
        </button>
      </div>
    </Modal>
  );
}
