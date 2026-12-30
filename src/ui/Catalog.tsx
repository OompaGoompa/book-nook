import { useLayoutEffect, useRef, useState } from "react";
import { type Item, id, onShelf } from "../model";
import { spec } from "../placement";
import { fromFile } from "../scene/custom";
import { registry } from "../scene/models";
import { Icon } from "./Icon";
import { current as library } from "../storage";
import previews from "./preview-images.json";
import "./catalog.css";

const pictures: Record<string, string> = previews;
const entries = Object.entries(registry);
const builtins = entries.filter(
  ([kind, s]) => kind !== "door" && s.category !== "Pets",
);
export const groups = [...new Set(builtins.map(([, s]) => s.category))].sort();
export type Imported = Pick<Item, "model" | "modelTitle" | "modelCategory">;

// Only swap pieces that share placement rules (e.g. a floor lamp can't replace wall lights).
export function variants(i: Item, earned: number) {
  const base = registry[i.kind];
  if (!base) return;
  const kinds = entries
    .filter(
      ([kind, s]) =>
        (kind !== "firefly" || library()?.rewards?.owned.includes("lantern")) &&
        s.category === base.category &&
        earned >= (s.minutes ?? 0) &&
        !!s.wall === !!base.wall &&
        !!s.small === !!base.small &&
        !!s.surface === !!base.surface &&
        onShelf(kind) === onShelf(i.kind) &&
        (kind === "rug") === (i.kind === "rug"),
    )
    .map(([kind]) => kind);
  return kinds.length > 1 ? kinds : undefined;
}

type Card = {
  kind: string;
  title: string;
  category: string;
  keywords?: string;
  custom?: Imported;
};
export function Catalog({
  items,
  earned,
  add,
  notify,
  group,
  setGroup,
  query,
  setQuery,
}: {
  items: Item[];
  earned: number;
  add: (kind: string, custom?: Imported) => void;
  notify: (s: string) => void;
  group: string;
  setGroup: (s: string) => void;
  query: string;
  setQuery: (s: string) => void;
}) {
  const [search, setSearch] = useState(!!query);
  const [importing, setImporting] = useState(false);
  const [category, setCategory] = useState(group === "All" ? "Decor" : group);
  const [file, setFile] = useState<File>();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const searchBox = useRef<HTMLInputElement>(null);
  const unique = new Map(items.filter((i) => i.model).map((i) => [i.kind, i]));
  const cards: Card[] = [
    ...Array.from(unique, ([kind, i]) => ({
      kind,
      title: spec(i).title,
      category: spec(i).category,
      keywords: "custom imported",
      custom: {
        model: i.model,
        modelTitle: i.modelTitle,
        modelCategory: i.modelCategory,
      },
    })),
    ...builtins
      .filter(
        ([kind, s]) =>
          (kind !== "firefly" ||
            library()?.rewards?.owned.includes("lantern")) &&
          earned >= (s.minutes ?? 0),
      )
      .map(([kind, s]) => ({ kind, ...s })),
  ];
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = cards.filter(
    (card) =>
      (group === "All" || group === card.category) &&
      words.every((word) =>
        [card.title, card.category, card.kind, card.keywords]
          .join(" ")
          .toLowerCase()
          .includes(word),
      ),
  );
  function top() {
    document.querySelector(".editor-body")?.scrollTo(0, 0);
  }
  const current = useRef(add);
  // Parsing a model can take several frames. Apply it to the most recent room.
  useLayoutEffect(() => {
    current.current = add;
    return () => {
      current.current = () => {};
    };
  }, [add]);
  const chips = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = chips.current,
      chip = row?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (row && chip)
      row.scrollLeft = Math.max(
        0,
        chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2,
      );
  }, [group, search, importing]);
  async function placeFile() {
    if (!file || !name.trim()) return;
    setBusy(true);
    try {
      const model = await fromFile(file);
      setGroup(category);
      setQuery("");
      current.current("custom-" + id(), {
        model,
        modelTitle: name.trim(),
        modelCategory: category,
      });
    } catch {
      const hint = "Choose a self-contained GLB or glTF up to 12 MB.";
      setError(hint);
      notify(hint);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Item catalog" className="bp-items">
      <div className="item-tools">
        {search ? (
          <div className="item-find">
            <Icon name="search" size={17} />
            <input
              aria-label="Search items"
              placeholder="Search all items"
              type="search"
              ref={searchBox}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                top();
              }}
            />
          </div>
        ) : (
          <div
            ref={chips}
            className="item-groups"
            role="group"
            aria-label="Item categories"
          >
            {["All", ...groups].map((g) => (
              <button
                key={g}
                aria-pressed={!importing && group === g}

                onClick={() => {
                  setGroup(g);
                  setImporting(false);
                  top();
                }}
              >
                {g}
              </button>
            ))}
          </div>
        )}
        <button
          className="item-tool"
          aria-label={search ? "Close item search" : "Search items"}
          onClick={() => {
            setImporting(false);
            setQuery("");
            setGroup("All");
            setSearch(!search);
            top();
            if (!search)
              requestAnimationFrame(() => searchBox.current?.focus());
          }}
        >
          <Icon name={search ? "close" : "search"} size={19} />
        </button>
        <button
          className="item-tool"
          aria-label={importing ? "Close model import" : "Import model"}
          aria-pressed={importing}
          onClick={() => {
            setSearch(false);
            setQuery("");
            setCategory(group === "All" ? "Decor" : group);
            setImporting(!importing);
            setFile(undefined);
            setName("");
            setError("");
            top();
          }}
        >
          <Icon name={importing ? "close" : "plus"} size={22} />
        </button>
      </div>
      {importing ? (
        <div className="item-import">
          <label>
            Import a model · GLB or glTF, up to 12 MB
            <input
              type="file"
              accept=".glb,.gltf"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setError("");
                setFile(f);
                setName(
                  f?.name
                    .replace(/\.(gltf|glb)$/i, "")
                    .replaceAll(/[-_]/g, " ")
                    .slice(0, 40) ?? "",
                );
              }}
            />
          </label>
          <label>
            Item name
            <input
              value={name}
              placeholder="My model"
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {groups.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button
            className="primary"
            disabled={busy || !file || !name.trim()}
            onClick={placeFile}
          >
            {busy ? "Loading…" : "Place model"}
          </button>
          <small>
            {error ||
              "Embed all textures. This model stays in the catalog while it’s in this room."}
          </small>
        </div>
      ) : matches.length ? (
        <div className="item-cards">
          {matches.map((c) => (
            <button
              key={c.kind}
              aria-label={c.title}
              onClick={() => add(c.kind, c.custom)}
            >
              {pictures[c.kind] ? (
                <img src={pictures[c.kind]} alt="" draggable="false" />
              ) : (
                <span>
                  <Icon name="grid" size={24} />
                  {c.custom ? "Imported" : c.category}
                </span>
              )}
              <strong>{c.title}</strong>
            </button>
          ))}
        </div>
      ) : (
        <div className="item-empty" role="status">
          No matching items
          <button
            onClick={() => {
              setQuery("");
              setGroup("All");
              setSearch(false);
            }}
          >
            Show all
          </button>
        </div>
      )}
    </section>
  );
}
