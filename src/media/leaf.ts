// The actual page remains at the saved reading position until release.
// Snapshot only the active section, and tear it down on cancel or a quick second swipe.
export function leaf(el: HTMLElement, dir: number, preview?: number) {
  el.parentElement?.querySelectorAll(".turn-sheet").forEach((s) => s.remove());
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const shell = document.createElement("div");
  shell.className = "turn-sheet";
  shell.setAttribute("aria-hidden", "true");
  shell.inert = true;
  const sheet = el.cloneNode(true) as HTMLElement;
  sheet.classList.remove("bp-prose");
  sheet.classList.add("bp-measure", "turn-copy");
  const canvas = el.querySelector("canvas");
  if (canvas)
    sheet.querySelector("canvas")?.getContext("2d")?.drawImage(canvas, 0, 0);
  shell.append(sheet);
  el.after(shell);
  sheet.scrollLeft = el.scrollLeft;
  sheet.scrollTop = el.scrollTop;
  const original = el.scrollLeft;
  if (preview !== undefined) el.scrollLeft = preview * el.clientWidth;
  shell.style.transformOrigin = dir > 0 ? "left center" : "right center";
  shell.style.setProperty("--direction", dir > 0 ? "to left" : "to right");
  let at = 0;
  function pose(v: number) {
    return {
      transform:
        "translateX(" +
        -dir * v * 13 +
        "%) rotateY(" +
        -dir * v * 86 +
        "deg) rotateZ(" +
        -dir * v * 0.8 +
        "deg)",
      filter: "brightness(" + (1 - v * 0.21) + ")",
    };
  }
  return {
    dir,
    move(amount: number) {
      at = Math.min(0.86, Math.max(0, amount));
      Object.assign(shell.style, pose(at));
    },
    finish(commit: boolean) {
      if (!commit) el.scrollLeft = original;
      const motion = shell.animate([pose(at), pose(commit ? 1 : 0)], {
        duration: commit ? Math.round(370 - at * 240) : 180,
        easing: "cubic-bezier(.22,.65,.28,1)",
        fill: "forwards",
      });
      motion.onfinish = motion.oncancel = () => shell.remove();
    },
  };
}
