import { useState, useMemo } from "react";
import { type Book, type Library, type Collection, id } from "../model";
import { finishes, type Slipcase, onShelf } from "../model";
import { cloth, conflicting, placeBox } from "../boxes";
import { activeRoom, current, save, useStore } from "../storage";
import { readingOrder, putCollection, deleteCollection } from "../collections";
import { Cover, Modal } from "./Entry";
import { Icon, Btn } from "./Icon";
import "./collections.css";

export function Collections({
  data,
  book,
  open,
  close,
  browse,
  deleted,
  locate,
}: {
  data: Library;
  book?: Book;
  open: (id: string) => void;
  close: () => void;
  browse: (id: string) => void;
  deleted: (id: string) => void;
  locate: (id: string) => void;
}) {
  const [draft, edit] = useState<Collection>();
  const [query, search] = useState("");
  const [limit, more] = useState(14);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const groups = data.collections ?? [];
  const room = activeRoom(data);
  const [box, display] = useState<Slipcase>();
  const [replace, allow] = useState(false);
  const defaultBox = (g: Collection): Slipcase => ({
    id: g.id,
    finish: g.kind === "Series" ? "Forest" : "Bordeaux",
    shelf: "",
    row: -1,
  });
  const map = useMemo(
    () => new Map(data.books.map((b) => [b.id, b])),
    [data.books],
  );
  const original = groups.find((g) => g.id === draft?.id);
  function start(g?: Collection) {
    fail("");
    search("");
    more(14);
    if (!g) {
      edit(undefined);
      return;
    }
    const existing = room.boxes?.find((b) => b.id === g.id);
    allow(false);
    display(
      existing ??
        (!groups.includes(g) && room.items.some((i) => onShelf(i.kind))
          ? defaultBox(g)
          : undefined),
    );
    edit(
      book && !g.members.includes(book.id)
        ? { ...g, members: [...g.members, book.id] }
        : g,
    );
  }
  function back() {
    if (busy) return;
    if (draft) start();
    else close();
  }
  function commit(g: Collection, remove = false) {
    const before = current();
    fail("");
    try {
      const active = conflicting(groups, room, g);
      const useBox = box && (!active.length || replace) ? box : undefined;
      if (
        !remove &&
        useBox &&
        active.length &&
        !confirm(
          "Unbox " +
            active.map((a) => a.name).join(", ") +
            " in this room? Shared books can only sit in one box. Both collections will stay in Books.",
        )
      )
        return;
      const next = remove
        ? deleteCollection(before, g.id)
        : placeBox(putCollection(before, g), g, useBox);
      wait(true);
      save(next, "layout", (ok) => {
        wait(false);
        if (!ok) {
          if (current() === next) useStore.setState({ data: before });
          fail(
            "Couldn’t save this collection. Check free space and try again.",
          );
          return;
        }
        if (remove) deleted(g.id);
        start();
      });
    } catch (e) {
      fail(e instanceof Error ? e.message : "Check this collection.");
    }
  }
  const choices = ["Series", "Collector set"] as const;
  if (!draft)
    return (
      <Modal key="groups" title="Collections" close={close}>
        <div className="sets">
          {book && (
            <p>
              Choose a collection for <strong>{book.title}</strong>, then save
              your changes.
            </p>
          )}
          <div className="set-pair">
            {choices.map((kind) => (
              <button
                key={kind}
                disabled={!data.books.length}
                className="soft"
                onClick={() => start({ id: id(), name: "", kind, members: [] })}
              >
                <Icon name="plus" size={16} />
                {kind}
              </button>
            ))}
          </div>
          {!groups.length && (
            <div className="set-empty">
              <Icon name="books" size={36} />
              <h3>Build your first collection</h3>
              <p>
                {data.books.length
                  ? "Put a series in reading order or gather favorite editions in a collector set. A book can belong to both."
                  : "Add a book to your library to get started."}
              </p>
            </div>
          )}
          {groups.map((g) => {
            const { ordered, read, next } = readingOrder(g, map);
            const series = g.kind === "Series";
            const goal = g.total || ordered.length;
            const has = book && g.members.includes(book.id);
            return (
              <section
                key={g.id}
                className={"set-card" + (series ? "" : " special")}
              >
                <button
                  className="set-face"
                  onClick={() => (book ? start(g) : browse(g.id))}
                >
                  <span className="set-fan">
                    {ordered.slice(0, 3).map((b) => (
                      <Cover book={b} key={b.id} />
                    ))}
                    {!ordered.length && <Icon name="books" size={34} />}
                  </span>
                  <span className="set-copy">
                    <small>
                      {g.kind}
                      {has ? " · Included" : ""}
                    </small>
                    <strong>{g.name}</strong>
                    <span>
                      {series
                        ? read + " of " + goal + " read"
                        : ordered.length +
                          (g.total ? " of " + goal : "") +
                          " collected"}
                    </span>
                    <progress
                      max={goal || 1}
                      value={series ? read : ordered.length}
                    />
                  </span>
                  <Icon name="next" size={17} />
                </button>
                <div className="set-links">
                  {book ? (
                    <button onClick={() => start(g)}>
                      {has ? "Manage membership" : "Add this book"}
                    </button>
                  ) : series && next ? (
                    <button onClick={() => open(next.id)}>
                      <span>Next up · {next.title}</span>
                    </button>
                  ) : (
                    <button onClick={() => browse(g.id)}>View books</button>
                  )}
                  {!book &&
                    g.members.length > 0 &&
                    (room.boxes?.some((b) => b.id === g.id) ? (
                      <button className="box-link" onClick={() => locate(g.id)}>
                        Find box
                      </button>
                    ) : (
                      <button
                        className="box-link"
                        onClick={() => {
                          start(g);
                          display(defaultBox(g));
                          allow(true);
                        }}
                      >
                        Box set
                      </button>
                    ))}
                  <Btn
                    name="edit"
                    title={"Edit " + g.name}
                    click={() => start(g)}
                  />
                </div>
              </section>
            );
          })}
        </div>
      </Modal>
    );
  const g = draft;
  const clash = conflicting(groups, room, g);
  const showBox = !!box && (!clash.length || replace);
  const selected = new Set(g.members);
  const available = data.books.filter(
    (b) =>
      !selected.has(b.id) &&
      [b.title, b.author, ...b.tags].some((s) =>
        s.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  const change = (fields: Partial<Collection>) => {
    fail("");
    edit({ ...g, ...fields });
  };
  function move(i: number, step: number) {
    const members = [...g.members];
    members.splice(i + step, 0, ...members.splice(i, 1));
    change({ members });
  }
  return (
    <Modal
      key={g.id}
      title={
        busy
          ? "Saving collection"
          : original
            ? "Edit collection"
            : "New collection"
      }
      close={back}
    >
      <div className="sets">
        <fieldset disabled={busy}>
          <div className="set-pair">
            {choices.map((kind) => (
              <button
                key={kind}
                aria-pressed={g.kind === kind}
                onClick={() => change({ kind })}
              >
                {kind}
              </button>
            ))}
          </div>
          <label>
            Collection name
            <input
              maxLength={80}
              value={g.name}
              placeholder={
                g.kind === "Series"
                  ? "e.g. The Earthsea Cycle"
                  : "e.g. Signed first editions"
              }
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <div className="box-settings">
            <label>
              <input
                type="checkbox"
                checked={showBox}
                onChange={(e) => {
                  allow(e.target.checked);
                  display(
                    e.target.checked ? (box ?? defaultBox(g)) : undefined,
                  );
                  fail("");
                }}
              />{" "}
              Collector box in {room.name}
            </label>
            {showBox && box && (
              <div className="box-finishes">
                {finishes.map((f) => (
                  <button
                    type="button"
                    key={f}
                    aria-label={f + " finish"}
                    aria-pressed={box.finish === f}
                    onClick={() => display({ ...box, finish: f })}
                  >
                    <span style={{ background: cloth[f] }} />
                  </button>
                ))}
                <small>{box.finish}</small>
              </div>
            )}
            {clash.length > 0 && (
              <small>
                Shared with {clash.map((c) => c.name).join(", ")}. A book fits
                in one box per room.
              </small>
            )}
          </div>
          <label className="set-goal">
            Total volumes (optional)
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={99999}
              value={g.total ?? ""}
              placeholder="—"
              onChange={(e) =>
                change({ total: e.target.value ? +e.target.value : undefined })
              }
            />
          </label>
          <h3>
            {g.kind === "Series" ? "Reading order" : "In this set"} ·{" "}
            {g.members.length}
          </h3>
          {!g.members.length && <p>Tap books below to add them in order.</p>}
          {g.members.map((key, i) => (
            <div key={key} className="set-row">
              <small>{i + 1}</small>
              <span>{map.get(key)?.title}</span>
              <button
                className="set-up"
                disabled={i === 0}
                aria-label={"Move volume " + (i + 1) + " up"}
                onClick={() => move(i, -1)}
              >
                <Icon name="down" size={18} />
              </button>
              <button
                disabled={i === g.members.length - 1}
                aria-label={"Move volume " + (i + 1) + " down"}
                onClick={() => move(i, 1)}
              >
                <Icon name="down" size={18} />
              </button>
              <Btn
                name="close"
                title={"Remove volume " + (i + 1)}
                click={() =>
                  change({ members: g.members.filter((k) => k !== key) })
                }
              />
            </div>
          ))}
          {g.kind === "Collector set" &&
            groups.some((a) => a.kind === "Series" && a.id !== g.id) && (
              <label>
                Add a whole series
                <select
                  aria-label="Add a whole series"
                  value=""
                  onChange={(e) => {
                    const series = groups.find((a) => a.id === e.target.value);
                    if (series)
                      change({
                        members: [
                          ...g.members,
                          ...series.members.filter((i) => !selected.has(i)),
                        ],
                      });
                  }}
                >
                  <option value="">Choose a series…</option>
                  {groups
                    .filter((a) => a.kind === "Series" && a.id !== g.id)
                    .map((a) => (
                      <option
                        key={a.id}
                        value={a.id}
                        disabled={a.members.every((i) => selected.has(i))}
                      >
                        {a.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          <input
            type="search"
            aria-label="Find books to add"
            placeholder="Find a title, author or tag"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              more(14);
            }}
          />
          {available.slice(0, limit).map((b) => (
            <button
              key={b.id}
              className="set-choice"
              aria-label={"Include " + b.title}
              onClick={() => change({ members: [...g.members, b.id] })}
            >
              <Cover book={b} />
              <span>
                {b.title}
                <small>{b.author}</small>
              </span>
              <Icon name="plus" size={18} />
            </button>
          ))}
          {available.length > limit && (
            <button className="soft w-full" onClick={() => more(limit + 30)}>
              Show more books
            </button>
          )}
          {!available.length && (
            <p>
              {selected.size === data.books.length
                ? "All books included."
                : "No more matches."}
            </p>
          )}
          {original && (
            <button
              className="set-delete"
              onClick={() => {
                const n = data.presets.filter(
                  (p) => p.filters.collection === g.id,
                ).length;
                if (
                  confirm(
                    "Delete “" +
                      original.name +
                      "”" +
                      (n ? " and " + n + " linked filter preset(s)" : "") +
                      "? All books and files will stay in your library.",
                  )
                )
                  commit(original, true);
              }}
            >
              <Icon name="trash" size={17} /> Delete collection
            </button>
          )}
          <footer>
            {error && <p role="alert">{error}</p>}
            <div>
              <button onClick={back}>Cancel</button>
              <button className="primary" onClick={() => commit(g)}>
                {busy ? "Saving…" : "Save collection"}
              </button>
            </div>
          </footer>
        </fieldset>
      </div>
    </Modal>
  );
}
