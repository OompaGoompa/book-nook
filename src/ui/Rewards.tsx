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
        id === "celestial"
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
            };
      edit({ ...room, ...theme, daylight: false });
    }
    close();
  }
  const badges = [
    ["Bookworm", l.minutes >= 30, "30 minutes"],
    ["Puzzle ace", l.wins >= 5, "5 wins"],
    ["Collector", l.owned.length >= 3, "3 rewards"],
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
        <div className="medals">
          {badges.map(([title, earned, goal]) => (
            <div key={title} data-won={earned}>
              <span>{earned ? "★" : "☆"}</span>
              {title}
              <small>{earned ? "Earned" : goal}</small>
            </div>
          ))}
        </div>
        <h3>Collection</h3>
        {status && <p role="status">{status}</p>}
        {gifts.map((g) => {
          const got = l.owned.includes(g.id);
          return (
            <div className="gift" key={g.id}>
              <span aria-hidden="true">{g.symbol}</span>
              <div>
                <b>{g.title}</b>
                <small>{g.hint}</small>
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
