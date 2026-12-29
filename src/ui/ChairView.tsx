import { useEffect, useRef, useState, useMemo } from "react";
import { type Room, type Book, type Item } from "../model";
import { isPet } from "../companions";
import { readingOrder, type Seat } from "../sanctuary";
import { ImportFiles } from "../media/ImportFiles";
import { Cover, Modal } from "./Entry";
import { petTitle } from "./Activities";
import { Icon, Btn } from "./Icon";
import { PetFace } from "./PetFace";
import { useRefresh } from "../media/Journal";
import { clock } from "../media/files";

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b));
export function ChairView({
  room,
  seat,
  books,
  leave,
  edit,
  open,
  attach,
  update,
  atmosphere,
  playing,
  award,
  obscured,
  reading,
}: {
  room: Room;
  seat: Seat;
  books: Book[];
  leave: () => void;
  edit: () => void;
  open: (book: Book, audio: boolean) => void;
  attach: (b: Book, existing: boolean) => void;
  update: (s: Seat) => void;
  atmosphere: () => void;
  playing?: Book;
  award: (pet?: string) => void;
  obscured: boolean;
  reading: boolean;
}) {
  const [chosen, choose] = useState<string>();
  const [sheet, show] = useState("");
  const [query, search] = useState("");
  const [hidden, hide] = useState(false);
  const [seconds, tick] = useState(0);
  const [timing, time] = useState(false);
  const [cheer, say] = useState("");
  const aim = seat.gaze;
  const pointer = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const pets = room.items.filter(isPet),
    pet = pets.find((i) => i.id === seat.pet);
  useRefresh();
  const order = readingOrder(books);
  const picked =
    order.find((i) => i.book.id === chosen) ??
    order.find((i) => i.book.id === playing?.id) ??
    order[0];
  const book = picked?.book;
  const readable = !!book?.ebook;
  const audio = !!book?.audio;
  const rec = picked?.audio?.stamp ?? 0;
  const preferAudio =
    audio && (!readable || rec > (picked.reading?.stamp ?? 0));
  const info = preferAudio ? picked?.audio : picked?.reading;
  const reset = () => {
    aim.x = aim.y = 0;
    aim.zoom = 1;
    update({ ...seat });
  };
  const close = () => {
    show("");
    search("");
  };
  const reward = useRef(award);
  reward.current = award;
  const companion = useRef(pet);
  companion.current = pet;
  useEffect(() => {
    if (!timing && !reading) return;
    const id = setInterval(() => {
      if (!document.hidden) tick((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timing, reading]);
  useEffect(() => {
    if (seconds === 0 || seconds % 60 !== 0) return;
    reward.current(seconds % 300 === 0 ? companion.current?.id : undefined);
    if (seconds % 300 === 0 && companion.current)
      say(petTitle(companion.current) + " earned a heart");
  }, [seconds]);
  useEffect(() => {
    if (cheer) {
      const t = setTimeout(() => say(""), 2800);
      return () => clearTimeout(t);
    }
  }, [cheer]);
  const placement = useMemo(
    () => ({ top: "calc(50% + min(13dvh, 28vw))" }),
    [],
  );
  function welcome(item?: Item) {
    update({ ...seat, pet: item?.id, reaction: 0 });
    close();
    resetView();
  }
  function resetView() {
    aim.x = aim.y = 0;
    aim.zoom = 1;
  }
  const gesture = (x: number, y: number) => {
    aim.x = clamp(aim.x + x, -Math.PI, Math.PI);
    aim.y = clamp(aim.y + y, -0.63, 0.66);
    window.dispatchEvent(new Event("bp-look"));
  };
  return (
    <div
      className={"sanctuary" + (hidden ? " tucked" : "")}
      aria-label="Reading chair"
    >
      <div
        className="chair-look"
        tabIndex={0}
        role="region"
        aria-label="Drag to look around, pinch to zoom. Tap to hide or show controls."
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") hide(!hidden);
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            gesture(
              e.key === "ArrowLeft" ? 0.12 : e.key === "ArrowRight" ? -0.12 : 0,
              e.key === "ArrowUp" ? 0.09 : e.key === "ArrowDown" ? -0.09 : 0,
            );
          }
        }}
        onWheel={(e) => {
          aim.zoom = clamp(aim.zoom * Math.exp(-e.deltaY * 0.001), 0.88, 1.9);
          window.dispatchEvent(new Event("bp-look"));
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          moved.current = pointer.current.size > 1;
        }}
        onPointerMove={(e) => {
          const pts = pointer.current,
            prior = pts.get(e.pointerId);
          if (!prior) return;
          const dx = e.clientX - prior.x,
            dy = e.clientY - prior.y;
          if (!moved.current && Math.hypot(dx, dy) < 5) return;
          moved.current = true;
          const other = [...pts.values()].find((p) => p !== prior);
          if (other) {
            const old = Math.hypot(other.x - prior.x, other.y - prior.y);
            if (old > 2)
              aim.zoom = clamp(
                (aim.zoom *
                  Math.hypot(other.x - e.clientX, other.y - e.clientY)) /
                  old,
                0.88,
                1.9,
              );
            window.dispatchEvent(new Event("bp-look"));
          } else gesture((dx * 0.0036) / aim.zoom, (dy * 0.003) / aim.zoom);
          pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerCancel={(e) => pointer.current.delete(e.pointerId)}
        onPointerUp={(e) => {
          pointer.current.delete(e.pointerId);
          if (moved.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width,
            y = (e.clientY - rect.top) / rect.height;
          if (
            pet &&
            Math.abs(aim.x) < 0.17 &&
            Math.abs(aim.y) < 0.16 &&
            x > 0.19 &&
            x < 0.81 &&
            y > 0.57 &&
            y < 0.795
          ) {
            update({ ...seat, reaction: seat.reaction + 1 });
            say(petTitle(pet) + " snuggled closer");
          } else hide(!hidden);
        }}
      />
      {cheer && (
        <div role="status" style={placement} className="chair-cheer">
          <Icon name="heart" size={16} />
          {cheer}
        </div>
      )}
      <div className="chair-top">
        <button onClick={leave} aria-label="Leave chair">
          <Icon name="back" size={18} /> Room
        </button>
        {!hidden && (
          <div>
            {playing && (
              <Btn
                name="listen"
                title="Open player"
                click={() => open(playing, true)}
              />
            )}
            <Btn name="reset" title="Recenter chair" click={reset} />
            <Btn name="sun" title="Atmosphere" click={atmosphere} />
            <Btn name="edit" title="Edit seat" click={edit} />
          </div>
        )}
      </div>
      {!hidden && !obscured && (
        <>
          <div className="chair-tools">
            {pets.length > 0 && (
              <button aria-label="Choose companion" onClick={() => show("pet")}>
                <Icon name="paw" size={16} />
                {pet ? petTitle(pet) : "Invite"}
              </button>
            )}
            <button
              aria-label={
                timing ? "Pause reading timer" : "Start reading timer"
              }
              aria-pressed={timing}
              onClick={() => time(!timing)}
            >
              <Icon name={timing ? "pauseAudio" : "listen"} size={15} />
              {seconds || timing ? clock(seconds) : "Reading timer"}
            </button>
          </div>
          <div className="chair-tray">
            {book ? (
              <>
                <button
                  className="chair-book"
                  aria-label="Choose a book"
                  onClick={() => show("books")}
                >
                  <Cover book={book} />
                  <span>
                    <small>
                      {info ? "Continue · " + info.detail : "On your shelf"}
                    </small>
                    <strong>{book.title}</strong>
                    <small>{book.author}</small>
                  </span>
                  <Icon name="down" size={15} />
                </button>
                {readable && audio && (
                  <button
                    className="chair-alt"
                    onClick={() => open(book, !preferAudio)}
                    aria-label={preferAudio ? "Read instead" : "Listen instead"}
                  >
                    <Icon name={preferAudio ? "books" : "listen"} size={19} />
                  </button>
                )}
                <button
                  className="chair-open"
                  onClick={() =>
                    readable || audio ? open(book, preferAudio) : show("books")
                  }
                >
                  {readable || audio
                    ? preferAudio
                      ? "Listen"
                      : "Read"
                    : "Attach"}
                </button>
              </>
            ) : (
              <button className="chair-empty" onClick={() => show("books")}>
                <Icon name="books" /> Settle in with a book{" "}
                <Icon name="arrow" size={17} />
              </button>
            )}
          </div>
        </>
      )}
      {sheet === "pet" && (
        <Modal title="Reading companions" close={close}>
          <p>
            Read together for five minutes to earn a heart. Start the reading
            timer to count time with a paper book.
          </p>
          {pets.map((i) => (
            <button
              className="chair-pick"
              key={i.id}
              onClick={() => welcome(i)}
              aria-pressed={pet === i}
            >
              <PetFace kind={i.kind} color={i.color} /> {petTitle(i)}{" "}
              <small>{i.affection ?? 0} ♥</small>
            </button>
          ))}
          <button className="chair-pick" onClick={() => welcome()}>
            Read alone
          </button>
        </Modal>
      )}
      {sheet === "books" && (
        <Modal title="Choose a book" close={close}>
          {book && !readable && !audio && (
            <>
              <strong>Attach to {book.title}</strong>
              <ImportFiles
                book={book}
                done={(b) => {
                  attach(b, true);
                  choose(b.id);
                  close();
                }}
              />
            </>
          )}
          <ImportFiles
            done={(b) => {
              attach(b, false);
              choose(b.id);
              close();
            }}
          />
          {books.length > 5 && (
            <input
              type="search"
              placeholder="Search your books"
              aria-label="Search your books"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          {order
            .filter(({ book: b }) =>
              (b.title + " " + b.author)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map(({ book: b }) => (
              <button
                className="chair-pick"
                key={b.id}
                onClick={() => {
                  choose(b.id);
                  close();
                }}
                aria-pressed={book?.id === b.id}
              >
                <Cover book={b} />
                <span>
                  {b.title}
                  <small>
                    {[b.author, b.ebook && "Read", b.audio && "Listen"]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </span>
              </button>
            ))}
        </Modal>
      )}
    </div>
  );
}
