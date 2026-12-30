import { useState } from "react";
import { type Library } from "../model";
import { link, unlink } from "../doors";
import { activeRoom, current, save } from "../storage";
import { Icon } from "./Icon";
import "./doors.css";

export function Doorways({ d, close }: { d: Library; close: () => void }) {
  const [note, setNote] = useState("");
  const here = activeRoom(d);
  return (
    <section className="passages" aria-label="Connected rooms">
      <div className="passage-heading">
        <h3>Doorways</h3>
        <span>
          {here.items.filter((i) => i.kind === "door").length} connected
        </span>
      </div>
      <p>
        Connect two rooms, then tap the moonlit door to step through. Move it in
        Edit.
      </p>
      {note && <p role="alert">{note}</p>}
      {d.rooms
        .filter((r) => r.id !== here.id)
        .map((r) => {
          const connected = here.items.some(
            (o) => o.destination === r.id && o.kind === "door",
          );
          return (
            <div className="destination" key={r.id}>
              <span className="porthole" style={{ background: r.wall }}>
                <Icon
                  name={r.template === "cave" ? "moon" : "home"}
                  size={19}
                />
              </span>
              <b>{r.name}</b>
              <button
                className={connected ? "soft" : "primary"}
                aria-label={
                  (connected ? "Disconnect from " : "Connect to ") + r.name
                }
                onClick={() => {
                  if (connected) {
                    if (
                      !confirm(
                        "Remove the door in both rooms? Furniture and books will stay.",
                      )
                    )
                      return;
                    save(unlink(current(), r.id), "layout");
                    setNote("");
                    return;
                  }
                  const next = link(current(), r.id);
                  if (!next)
                    return setNote(
                      "Both rooms need a clear space on the floor. Move some furniture and try again.",
                    );
                  save(next, "layout");
                  close();
                }}
              >
                {connected ? "Disconnect" : "Connect"}
              </button>
            </div>
          );
        })}
    </section>
  );
}
