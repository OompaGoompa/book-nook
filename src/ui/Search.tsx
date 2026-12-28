import { useState } from "react";
import type { Library, Book, Filters } from "../model";
import { save } from "../storage";
import { Cover, Modal } from "./Entry";
import { Btn, Icon } from "./Icon";
export function Search({
  d,
  filters: f,
  set,
  books,
  open,
  find,
  room,
  placed,
}: {
  d: Library;
  filters: Filters;
  set: (f: Filters) => void;
  books: Book[];
  open: (id: string) => void;
  find: (id: string) => void;
  room: boolean;
  placed: (id: string) => boolean;
}) {
  const [modal, show] = useState(false),
    [name, input] = useState(""),
    [list, mode] = useState(false),
    [expand, toggle] = useState(true);
  const active = Object.values(f).some(Boolean);
  function change(p: Filters) {
    set(p);
    toggle(true);
  }
  function item(b: Book) {
    return (
      <div key={b.id} className="book">
        <button
          onClick={() => {
            toggle(false);
            open(b.id);
          }}
        >
          <Cover book={b} />
          <span>
            {b.title}
            <small>{b.author}</small>
            {!room && (
              <small>
                {b.status} {b.favorite ? "♥" : ""}
              </small>
            )}
          </span>
        </button>
        {placed(b.id) ? (
          <Btn
            name="reset"
            title={"Find " + b.title + " in room"}
            click={() => {
              toggle(false);
              find(b.id);
            }}
          />
        ) : (
          <small>Off shelf</small>
        )}
      </div>
    );
  }
  return (
    <>
      <div className="searchbox">
        <div className="search card">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Search books…"
            aria-label="Search books"
            value={f.query || ""}
            onFocus={() => toggle(true)}
            onChange={(e) => change({ ...f, query: e.target.value })}
          />
          <Btn name="filters" title="Filters" click={() => show(true)} />
        </div>
        {(active || !room) && (
          <div className="results card">
            <div className="row px-2">
              <button onClick={() => toggle(!expand)}>
                {books.length} {books.length === 1 ? "book" : "books"}
                {room && <Icon name="down" size={14} />}
              </button>
              {active && <button onClick={() => change({})}>Clear</button>}
              {!room && (
                <Btn
                  name={list ? "grid" : "list"}
                  title={list ? "Grid" : "List"}
                  click={() => mode(!list)}
                />
              )}
            </div>
            {expand && room && <div className="hits">{books.map(item)}</div>}
          </div>
        )}
      </div>
      {!room && (
        <div
          className={"library " + (list ? "compact" : "")}
          key={String(active)}
        >
          {books.length ? (
            books.map(item)
          ) : (
            <p>
              {d.books.length
                ? "No books match these filters."
                : "Add your first book or load samples in Settings."}
            </p>
          )}
        </div>
      )}
      {modal && (
        <Modal title="Filter books" close={() => show(false)}>
          {d.presets.map((p, i) => (
            <div className="row" key={i}>
              <button
                onClick={() => {
                  change(p.filters);
                  show(false);
                }}
              >
                {p.name}
              </button>
              <Btn
                name="trash"
                title={"Delete " + p.name}
                click={() =>
                  save({ ...d, presets: d.presets.filter((o) => o !== p) })
                }
              />
            </div>
          ))}
          <div className="fields">
            {(
              ["genre", "tag", "author", "rating", "status", "year"] as const
            ).map((k) => {
              const options =
                k === "rating"
                  ? ["1", "2", "3", "4", "5"]
                  : [
                      ...new Set(
                        d.books
                          .flatMap((b) =>
                            k === "genre"
                              ? b.genres
                              : k === "tag"
                                ? b.tags
                                : k === "year"
                                  ? b.finished.slice(0, 4)
                                  : b[k],
                          )
                          .filter(Boolean),
                      ),
                    ].sort();
              return (
                <label key={k}>
                  {k === "year"
                    ? "Year read"
                    : k === "rating"
                      ? "Minimum rating"
                      : k}
                  <select
                    value={f[k] || ""}
                    onChange={(e) => change({ ...f, [k]: e.target.value })}
                  >
                    <option value="">All</option>
                    {options.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              );
            })}
            {(["min", "max"] as const).map((k) => (
              <label key={k}>
                {k} pages
                <input
                  type="number"
                  min="0"
                  value={f[k] || ""}
                  onChange={(e) => change({ ...f, [k]: e.target.value })}
                />
              </label>
            ))}
            <label className="col-span-2">
              <input
                type="checkbox"
                checked={!!f.favorite}
                onChange={(e) =>
                  change({ ...f, favorite: e.target.checked ? "yes" : "" })
                }
              />{" "}
              Favorites only
            </label>
          </div>
          <div className="row my-4">
            <input
              aria-label="Preset name"
              placeholder="Preset name"
              value={name}
              onChange={(e) => input(e.target.value)}
            />
            <button
              disabled={!name.trim()}
              className="soft"
              onClick={() => {
                save({
                  ...d,
                  presets: [...d.presets, { name: name.trim(), filters: f }],
                });
                input("");
              }}
            >
              Save
            </button>
          </div>
          <div className="row">
            <button onClick={() => change({})}>Clear</button>
            <button className="primary" onClick={() => show(false)}>
              Show {books.length} books
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
