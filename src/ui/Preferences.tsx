import { Doorways } from "./Doorways";
import { paired } from "../doors";
import { fullBackup, restoreBackup } from "../media/backup";
import { totals, history, byDay, duration } from "../sessions";
import { Appearance } from "./Appearance";
import { useState } from "react";
import { id, migrate, updateBooks, type Library } from "../model";
import { finishTime } from "../tracking";
import { save, current, activeRoom } from "../storage";
import { newRoom, withSamples } from "../sample";
import { goodreads, backup } from "../providers";
import { Modal } from "./Entry";
import previews from "./preview-images.json";
import "./cave.css";
import { parseModel } from "../scene/custom";
export function Preferences({
  d,
  close,
  modal,
  notify,
}: {
  d: Library;
  close: () => void;
  modal: string;
  notify: (s: string) => void;
}) {
  const [busy, working] = useState(false);
  const [message, info] = useState(""),
    [name, set] = useState("");
  const room = activeRoom(d);
  function add(copy: boolean, cave = false) {
    const base = cave ? "Man Cave" : "Room " + (d.rooms.length + 1);
    let title = name.trim() || base;
    for (let n = 2; d.rooms.some((r) => r.name === title); n++)
      title = (name.trim() || base) + " " + n;
    const r = copy
      ? {
          ...room,
          id: id(),
          name: title,
          items: room.items.filter((i) => i.kind !== "door"),
        }
      : newRoom(title, cave ? "cave" : undefined);
    save(
      updateBooks({ ...d, rooms: [...d.rooms, r], active: r.id }, d.books),
      "layout",
    );
    close();
  }
  if (modal === "rooms")
    return (
      <Modal title="My rooms" close={close}>
        {d.rooms.map((r) => (
          <button
            className={"hit " + (r === room ? "soft" : "")}
            key={r.id}
            onClick={() => {
              save({ ...d, active: r.id }, "layout");
              close();
            }}
          >
            {r.name}
          </button>
        ))}
        {d.rooms.length > 1 && <Doorways d={d} close={close} />}
        <input
          className="mt-4"
          placeholder="Room name"
          aria-label="Room name"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <div className="row my-2">
          <button className="primary" onClick={() => add(false)}>
            New room
          </button>
          <button onClick={() => add(true)}>Duplicate</button>
          <button
            disabled={!name.trim()}
            onClick={() => {
              save(
                {
                  ...d,
                  rooms: d.rooms.map((r) =>
                    r === room ? { ...r, name: name.trim() } : r,
                  ),
                },
                "layout",
              );
              close();
            }}
          >
            Rename
          </button>
        </div>
        <button
          className="cave-create"
          aria-label="Create Man Cave"
          onClick={() => add(false, true)}
        >
          <span>
            <small>NEW ROOM</small>
            <strong>Man Cave</strong>
            <span>Stone walls, a weapons display and two playable arcades</span>
          </span>
          <img alt="" src={previews.arcade} />
        </button>
        {d.rooms.length > 1 && (
          <button
            onClick={() => {
              if (confirm("Remove this layout? Your books will stay.")) {
                const rooms = d.rooms.filter((r) => r !== room);
                save(
                  { ...d, rooms: paired(rooms), active: rooms[0].id },
                  "layout",
                );
                close();
              }
            }}
          >
            Delete current room
          </button>
        )}
      </Modal>
    );
  if (modal === "stats") {
    const t = totals(byDay(history(d)));
    const read = d.books.filter((b) => b.status === "Read"),
      rated = d.books.filter((b) => b.rating),
      year = new Date().getFullYear(),
      genres = new Map<string, number>();
    read.forEach((b) =>
      b.genres.forEach((g) => genres.set(g, (genres.get(g) || 0) + 1)),
    );
    return (
      <Modal title="Reading stats" close={close}>
        <div className="bp-session">
          <strong>
            {duration(t.today)} today · {t.streak} day streak
          </strong>
          <progress
            value={t.today / 60}
            max={d.goal ?? 15}
            aria-label="Reading goal"
          />
          <p>{duration(t.month)} reading and listening this month</p>
          <label>
            Daily goal
            <select
              value={d.goal ?? 15}
              onChange={(e) => save({ ...d, goal: Number(e.target.value) })}
            >
              {[...new Set([5, 10, 15, 20, 30, 45, 60, d.goal ?? 15])]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    {n} minutes
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="fields">
          {[
            [
              read.filter((b) => b.finished.startsWith(String(year))).length,
              "Read in " + year,
            ],
            [read.length, "Books read"],
            [
              read.reduce((n, b) => n + b.pages, 0).toLocaleString(),
              "Pages read",
            ],
            [
              rated.length
                ? (
                    rated.reduce((n, b) => n + b.rating, 0) / rated.length
                  ).toFixed(1) + " ★"
                : "—",
              "Average rating",
            ],
          ].map(([value, k]) => (
            <div key={k} className="soft p-4 rounded-xl">
              <h2>{value}</h2>
              {k}
            </div>
          ))}
        </div>
        <p>Top genres</p>
        {[...genres]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([g, n]) => (
            <div key={g} className="row">
              <b>{g}</b>
              {n}
            </div>
          ))}
      </Modal>
    );
  }
  if (modal === "help")
    return (
      <Modal title="Using your library" close={close}>
        <p>
          Tap the corners icon at the top left for full screen. Tap the top
          right to exit. On a keyboard, press F to toggle. Tap a lamp in full
          screen to cycle the lighting. The three dots open lighting, camera
          controls, statistics and settings. Swipe down on a sheet title to
          close it.
        </p>
        <p>
          Choose Books for search and filters. Tap Room to see matches in 3D, or
          open a book and choose Find in room.
        </p>
        <p>
          Tap a pet to visit, its name to rename it or Style to change its
          appearance. Open Pets to visit a companion, hunt for fireflies or pick
          a surprise book from the current selection.
        </p>
        <p>
          Drag the whole room to turn it. Pinch over a book to zoom, then slide
          with one finger. The title card follows the book nearest the center.
          Tap it to open the book. Reset camera returns to the full room.
        </p>
        <p>
          Choose Browse shelf to see nine covers at once. Swipe left or right
          for more. Tap a book to see it up close, swipe to the next book, or
          pull down to put it back. Tap its jacket to change the cover.
        </p>
        <p>
          As arranged shows your own rows. Pinch to zoom, drag to pan and tap
          Fit shelf to recenter. Hold a book briefly before dragging it to
          another row, or use the Shelf menu in book details.
        </p>
        <p>
          Tap furniture, then drag to move. Slide to turn or use the arrows for
          precision. Add companions in Edit → Pets. Edit room → Room changes
          wallpaper, lighting and colors. Reset furniture asks before replacing
          decorations and keeps your books and bookcases. Use Undo to go back.
        </p>
        <p>
          In the reader, tap the page or its number to bring back the controls.
          Tap again to hide them. Swipe across the page to turn it.
        </p>
        <p>
          Start with your own books or load optional samples with fictional
          reading data in Settings. Export a backup before clearing browser data
          or moving devices.
        </p>
      </Modal>
    );
  async function read(file: File) {
    info("Reading file…");
    try {
      if (file.name.toLowerCase().endsWith(".zip")) {
        working(true);
        if (await restoreBackup(file, info)) {
          notify("Library and media restored");
          close();
        } else info("");
        return;
      }
      const raw = await file.text();
      if (file.name.toLowerCase().endsWith(".csv")) {
        const books = goodreads(raw);
        if (confirm("Add " + books.length + " books to your collection?")) {
          save(updateBooks(d, [...d.books, ...books]), "reset");
          notify("Added " + books.length + " books");
        }
      } else {
        const next = migrate(JSON.parse(raw));
        for (const r of next.rooms)
          for (const i of r.items) if (i.model) await parseModel(i.model);
        if (
          confirm(
            "Replace all books and rooms with this backup of " +
              next.books.length +
              " books and " +
              next.rooms.length +
              " rooms?",
          )
        ) {
          save(next, "reset");
          notify("Library restored");
        }
      }
      close();
    } catch {
      info(
        "Could not read this backup or Goodreads CSV. Your library is unchanged.",
      );
    } finally {
      working(false);
    }
  }
  if (modal !== "settings") return null;
  const sample = d.books.some((b) => b.sample);
  return (
    <Modal
      title="Settings"
      close={() => {
        if (!busy) close();
      }}
    >
      <fieldset disabled={busy}>
        <Appearance />
        <label>
          <input
            type="checkbox"
            checked={d.low}
            onChange={() => save({ ...d, low: !d.low })}
          />{" "}
          Low graphics
        </label>
        <p>
          Full backups include books, rooms, notes, saved places and media
          files. Keep this screen open until the ZIP is ready. Export library
          creates a smaller JSON without media or positions.
        </p>
        <button
          className="primary w-full mb-3"
          onClick={async () => {
            working(true);
            info("Preparing backup…");
            try {
              finishTime();
              await fullBackup(current(), info);
              info("Backup ready. Keep the ZIP in a safe place.");
            } catch {
              info(
                "Backup failed. Check for missing files and available storage.",
              );
            } finally {
              working(false);
            }
          }}
        >
          Back up with media
        </button>
        <button
          className="soft w-full mb-3"
          onClick={() => {
            finishTime();
            backup(current());
          }}
        >
          Export library
        </button>
        <label>
          Import backup or Goodreads CSV
          <input
            type="file"
            accept=".zip,.json,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) read(f);
              e.target.value = "";
            }}
          />
        </label>
        <p role="status">{message}</p>
        <button
          className="soft w-full"
          onClick={() => {
            if (
              !sample ||
              confirm(
                "Remove the sample titles? Your own books and rooms will stay.",
              )
            ) {
              save(
                sample
                  ? updateBooks(
                      d,
                      d.books.filter((b) => !b.sample),
                    )
                  : withSamples(d),
                "reset",
              );
              close();
            }
          }}
        >
          {sample ? "Remove sample books" : "Load sample books"}
        </button>
      </fieldset>
    </Modal>
  );
}
