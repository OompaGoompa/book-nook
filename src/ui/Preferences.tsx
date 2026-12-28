import { useState } from "react";
import { id, migrate, updateBooks, type Library } from "../model";
import { save, activeRoom } from "../storage";
import { newRoom, sampleBooks } from "../sample";
import { goodreads, backup } from "../providers";
import { Modal } from "./Entry";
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
  const [message, info] = useState(""),
    [name, set] = useState("");
  const room = activeRoom(d);
  function add(copy: boolean) {
    const title = name.trim() || "Room " + (d.rooms.length + 1);
    const r = copy ? { ...room, id: id(), name: title } : newRoom(title);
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
        {d.rooms.length > 1 && (
          <button
            onClick={() => {
              if (confirm("Remove this layout? Your books will stay.")) {
                const rooms = d.rooms.filter((r) => r !== room);
                save({ ...d, rooms, active: rooms[0].id }, "layout");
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
    const read = d.books.filter((b) => b.status === "Read"),
      rated = d.books.filter((b) => b.rating),
      year = new Date().getFullYear(),
      genres = new Map<string, number>();
    read.forEach((b) =>
      b.genres.forEach((g) => genres.set(g, (genres.get(g) || 0) + 1)),
    );
    return (
      <Modal title="Reading stats" close={close}>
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
          Drag the room to orbit. Right-drag or use two fingers to pan. Pinch or
          scroll to zoom.
        </p>
        <p>
          Tap a spine to read its details or change its cover. Drag onto another
          row to move it. You can also use the Shelf menu in book details.
        </p>
        <p>
          Choose Edit room to move objects. With snapping on, small items can
          sit on a table or bookcase. Use Ctrl+Z to undo.
        </p>
        <p>
          The starter collection uses fictional reading data. Remove it in
          Settings. Export a backup before clearing browser data or moving
          devices.
        </p>
      </Modal>
    );
  async function read(file: File) {
    info("Reading file…");
    try {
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
    }
  }
  if (modal !== "settings") return null;
  const sample = d.books.some((b) => b.sample);
  return (
    <Modal title="Settings" close={close}>
      <label>
        <input
          type="checkbox"
          checked={d.low}
          onChange={() => save({ ...d, low: !d.low })}
        />{" "}
        Low graphics
      </label>
      <p>
        Books and rooms are saved in this browser. Back up your collection to
        move it to another device.
      </p>
      <button className="primary w-full mb-3" onClick={() => backup(d)}>
        Export library
      </button>
      <label>
        Import backup or Goodreads CSV
        <input
          type="file"
          accept=".json,.csv"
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
              updateBooks(
                d,
                sample
                  ? d.books.filter((b) => !b.sample)
                  : [...d.books, ...sampleBooks()],
              ),
              "reset",
            );
            close();
          }
        }}
      >
        {sample ? "Remove sample books" : "Load sample books"}
      </button>
    </Modal>
  );
}
