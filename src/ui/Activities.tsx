import { useEffect, useRef, useState } from "react";
import type { Item, Room } from "../model";
import { isPet, pets, type Visit, type Reaction } from "../companions";
import { PetFace } from "./PetFace";
import { edit, current } from "../storage";
import { Icon, Btn, type Glyph } from "./Icon";
import { Playdates } from "./Playdates";
import { routine } from "../petLife";
import { Modal } from "./Entry";

export function useRoomScreen() {
  const [full, set] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const last = useRef(false);
  function leave() {
    set(false);
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
  }
  function enter() {
    set(true);
    // Some iPhone web views support only the app's edge-to-edge layout.
    if (
      document.fullscreenEnabled &&
      !document.fullscreenElement &&
      typeof document.documentElement.requestFullscreen === "function"
    )
      void document.documentElement.requestFullscreen().catch(() => {});
  }
  useEffect(() => {
    const changed = () => {
      if (!document.fullscreenElement) set(false);
    };
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    if (full) exit.current?.focus({ preventScroll: true });
    else if (last.current) button.current?.focus({ preventScroll: true });
    last.current = full;
  }, [full]);
  return { full, leave, enter, button, exit };
}

type Pet = Item & { kind: keyof typeof pets };
export const petTitle = (p: Pet) => p.petName || pets[p.kind].name;
export function Activities({
  room,
  roam,
  visit,
  close,
  hunt,
  pick,
  canPick,
  help,
  decorate,
}: {
  room: Room;
  visit: (id: string) => void;
  roam: (from?: Item, to?: Item) => void;
  close: () => void;
  hunt: () => void;
  pick: () => void;
  canPick: boolean;
  help: () => void;
  decorate: () => void;
}) {
  const companions = room.items.filter(isPet);
  return (
    <Modal title="Pets" close={close}>
      <div className="pastimes">
        {companions.map((p) => (
          <button
            key={p.id}
            onClick={() => visit(p.id)}
            aria-label={"Visit " + petTitle(p)}
          >
            <PetFace kind={p.kind} color={p.color} />
            <span>
              {petTitle(p)}
              <small>
                {pets[p.kind].label} · {routine(room, p).label}
              </small>
            </span>
            <Icon name="arrow" size={17} />
          </button>
        ))}
        {!companions.length && (
          <button onClick={decorate}>
            <Icon name="paw" />
            Add a pet in Edit room
          </button>
        )}
        {companions.length > 0 && (
          <button aria-label="Cozy time" onClick={() => roam()}>
            <span className="activity-icon">
              <Icon name="heart" />
            </span>
            <span>
              Cozy time
              <small>Visit a seat, pet bed or friend in the room</small>
            </span>
            <Icon name="arrow" size={17} />
          </button>
        )}
        <Playdates room={room} roam={roam} decorate={decorate} />
        <button onClick={hunt}>
          <span className="activity-icon">
            <Icon name="spark" />
          </span>
          <span>
            Catch fireflies<small>Find five little lights at dusk</small>
          </span>
          <Icon name="arrow" size={17} />
        </button>
        <button disabled={!canPick} onClick={pick}>
          <span className="activity-icon">
            <Icon name="books" />
          </span>
          <span>
            Surprise me
            <small>
              {canPick
                ? "Pick a book from the matching shelves"
                : "Add a book or clear your filters"}
            </small>
          </span>
          <Icon name="arrow" size={17} />
        </button>
        <button className="tutorial" onClick={help}>
          <Icon name="help" size={17} />
          Using your library
        </button>
      </div>
    </Modal>
  );
}

