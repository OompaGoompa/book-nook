// A forward turn rolls the right edge toward the binding. A backward turn
// unrolls the previous leaf along exactly the same curve.
export function foldShape(progress: number, grip: number, width: number) {
  const lift = Math.sin(progress * Math.PI);
  const lean = (grip - 0.5) * 0.58 * lift;
  return {
    x: width * (1 - progress),
    slope: width * lean,
    bow: width * 0.047 * lift,
    radius: width * 0.24 * lift,
  };
}

// Draw only the reverse of the sheet and its cast shadow. The print stays
// native resolution, with one copy of the chapter regardless of curvature.
function curl(
  canvas: HTMLCanvasElement,
  front: HTMLElement,
  w: number,
  h: number,
  paper: string,
) {
  const dpr = Math.min(
    2,
    window.devicePixelRatio,
    Math.sqrt(1800000 / (w * h)),
  );
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext("2d")!;
  g.scale(canvas.width / w, canvas.height / h);
  return (dir: number, t: number, y: number, flipped: boolean) => {
    const { x, slope, bow, radius: r } = foldShape(dir > 0 ? t : 1 - t, y, w);
    // The flexible edge bows furthest at the grip. Sample the same curve
    // for the text mask and the paper silhouette, including the corners.
    const edge = (v: number) => x + slope * (0.5 - v) - bow * 4 * v * (1 - v);
    const points = [];
    const fixed = dir > 0 !== flipped ? "0%" : "100%";
    for (let i = 0; i <= 20; i++)
      points.push(edge(i / 20).toFixed(2) + "px " + i * 5 + "%");
    front.style.clipPath =
      "polygon(" + fixed + " 0%," + points.join(",") + "," + fixed + " 100%)";
    g.clearRect(0, 0, w, h);
    if (r < 0.1) return;
    g.save();
    // Use local coordinates along the sloping crease. Two quadratic
    // boundaries taper independently so the loose corners lift first.
    g.transform(1, 0, -slope / h, 1, edge(0), 0);
    const lean = Math.max(-1, Math.min(1, (y - 0.5) * 3));
    const top = r * (0.86 - 0.3 * lean),
      bottom = r * (0.86 + 0.3 * lean);
    const tip = Math.min(h * 0.095, r * 0.46);
    const topY = tip * (0.3 + 0.7 * lean),
      bottomY = h - tip * (0.3 - 0.7 * lean);
    const reverse = () => {
      g.moveTo(0, 0);
      g.quadraticCurveTo(-2 * bow, h / 2, 0, h);
      g.quadraticCurveTo(
        -bottom * 0.42,
        h + tip * lean * 0.1,
        -bottom,
        bottomY,
      );
      g.quadraticCurveTo(-r * 0.54, h * 0.5, -top, topY);
      g.quadraticCurveTo(-top * 0.42, tip * lean * 0.1, 0, 0);
      g.closePath();
    };
    const shadow = g.createLinearGradient(-1.55 * r, 0, 0.65 * r, 0);
    for (const [stop, shade] of [
      [0, 0],
      [0.3, 0.12],
      [0.58, 0.43],
      [0.72, 0.24],
      [0.9, 0.035],
      [1, 0],
    ] as const)
      shadow.addColorStop(stop, "rgba(12,7,4," + shade + ")");
    g.fillStyle = shadow;
    g.fillRect(-1.55 * r, 0, 2.2 * r, h);
    g.beginPath();
    reverse();
    g.fillStyle = paper;
    g.fill();
    const light = g.createLinearGradient(-1.2 * r, 0, 0, 0);
    for (const [stop, tint] of [
      [0, "#20160642"],
      [0.34, "#31180325"],
      [0.62, "#fff8e71a"],
      [0.72, "#ffffff34"],
      [0.82, "#fffefa10"],
      [0.95, "#28150550"],
      [1, "#140a0270"],
    ] as const)
      light.addColorStop(stop, tint);
    g.fillStyle = light;
    g.fill();
    g.lineWidth = 0.75;
    g.strokeStyle = "#fff9e57a";
    g.stroke();
    g.restore();
  };
}

export function leaf(
  el: HTMLElement,
  dir: number,
  preview?: number,
  adjacent?: () => Promise<HTMLElement>,
) {
  const host = el.parentElement!;
  host.querySelectorAll(".turn-sheet").forEach((s) => s.remove());
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const w = host.clientWidth,
    h = host.clientHeight,
    original = el.scrollLeft;
  if (!w || !h) return;
  const shell = document.createElement("div");
  shell.className = "turn-sheet";
  shell.setAttribute("aria-hidden", "true");
  shell.inert = true;
  const front = document.createElement("div");
  front.className = "turn-front";
  const sheet = el.cloneNode(true) as HTMLElement;
  sheet.classList.remove("bp-prose");
  sheet.classList.add("bp-measure", "turn-copy");
  const canvas = el.querySelector("canvas");
  if (canvas)
    sheet.querySelector("canvas")?.getContext("2d")?.drawImage(canvas, 0, 0);
  const roll = document.createElement("canvas");
  const draw = curl(roll, front, w, h, getComputedStyle(el).backgroundColor);
  roll.className = "turn-curl";
  front.append(sheet);
  shell.append(front, roll);
  el.after(shell);
  sheet.scrollLeft = original;
  sheet.scrollTop = el.scrollTop;
  const under = document.createElement("div");
  if (preview !== undefined) el.scrollLeft = preview * el.clientWidth;
  else {
    // Do not expose the current page a second time at chapter boundaries.
    under.className = "turn-under";
    shell.prepend(under);
    if (adjacent)
      void adjacent()
        .then((node) => {
          if (under.isConnected) {
            const next = sheet.cloneNode(false) as HTMLElement;
            next.append(node);
            under.append(next);
            if (dir < 0) next.scrollLeft = next.scrollWidth;
          }
          for (const img of node.querySelectorAll("img"))
            URL.revokeObjectURL(img.src);
        })
        .catch(() => {
          /* The reader reports section errors on commit. */
        });
  }
  const top = host.getBoundingClientRect().top;
  let flipped = false,
    at = 0,
    grip = 0.8,
    frame = 0;
  function paint() {
    frame = 0;
    draw(dir, at, grip, flipped);
  }
  paint();
  return {
    dir,
    move(amount: number, clientY?: number) {
      at = Math.min(0.97, Math.max(0, amount));
      if (clientY !== undefined)
        grip = Math.min(1, Math.max(0, (clientY - top) / h));
      if (!frame) frame = requestAnimationFrame(paint);
    },
    finish(commit: boolean) {
      cancelAnimationFrame(frame);
      if (!commit && preview !== undefined) {
        // Keep the two distinct pages visible during a spring-back, but put the
        // live page back now so a new gesture can interrupt it safely.
        sheet.scrollLeft = el.scrollLeft;
        el.scrollLeft = original;
        flipped = true;
        paint();
      } else if (commit) under.remove();
      const start = performance.now(),
        from = at,
        target = commit ? 1 : 0;
      const duration = commit ? 130 + 300 * (1 - at) : 110 + 150 * at;
      function settle(now: number) {
        if (!shell.isConnected) return;
        const t = Math.max(0, Math.min((now - start) / duration, 1));
        const eased = from === 0 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
        at = from + (target - from) * eased;
        if (t >= 1) return shell.remove();
        paint();
        requestAnimationFrame(settle);
      }
      requestAnimationFrame(settle);
    },
  };
}
