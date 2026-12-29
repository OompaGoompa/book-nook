import { useState } from "react";
import { iphone, send } from "../platform";
const modes = ["System", "Light", "Dark"] as const;
type Mode = (typeof modes)[number];
const preference = matchMedia("(prefers-color-scheme: dark)");
let choice: Mode = "System";
try {
  choice = modes.find((m) => m === localStorage.getItem("bp-mode")) || "System";
} catch {
  /* optional preference */
}
function apply() {
  const dark = choice === "Dark" || (choice === "System" && preference.matches);
  document.documentElement.classList.toggle("dark", dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#13211e" : "#faf6ec");
}
function host() {
  if (iphone) void send("appearance", choice).catch(() => {});
}
preference.addEventListener("change", apply);
apply();
host();
export function Appearance() {
  const [mode, set] = useState(choice);
  return (
    <fieldset className="bp-appearance">
      <legend>Appearance</legend>
      <div>
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              choice = m;
              set(m);
              apply();
              host();
              try {
                localStorage.setItem("bp-mode", m);
              } catch {
                /* optional preference */
              }
            }}
          >
            {m}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