const games: { name: Reaction; icon: Glyph }[] = [
  { name: "Pet", icon: "heart" },
  { name: "Treat", icon: "treat" },
  { name: "Play", icon: "play" },
  { name: "High five", icon: "paw" },
  { name: "Dance", icon: "dance" },
  { name: "Nap", icon: "moon" },
];
export function PetPanel({
  room,
  pet,
  visit,
  react,
  close,
  decorate,
}: {
  room: Room;
  pet: Pet;
  visit: Visit;
  react: (action: Reaction) => void;
  close: () => void;
  decorate: () => void;
}) {
  const [rename, setRename] = useState(false);
  const species = pets[pet.kind],
    name = petTitle(pet);
  const status = {
    Pet: species.happy,
    Treat: species.snack + " · Yum!",
    Play: "Playing ball",
    "High five": "Paw to palm!",
    Dance: name + " does a little shimmy",
    Nap: "Fast asleep",
    Wake: "Wide awake",
  };
  const nap = visit.reaction === "Nap";
  const score = pet.affection ?? 0;
  const level = score >= 10 ? 3 : score >= 3 ? 2 : 1;
  return (
    <>
      {(visit.reaction === "Pet" || nap) && (
        <span
          key={visit.tick}
          aria-hidden
          className={"affection" + (nap ? " dozing" : "")}
        >
          <Icon name={nap ? "moon" : "heart"} size={24} />
          <Icon name={nap ? "moon" : "heart"} size={15} />
        </span>
      )}
      <aside className="petpanel" aria-label="Pet companion">
        <header>
          <button
            className="pet-name"
            onClick={() => setRename(true)}
            aria-label="Rename pet"
          >
            <strong>{name}</strong>
            <Icon name="edit" size={16} />
          </button>
          <button className="style-pet" onClick={decorate}>
            Style
          </button>
          <Btn title="Close pet" name="close" click={close} />
        </header>
        <div role="status" key={visit.tick}>
          {status[visit.reaction]}
        </div>
        <div className="bp-bond">
          <span>
            <Icon name="heart" size={16} /> Level {level} ·{" "}
            {score < 3
              ? score + "/3 for a bow"
              : score < 10
                ? score + "/10 for a crown"
                : "Best friends"}
          </span>
          <select
            aria-label="Accessory"
            value={pet.wearable ?? "None"}
            onChange={(e) => {
              const wearable = e.target.value as Item["wearable"];
              edit({
                ...room,
                items: room.items.map((i) =>
                  i.id === pet.id ? { ...i, wearable } : i,
                ),
              });
            }}
          >
            <option value="None">No accessory</option>
            <option value="Explorer">Trail jacket</option>
            <option value="Sailor">Sailor suit</option>
            {(current().rewards?.owned.includes("scarf") ||
              pet.wearable === "Scarf") && (
              <option value="Scarf">Mariner scarf</option>
            )}
            <option disabled={score < 3}>Bow</option>
            <option disabled={score < 10}>Crown</option>
          </select>
        </div>
        <div className="pet-actions">
          {games.map(({ name, icon }) => {
            const action = name === "Nap" && nap ? "Wake" : name;
            return (
              <button
                key={name}
                onClick={() => react(action)}
                aria-pressed={visit.reaction === action}
              >
                <Icon name={action === "Wake" ? "sun" : icon} />
                {action}
              </button>
            );
          })}
        </div>
      </aside>
      {rename && (
        <Modal title="Rename pet" close={() => setRename(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const value = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              const nature = new FormData(e.currentTarget).get(
                "nature",
              ) as Item["nature"];
              if (value)
                edit({
                  ...room,
                  items: room.items.map((i) =>
                    i.id === pet.id ? { ...i, petName: value, nature } : i,
                  ),
                });
              setRename(false);
            }}
          >
            <input
              autoFocus
              required
              maxLength={32}
              name="name"
              aria-label="Pet name"
              defaultValue={name}
            />
            <label className="mt-3">
              Personality
              <select name="nature" defaultValue={pet.nature ?? "Curious"}>
                <option>Curious</option>
                <option>Playful</option>
                <option>Sleepy</option>
              </select>
            </label>
            <button className="primary mt-3">Save name</button>
          </form>
        </Modal>
      )}
    </>
  );
}

const locations = [
  [17, 35],
  [55, 21],
  [82, 44],
  [32, 61],
  [66, 77],
  [39, 36],
  [77, 27],
  [16, 70],
  [58, 51],
  [85, 69],
];
function round() {
  return Array.from({ length: 5 }, (_, k) => k + (Math.random() > 0.5 ? 5 : 0));
}
export function Fireflies({ close }: { close: () => void }) {
  const [lights, set] = useState(round);
  return (
    <section className="hunt" aria-label="Firefly hunt">
      <div className="sky">
        {lights.map((k) => (
          <button
            key={k}
            className="firefly"
            aria-label="Catch firefly"
            style={{
              left: locations[k][0] + "%",
              top: locations[k][1] + "%",
              animationDelay: -k * 0.69 + "s",
            }}
            onClick={() => set((list) => list.filter((i) => i !== k))}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="hunt-score">
        <div role="status">
          <Icon name="spark" />
          {lights.length
            ? "Fireflies · " + (5 - lights.length) + " / 5"
            : "All five found!"}
        </div>
        {!lights.length && <button onClick={() => set(round())}>Again</button>}
        <button onClick={close}>Done</button>
      </div>
    </section>
  );
}
