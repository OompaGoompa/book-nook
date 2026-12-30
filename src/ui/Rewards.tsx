import { history, sum } from "../sessions";
import { useState } from "react";
import type { Library, Room } from "../model";
import { claim, redeem, gifts, ledger } from "../rewards";
import { useStore, buyOrClaim, current, activeRoom, edit } from "../storage";
import { place } from "../placement";
import { piece } from "../sample";
import { Modal } from "./Entry";
import "./rewards.css";

export function Rewards({ data, close }: { data: Library; close: () => void }) {
  const pending = useStore((s) => s.rewardWrite);
  const l = ledger(pending ? { ...data, rewards: pending.before } : data);
  const [status, say] = useState("");
  function useGift(id: string) {
    const room = activeRoom(current());
    if (id === "lantern") {
      const next = place(room, piece("firefly", 0, 1.7, "#2f7669"), true, true);
      if (!next) return say("Make room for the lamp first.");
      edit(next);
    } else {
      const theme: Partial<Room> =
        gifts.find((g) => g.id === id)?.theme ??
        (id === "celestial"
          ? {
              wall: "#324654",
              paper: "Stars",
              floor: "Walnut",
              curtains: "#d79843",
              light: "Night",
              scenery: "Evergreen",
              weather: "Clear",
            }
          : {
              wall: "#9b6552",
              paper: "Plain",
              floor: "Honey oak",
              curtains: "#efae62",
              light: "Evening",
              scenery: "Alpine",
              weather: "Snow",
            });
      edit({ ...room, ...theme, daylight: false });
    }
    close();
  }
  const rows = history(data),
    totals = sum(rows),
    days = new Set(rows.map((r) => r.day)).size;
  const badges = [
    ["Bookworm", l.minutes >= 30, "30 minutes"],
    ["Puzzle ace", l.wins >= 5, "5 wins"],
    ["Collector", l.owned.length >= 3, "3 rewards"],
    ["First leaf", totals.read >= 300, "5 min reading"],
    ["All ears", totals.listen >= 300, "5 min audio"],
    ["Two worlds", totals.read >= 600 && totals.listen >= 600, "10 min each"],
    ["Regular", days >= 7, "7 active days"],
    ["Resident", days >= 30, "30 active days"],
    ["Champion", l.wins >= 25, "25 wins"],
    ["Curator", l.owned.length >= 8, "8 rewards"],
    ["Deep dive", l.minutes >= 300, "5 hours"],
    ["Legend", l.minutes >= 1500, "25 hours"],
  ] as const;
  return (
    <Modal title="Room rewards" close={close}>
      <section className="reward-box">
        <div className="vault">
          <div>
            <span>Coins</span>
            <strong>{l.coins}</strong>
          </div>
          <div>
            <b>Daily challenge</b>
            <p>Read or listen for 5 min, or clear a new level.</p>
            <button
              disabled={!!pending || !l.ready || l.claimed}
              onClick={() =>
                buyOrClaim("daily", claim, (ok) =>
                  say(
                    ok
                      ? "Daily bonus saved"
                      : "Could not save. Please try again.",
                  ),
                )
              }
            >
              {pending?.key === "daily"
                ? "Saving…"
                : l.claimed
                  ? "Collected today"
                  : l.ready
                    ? "Collect 5 coins"
                    : l.read + " / 5 min · 0 / 1 level"}
            </button>
          </div>
        </div>
        <p>
          Earn 1 coin per minute and 3 for each new puzzle or arcade level you
          clear. Play offline, with no purchases.
        </p>
        <details className="medal-case">
          <summary>
            Achievements · {badges.filter(([, won]) => won).length} /{" "}
            {badges.length}
          </summary>
          <div className="medals">
            {badges.map(([title, earned, goal]) => (
              <div key={title} data-won={earned}>
                <span>{earned ? "★" : "☆"}</span>
                {title}
                <small>{earned ? "Earned" : goal}</small>
              </div>
            ))}
          </div>
        </details>
        <h3>
          Collection · {l.owned.length} / {gifts.length}
        </h3>
        <progress
          aria-label="Rewards collected"
          max={gifts.length}
          value={l.owned.length}
        />
        {status && <p role="status">{status}</p>}
        {gifts.map((g) => {
          const got = l.owned.includes(g.id);
          return (
            <div className="gift" key={g.id}>
              <span
                aria-hidden="true"
                style={
                  g.theme
                    ? {
                        background:
                          "linear-gradient(145deg," +
                          g.theme.wall +
                          " 50%," +
                          g.theme.curtains +
                          " 50%)",
                      }
                    : undefined
                }
              >
                {g.symbol}
              </span>
              <div>
                <b>{g.title}</b>
                <small>{g.hint}</small>
                {!got && l.coins < g.cost && (
                  <small>{g.cost - l.coins} coins to go</small>
                )}
              </div>
              {got ? (
                ["scarf", "comet"].includes(g.id) ? (
                  <b>Owned</b>
                ) : (
                  <button
                    className="soft"
                    onClick={() => useGift(g.id)}
                    aria-label={
                      g.id === "lantern"
                        ? "Place Firefly lamp"
                        : "Apply " + g.title
                    }
                  >
                    {g.id === "lantern" ? "Place" : "Apply"}
                  </button>
                )
              ) : (
                <button
                  aria-label={"Unlock " + g.title + " for " + g.cost + " coins"}
                  className="primary"
                  disabled={!!pending || l.coins < g.cost}
                  onClick={() => {
                    buyOrClaim(
                      g.id,
                      (d) => redeem(d, g.id),
                      (ok) =>
                        say(
                          ok
                            ? g.title + " unlocked"
                            : "Could not save. Please try again.",
                        ),
                    );
                  }}
                >
                  {pending?.key === g.id ? "Saving…" : g.cost + " coins"}
                </button>
              )}
            </div>
          );
        })}
      </section>
    </Modal>
  );
}
