import { useRef, useState } from "react";
import { type Room, type Item } from "../model";
import { Modal } from "./Entry";
import { edit, current, save } from "../storage";
import { piece } from "../sample";
import { place, spec } from "../placement";
import { Puzzles } from "./Puzzles";
import { Arcade } from "./Arcade";
import { Collection } from "./Collection";
import { favoritePet } from "../sanctuary";
import { PetFace } from "./PetFace";
import { pets } from "../companions";
import "./games.css";

export const playable = (o: Item) =>
  ["puzzle", "nova", "arcade", "armory"].includes(o.kind);
export function Games({
  room,
  station,
  open,
  close,
}: {
  room: Room;
  station: string;
  open: (id: string) => void;
  close: () => void;
}) {
  const item = room.items.find((o) => o.id === station);
  const press = useRef(false);
  const [error, message] = useState("");
  const pet = favoritePet(room);
  const cheer = pet ? (
    <span className="pet-cheer">
      <PetFace kind={pet.kind} color={pet.color} />
      {(pet.petName || pets[pet.kind].name) + " · " + pets[pet.kind].happy}
    </span>
  ) : null;
  function score(key: string, value: number) {
    const d = current();
    if ((d.scores?.[key] || 0) < value)
      save({ ...d, scores: { ...d.scores, [key]: value } });
  }
  function add() {
    const box = piece("puzzle", 0, 1.72, "#b85270");
    const next = place(room, box, true, true);
    if (!next) return message("Make some space for a puzzle box first.");
    edit(next);
    open(box.id);
  }
  return (
    <Modal
      title={item ? spec(item).title : "Games & collections"}
      close={close}
    >
      <div
        className="playhouse"
        onPointerDownCapture={() => {
          press.current = true;
        }}
        onClickCapture={(e) => {
          if (e.detail && !press.current) e.stopPropagation();
          press.current = false;
        }}
      >
        {!item ? (
          <div className="game-list">
            {room.items.filter(playable).map((o) => (
              <button className="soft" key={o.id} onClick={() => open(o.id)}>
                {spec(o).title}
                <span>{o.kind === "armory" ? "Inspect" : "Play"} ›</span>
              </button>
            ))}
            {!room.items.some((o) => o.kind === "puzzle") && (
              <button className="primary" onClick={add}>
                Place puzzle box
              </button>
            )}
            <p>
              Tap a puzzle table, arcade or weapons wall to open it. Add more in
              Edit room under Games or Walls.
            </p>
            {error && <p role="alert">{error}</p>}
          </div>
        ) : item.kind === "puzzle" ? (
          <Puzzles id={item.id} cheer={cheer} />
        ) : item.kind === "armory" ? (
          <Collection item={item} />
        ) : (
          <Arcade item={item} cheer={cheer} score={score} />
        )}
      </div>
    </Modal>
  );
}
