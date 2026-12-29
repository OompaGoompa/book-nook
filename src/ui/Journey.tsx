import { useEffect, useState } from "react";
import type { Library, Book } from "../model";
import { current, save } from "../storage";
import {
  byDay,
  dayKey,
  duration,
  history,
  period,
  sum,
  totals,
  type Activity,
} from "../sessions";
import { usePaper, paper, finishTime } from "../tracking";
import { clock, resume } from "../media/files";
import { progress } from "../media/Journal";
import { Icon } from "./Icon";
import { Cover, Modal } from "./Entry";
import { JourneyArt } from "./JourneyArt";
import "./journey.css";

const label = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function breakdown(rows: Activity[]) {
  const { read, listen } = sum(rows);
  return (
    <div className="j-split">
      <span>
        <i />
        {duration(read)} reading
      </span>
      <span>
        <i />
        {duration(listen)} listening
      </span>
    </div>
  );
}
function estimate(book: Book, rows: Activity[]) {
  if (book.status === "Read") return;
  const reading = progress(book, false),
    audio = progress(book, true);
  if (book.audio && audio && (!reading || audio.stamp >= reading.stamp)) {
    const p = resume(book.audio[0], {
      duration: 0,
      time: 0,
      speed: 1,
      index: 0,
    });
    const remaining = (p.duration - p.time) / p.speed;
    if (remaining > 0)
      return (
        duration(remaining) +
        (book.audio.length > 1 ? " left in track " + (p.index + 1) : " left") +
        " at " +
        p.speed +
        "×"
      );
  }
  const spent = sum(rows).read;
  if (reading && spent >= 30 && reading.ratio > 0 && reading.ratio < 1)
    return (
      "About " +
      duration(spent * (1 / reading.ratio - 1)) +
      " left at your pace"
    );
}
export function BookTime({ book, data }: { book: Book; data: Library }) {
  const rows = (data.activity ?? []).filter((r) => r.book === book.id);
  if (!rows.length) return null;
  return (
    <div className="j-book-time">
      <strong>{duration(sum(rows).seconds)} spent with this book</strong>
      {breakdown(rows)}
      <small>{estimate(book, rows)}</small>
    </div>
  );
}
function Recap({
  data,
  rows,
  close,
}: {
  data: Library;
  rows: Activity[];
  close: () => void;
}) {
  const now = new Date().getFullYear();
  const [year, pick] = useState(String(now));
  const finished = data.books.filter(
    (b) =>
      !b.sample && b.status === "Read" && b.finished.startsWith(year + "-"),
  );
  const years = [
    ...new Set([
      String(now),
      ...rows.map((r) => r.day.slice(0, 4)),
      ...data.books
        .filter((b) => !b.sample && b.finished)
        .map((b) => b.finished.slice(0, 4)),
    ]),
  ]
    .filter((y) => /^\d{4}$/.test(y))
    .sort()
    .reverse();
  const subset = rows.filter((r) => r.day.startsWith(year + "-"));
  const days = byDay(subset);
  const favorite = data.books
    .map((b) => ({
      b,
      time: sum(subset.filter((r) => r.book === b.id)).seconds,
    }))
    .sort((a, b) => b.time - a.time)[0];
  const best = Object.keys(days).sort((a, b) => days[b] - days[a])[0];
  return (
    <Modal close={close} title="Year in books">
      <select
        value={year}
        aria-label="Recap year"
        onChange={(e) => pick(e.target.value)}
      >
        {years.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
      <div className="j-recap">
        <JourneyArt />
        <small>
          {year} · {Object.keys(days).length} active{" "}
          {Object.keys(days).length === 1 ? "day" : "days"}
        </small>
        <h2>{duration(sum(subset).seconds)}</h2>
        <span>
          {finished.length} {finished.length === 1 ? "book" : "books"} finished
        </span>
      </div>
      {breakdown(subset)}
      {favorite?.time > 0 && (
        <div className="j-fave">
          <Cover book={favorite.b} />
          <div>
            <small>Most time together</small>
            <strong>{favorite.b.title}</strong>
            <small>{duration(favorite.time)}</small>
          </div>
        </div>
      )}
      {best && (
        <p>
          Best day · {label(best)} · {duration(days[best])}
        </p>
      )}
      {finished.length ? (
        <>
          <p>
            {finished.reduce((n, b) => n + b.pages, 0).toLocaleString()} pages
            in finished books
          </p>
          <div className="j-lineup">
            {finished.map((b) => (
              <div key={b.id} title={b.title}>
                <Cover book={b} />
                <small>{b.title}</small>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p>
          Mark a book finished to add it to this year’s collection. Sample books
          are excluded.
        </p>
      )}
    </Modal>
  );
}
function Calendar({
  days,
  goal,
  select,
  selected,
  today,
}: {
  days: Record<string, number>;
  goal: number;
  select: (day: string) => void;
  selected: string;
  today: string;
}) {
  const [month, move] = useState(today.slice(0, 7));
  const first = new Date(month + "-01T12:00:00");
  const y = first.getFullYear(),
    m = first.getMonth();
  const count = new Date(y, m + 1, 0).getDate();
  const change = (delta: number) => {
    move(dayKey(new Date(y, m + delta, 1)).slice(0, 7));
    select("");
  };
  return (
    <div className="j-card j-calendar">
      <header>
        <h2>
          {first.toLocaleString(undefined, { month: "long", year: "numeric" })}
        </h2>
        <div>
          <button aria-label="Previous month" onClick={() => change(-1)}>
            <Icon name="back" size={17} />
          </button>
          <button
            disabled={month === today.slice(0, 7)}
            aria-label="Next month"
            onClick={() => change(1)}
          >
            <Icon name="arrow" size={17} />
          </button>
        </div>
      </header>
      <div className="j-month">
        {["M", "T", "W", "T", "F", "S", "S"].map((c, i) => (
          <small key={i}>{c}</small>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = dayKey(new Date(y, m, i + 1)),
            time = days[date] ?? 0;
          return (
            <button
              key={date}
              className={date === today ? "today" : ""}
              aria-label={label(date) + ", " + duration(time)}
              disabled={date > today}
              aria-pressed={selected === date}
              style={
                i
                  ? undefined
                  : { gridColumnStart: ((first.getDay() + 6) % 7) + 1 }
              }
              onClick={() => select(selected === date ? "" : date)}
            >
              <span
                data-level={
                  time >= goal ? 3 : time >= goal * 0.5 ? 2 : time > 0 ? 1 : 0
                }
              >
                {i + 1}
              </span>
            </button>
          );
        })}
      </div>
      <div className="j-key">
        <span>Less</span>
        {[0, 1, 2, 3].map((i) => (
          <i key={i} data-level={i} />
        ))}
        <span>Goal met</span>
      </div>
    </div>
  );
}
export function Journey({
  data,
  open,
  stats,
  finish,
  decorate,
}: {
  data: Library;
  open: (id: string) => void;
  stats: () => void;
  finish: (b: Book) => void;
  decorate: () => void;
}) {
  const [sheet, show] = useState(""),
    [range, choose] = useState("Week"),
    [picked, pick] = useState(""),
    [bookId, focus] = useState("");
  const [now, setNow] = useState(() => new Date());
  const { running, seconds, book: paperId, blocked } = usePaper();
  const [target, setTarget] = useState(paperId);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  const rows = history(data),
    days = byDay(rows),
    today = dayKey(now),
    goal = data.goal ?? 15;
  const { today: value, streak } = totals(days, now);
  const time = sum(rows).seconds;
  const subset = picked
    ? rows.filter((r) => r.day === picked)
    : period(rows, range, now);
  const books = new Map(data.books.map((b) => [b.id, b]));
  const latest = Array.from(
    new Set([...subset].sort((a, b) => b.last - a.last).map((r) => r.book)),
  );
  const book = books.get(bookId),
    visits = rows
      .filter((r) => r.book === bookId)
      .sort((a, b) => b.day.localeCompare(a.day));
  const close = () => show("");
  const level = Math.min(1, value / (60 * goal));
  const monthLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return (
    <div className="journey">
      <div className="j-wrap">
        <header className="j-header">
          <div>
            <small>{monthLabel}</small>
            <h1>My journey</h1>
          </div>
          <button aria-label="Year in books" onClick={() => show("year")}>
            <Icon name="spark" size={17} /> {now.getFullYear()} recap
          </button>
        </header>
        <div className="j-columns">
          <div>
            <div className="j-hero">
              <JourneyArt />
              <div className="j-hero-info">
                <button
                  aria-label="Set daily goal"
                  onClick={() => show("goal")}
                >
                  <span>Daily goal</span>
                  <Icon name="edit" size={14} />
                </button>
                <strong
                  style={{ fontSize: value >= 6000 ? "34px" : undefined }}
                >
                  {Math.floor(value / 60)}
                  <em> / {goal} min</em>
                </strong>
                <div
                  className="j-gauge"
                  role="progressbar"
                  aria-label="Minutes today"
                  aria-valuenow={Math.min(goal, Math.floor(value / 60))}
                  aria-valuemax={goal}
                >
                  <i style={{ width: level * 100 + "%" }} />
                </div>
                <span>
                  {level === 1 ? "Goal reached!" : duration(value) + " today"}
                </span>
              </div>
              <div className="j-streak">
                <Icon name="spark" size={17} />
                {streak}-day streak<span>·</span>
                {Object.keys(days).length} active{" "}
                {Object.keys(days).length === 1 ? "day" : "days"}
              </div>
            </div>
            <div className="j-timer j-card">
              <button
                onClick={() => {
                  setTarget(paperId);
                  show("timer");
                }}
                aria-label="Choose paper book"
              >
                <Icon name="books" />
                <span>
                  <strong>{books.get(paperId)?.title ?? "Paper book"}</strong>
                  <small>
                    {running
                      ? "Timing · " + clock(seconds)
                      : blocked
                        ? "Pause audio to start"
                        : seconds
                          ? clock(seconds) + " · saved"
                          : "Manual timer"}
                  </small>
                </span>
              </button>
              <button
                className="j-pill"
                disabled={blocked}
                onClick={() => {
                  if (running) paper(paperId, false);
                  else if (seconds) paper(paperId, true);
                  else {
                    setTarget(paperId);
                    show("timer");
                  }
                }}
              >
                <Icon name={running ? "pauseAudio" : "listen"} size={15} />
                {running ? "Pause" : seconds ? "Resume" : "Start"}
              </button>
            </div>
            <div className="j-card j-summary">
              <div className="j-tabs">
                {["Today", "Week", "Month", "Year", "All time"].map((r) => (
                  <button
                    key={r}
                    aria-pressed={!picked && range === r}
                    onClick={() => {
                      choose(r);
                      pick("");
                    }}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="j-total">
                <div>
                  <small>
                    {picked
                      ? label(picked)
                      : range === "All time"
                        ? "Lifetime"
                        : range === "Today"
                          ? "Today"
                          : "This " + range.toLowerCase()}
                  </small>
                  <strong
                    aria-label="Tracked time"
                    data-seconds={Math.floor(sum(subset).seconds)}
                  >
                    {duration(sum(subset).seconds)}
                  </strong>
                </div>
                <button onClick={stats} aria-label="Library statistics">
                  <Icon name="stats" size={19} />
                </button>
              </div>
              {breakdown(subset)}
            </div>
            <div className="j-card j-history">
              <h2>Book history</h2>
              {!latest.length && (
                <p>
                  Open a book, play a recording or start a paper timer. Your
                  time will appear here.
                </p>
              )}
              {latest.map((id) => {
                const b = books.get(id),
                  items = subset.filter((r) => r.book === id);
                return b ? (
                  <button
                    key={id}
                    className="j-row"
                    onClick={() => {
                      focus(id);
                      show("book");
                    }}
                  >
                    <Cover book={b} />
                    <span>
                      {b.title}
                      <small>
                        {estimate(
                          b,
                          rows.filter((r) => r.book === id),
                        ) ||
                          b.author ||
                          b.status}
                      </small>
                    </span>
                    <b>{duration(sum(items).seconds)}</b>
                    <Icon name="next" size={14} />
                  </button>
                ) : (
                  <p key={id}>
                    {id ? "Removed book" : "Unassigned reading"} ·{" "}
                    {duration(sum(items).seconds)}
                  </p>
                );
              })}
            </div>
          </div>
          <div>
            <Calendar
              {...{ days, today }}
              goal={goal * 60}
              selected={picked}
              select={(day) => {
                pick(day);
                if (day)
                  document
                    .querySelector(".j-summary")
                    ?.scrollIntoView({ block: "nearest" });
              }}
            />
            <div className="j-card j-rewards">
              <h2>Reading companions</h2>
              <p>
                Every five minutes earns a heart for your chair companion or
                closest pet. Choose Read alone in the chair to take a break from
                rewards.
              </p>
              {[
                [15, "Moon lantern"],
                [60, "Golden hourglass"],
              ].map(([n, name]) => (
                <div key={n}>
                  <Icon name={n === 15 ? "moon" : "spark"} />
                  <span>
                    {name}
                    <small>
                      {time >= Number(n) * 60
                        ? "Unlocked in Edit → Objects"
                        : duration(Number(n) * 60 - time) + " to unlock"}
                    </small>
                  </span>
                  {time >= Number(n) * 60 && (
                    <button className="j-pill" onClick={decorate}>
                      Decorate
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="j-note">
              Listening counts actual play time, including at faster speeds.
              Reading pauses after three minutes without activity. Week starts
              Monday. Tap a date for its history.
            </p>
          </div>
        </div>
      </div>
      {sheet === "year" && <Recap rows={rows} data={data} close={close} />}
      {sheet === "goal" && (
        <Modal title="Daily goal" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({
                ...current(),
                goal: Number(new FormData(e.currentTarget).get("goal")),
              });
              close();
            }}
          >
            <label>
              Minutes per day
              <input
                required
                name="goal"
                type="number"
                min={1}
                max={240}
                defaultValue={goal}
              />
            </label>
            <p>Reading and listening both count toward your goal.</p>
            <button className="primary w-full">Save goal</button>
          </form>
        </Modal>
      )}
      {sheet === "timer" && (
        <Modal title="Paper book" close={close}>
          <label>
            Book
            <select
              aria-label="Paper book title"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              <option value="">Unassigned reading</option>
              {data.books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <p>
            Keep the app open while you read. Time pauses when the app is
            hidden. Starting a new timer keeps previous minutes in history.
          </p>
          <button
            className="primary w-full"
            disabled={blocked}
            onClick={() => {
              paper(target, true, true);
              close();
            }}
          >
            {blocked ? "Pause audio first" : "Start timer"}
          </button>
          {seconds > 0 && (
            <button
              className="w-full mt-2"
              onClick={() => {
                paper("", false, true);
                close();
              }}
            >
              End session
            </button>
          )}
        </Modal>
      )}
      {sheet === "book" && book && (
        <Modal title="Reading history" close={close}>
          <div className="j-fave">
            <Cover book={book} />
            <div>
              <strong>{book.title}</strong>
              <small>{book.author}</small>
              <small>{estimate(book, visits)}</small>
            </div>
          </div>
          {breakdown(visits)}
          <button
            className="primary w-full mt-4"
            onClick={() => {
              close();
              open(book.id);
            }}
          >
            Open book
          </button>
          {book.status !== "Read" && (
            <button
              className="soft w-full mt-2"
              onClick={() => {
                finishTime();
                close();
                finish(book);
              }}
            >
              Mark as finished
            </button>
          )}
          {visits.map((r) => (
            <div key={r.day} className="j-day">
              <strong>{label(r.day)}</strong>
              {breakdown([r])}
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}
