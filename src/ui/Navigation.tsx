import type { Room } from "../model";
import { Modal } from "./Entry";
import { Icon, Btn, type Glyph } from "./Icon";

export function Dock({
  tab,
  go,
  add,
  play,
  edit,
}: {
  tab: string;
  go: (name: string) => void;
  add: () => void;
  play: () => void;
  edit: () => void;
}) {
  return (
    <nav className="dock" aria-label="Library">
      <Btn
        name="home"
        size={23}
        title="Room"
        label="Room"
        pressed={tab === "Room"}
        click={() => go("Room")}
      />
      <Btn
        name="books"
        size={23}
        title="Books"
        label="Books"
        pressed={tab === "Books"}
        click={() => go("Books")}
      />
      <Btn
        name="plus"
        size={28}
        className="add-volume"
        title="Add book"
        click={add}
      />
      <Btn name="paw" size={23} title="Pets" label="Pets" click={play} />
      <Btn
        name="stats"
        title="Journey"
        label="Journey"
        pressed={tab === "Journey"}
        click={() => go("Journey")}
      />
      <Btn name="edit" size={22} title="Edit room" label="Edit" click={edit} />
    </nav>
  );
}

export function Options({
  room,
  show,
  close,
  photo,
  change,
  sit,
  zoom,
  low,
}: {
  room?: Room;
  show: (modal: string) => void;
  close: () => void;
  photo: () => void;
  sit?: () => void;
  change: (value: Room["light"]) => void;
  zoom: (action: "in" | "out" | "home") => void;
  low: boolean;
}) {
  function row(
    icon: Glyph,
    label: string,
    action: () => void,
    detail?: string,
  ) {
    return (
      <button onClick={action} aria-label={label}>
        <Icon name={icon} />
        {label}
        <small>{detail}</small>
        <Icon name="next" size={16} />
      </button>
    );
  }
  return (
    <Modal title={room ? "Room controls" : "Library options"} close={close}>
      <div className="options">
        {room && (
          <>
            <div className="skies" role="group" aria-label="Lighting">
              {(["Morning", "Evening", "Night"] as const).map((light) => (
                <button
                  key={light}
                  aria-pressed={room.light === light}
                  onClick={() => change(light)}
                >
                  <span
                    className={"sky-art " + light.toLowerCase()}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 120 56"
                      preserveAspectRatio="xMidYMid slice"
                    >
                      <circle
                        cx="76"
                        cy={light === "Evening" ? 31 : 18}
                        r="10"
                        fill="#fff4c6"
                      />
                      {light === "Night" && (
                        <>
                          <circle cx="80" cy="15" r="9" fill="#37456a" />
                          <path
                            d="M21 11h5m-2-2v5m25 6h4m-2-2v4m51-12h3m-1-1v3"
                            stroke="#fff4c6"
                          />
                        </>
                      )}
                      <path d="M0 36Q21 18 50 32T120 24V56H0" opacity=".38" />
                      <path d="M0 44Q29 47 66 36T120 39V56H0" opacity=".68" />
                      <path d="M0 38Q28 31 56 47T120 42V56H0" />
                      {[8, 16, 26, 96, 112].map((x, i) => (
                        <path
                          key={x}
                          transform={`translate(${x} ${[39, 39, 42, 53, 47][i]}) scale(${[0.5, 0.95, 0.71, 0.66, 0.94][i]})`}
                          d="M0 -23L-5 -12H-3L-7 -5H-4L-9 1H9L4 -5H7L3 -12H5Z"
                        />
                      ))}
                    </svg>
                  </span>
                  {light}
                </button>
              ))}
            </div>
            <div className="option-list">
              <div className="zoom-actions">
                <Btn name="minus" title="Zoom out" click={() => zoom("out")} />
                <button aria-label="Reset camera" onClick={() => zoom("home")}>
                  <Icon name="reset" size={18} />
                  Recenter
                </button>
                <Btn name="plus" title="Zoom in" click={() => zoom("in")} />
              </div>
              {row(
                "sun",
                "Atmosphere",
                () => show("atmosphere"),
                room.weather ?? "Clear",
              )}
              {row("grid", "Games & collections", () => show("games"))}
              {sit && row("books", "Reading chair", sit)}
              {row("camera", "Screenshot", photo, low ? "HD" : "4K")}
            </div>
          </>
        )}
        <div className="option-list">
          {row("spark", "Room rewards", () => show("rewards"))}
          {row("stats", "Statistics", () => show("stats"))}
          {row("settings", "Settings", () => show("settings"))}
          {row("help", "Using your library", () => show("help"))}
        </div>
      </div>
    </Modal>
  );
}
