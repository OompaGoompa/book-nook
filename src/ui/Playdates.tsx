import { useState } from "react";
import { isPet, pets } from "../companions";
import type { Room, Item } from "../model";
import { friendLevel, historyOf } from "../petLife";
import { PetFace } from "./PetFace";
import { Icon } from "./Icon";
import "./playdates.css";

export function Playdates({
  room,
  roam,
  decorate,
}: {
  room: Room;
  roam: (a: Item, b: Item) => void;
  decorate: () => void;
}) {
  const animals = room.items.filter(isPet).filter((o) => !o.parent);
  const [left, first] = useState(""),
    [right, second] = useState("");
  const a = animals.find((o) => o.id === left) ?? animals[0],
    b =
      animals.find((o) => o.id === right && o !== a) ??
      animals.find((o) => o !== a);
  if (!a) return null;
  if (!b)
    return (
      <button aria-label="Find a playmate" onClick={decorate}>
        <span className="activity-icon">
          <Icon name="paw" />
        </span>
        <span>
          Find a playmate
          <small>Place two pets on the floor for playdates</small>
        </span>
        <Icon name="arrow" />
      </button>
    );
  const n = historyOf(room, a.id, b.id);
  return (
    <section className="playdate" aria-label="Pet friendships">
      <div>
        <b>{friendLevel(n)}</b>
        <small>
          {n} {n === 1 ? "visit" : "visits"}
        </small>
      </div>
      <div className="friends">
        {[a, b].map((pet, k) => (
          <label key={k}>
            <PetFace kind={pet.kind} color={pet.color} />
            <select
              aria-label={k ? "Second pet" : "First pet"}
              value={pet.id}
              onChange={(e) =>
                k ? second(e.target.value) : first(e.target.value)
              }
            >
              {animals
                .filter((o) => !k || o !== a)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.petName || pets[o.kind].name}
                  </option>
                ))}
            </select>
          </label>
        ))}
        <span>
          <Icon name="heart" size={19} />
        </span>
      </div>
      <progress aria-label="Friendship" max={7} value={Math.min(n, 7)} />
      <button onClick={() => roam(a, b)} className="primary">
        Start playdate
      </button>
    </section>
  );
}
