import { useEffect, useRef, useState } from "react";
import { clock } from "./files";
import { idle, player } from "./audio";
import type { Book } from "../model";
import { Cover } from "../ui/Entry";
import { Btn, Icon } from "../ui/Icon";

export function Player({
  book,
  close,
  visible,
  expand,
  wide,
}: {
  book: Book;
  close: () => void;
  visible: boolean;
  wide: boolean;
  expand: (v: boolean) => void;
}) {
  const [hidden, hide] = useState(false);
  const [s, set] = useState(idle);
  const send = useRef<ReturnType<typeof player> | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    send.current = player(book, set);
    return () => send.current?.("stop");
  }, [book]);
  useEffect(() => {
    const d = sheet.current;
    if (wide) d?.showModal();
    else d?.close();
  }, [wide]);
  const files = book.audio!;
  const play = (
    <Btn
      name={s.playing ? "pauseAudio" : "listen"}
      title={s.playing ? "Pause" : "Play audio"}
      disabled={!s.duration}
      click={() => send.current?.(s.playing ? "pause" : "play")}
      size={30}
    />
  );
  return (
    <>
      {!wide &&
        visible &&
        (hidden ? (
          <button
            className="bp-peek"
            aria-label="Show audio controls"
            onClick={() => hide(false)}
          >
            <Icon name="dance" />
          </button>
        ) : (
          <aside className="bp-mini">
            <button aria-label="Open player" onClick={() => expand(true)}>
              <Cover book={book} />
              <span>
                {book.title}
                <small>
                  {clock(s.time)} ·{" "}
                  {files.length > 1 ? "Track " + (s.index + 1) : "Audiobook"}
                </small>
              </span>
            </button>
            <button
              aria-label="Skip back 15 seconds"
              onClick={() => send.current?.("seek", s.time - 15)}
            >
              <Icon name="undo" />
              15
            </button>
            {play}
            <button
              aria-label="Skip forward 15 seconds"
              onClick={() => send.current?.("seek", s.time + 15)}
            >
              <Icon name="redo" />
              15
            </button>
            <Btn
              name="down"
              title="Hide audio controls"
              click={() => hide(true)}
            />
          </aside>
        ))}
      <dialog
        className="bp-player"
        ref={sheet}
        aria-label="Audiobook player"
        onCancel={() => expand(false)}
      >
        <header>
          <Btn
            name="down"
            title="Minimize player"
            click={() => expand(false)}
          />
          <strong>Now listening</strong>
          <Btn name="close" title="Stop listening" click={close} />
        </header>
        <Cover book={book} />
        <h2>{book.title}</h2>
        <p>{book.author}</p>
        {files.length > 1 ? (
          <select
            aria-label="Track"
            value={s.index}
            onChange={(e) => send.current?.("track", +e.target.value)}
          >
            {files.map((f, i) => (
              <option key={f.key} value={i}>
                {i + 1} · {f.name}
              </option>
            ))}
          </select>
        ) : (
          <small>{files[0].name}</small>
        )}
        {s.error ? (
          <p role="alert">{s.error}</p>
        ) : !s.duration ? (
          <p role="status">Opening audio…</p>
        ) : null}
        <input
          type="range"
          min={0}
          max={s.duration || 1}
          step={1}
          aria-label="Audio position"
          aria-valuetext={clock(s.time)}
          value={s.time}
          disabled={!s.duration}
          onChange={(e) => send.current?.("seek", +e.target.value)}
        />
        <div className="bp-time">
          <span>{clock(s.time)}</span>
          <span>−{clock(s.duration - s.time)}</span>
        </div>
        <div className="bp-transport">
          <button
            aria-label="Back 15 seconds"
            onClick={() => send.current?.("seek", s.time - 15)}
          >
            <Icon name="undo" />
            15
          </button>
          {play}
          <button
            aria-label="Forward 15 seconds"
            onClick={() => send.current?.("seek", s.time + 15)}
          >
            15
            <Icon name="redo" />
          </button>
        </div>
        <div className="bp-tools">
          <label>
            Speed
            <select
              value={s.speed}
              onChange={(e) => send.current?.("speed", +e.target.value)}
            >
              {[0.75, 1, 1.25, 1.5, 1.75, 2].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
          <label>
            Sleep timer
            <select
              value={s.deadline ? "active" : "0"}
              onChange={(e) => {
                const v = +e.target.value;
                send.current?.("sleep", v ? Date.now() / 1000 + v * 60 : 0);
              }}
            >
              {s.deadline > 0 && (
                <option value="active" disabled>
                  Until{" "}
                  {new Date(s.deadline * 1000).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </option>
              )}
              <option value="0">Off</option>
              {[10, 15, 30, 45, 60].map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
        </div>
      </dialog>
    </>
  );
}
