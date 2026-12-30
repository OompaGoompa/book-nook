import { useMemo, useEffect } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { type Slot, type CaseSpan, rowY } from "../layout";
import { cloth } from "../boxes";
import { builder, texture, clean, shade, gold } from "./shapes";

// One woven frame per occupied run, with a foil-stamped title on the binding.
function makeCase(span: CaseSpan) {
  const { box, panel, finish } = builder("cloth");
  const { width: w, height: h, name, first, last } = span;
  const color = cloth[span.finish],
    depth = Math.min(0.463, (h - 0.052) * 0.68 + 0.055);
  const z = 0.26 - depth / 2;
  box(color, 0.07, h / 2, z, 0.14, h, depth, 0.008);
  box(color, w - 0.014, h / 2, z, 0.028, h, depth, 0.006);
  for (const y of [0.012, h - 0.012]) {
    box(color, w / 2, y, z, w, 0.024, depth, 0.005);
    box(gold, w / 2, y, 0.261, w - 0.012, 0.006, 0.003);
  }
  box(shade(color, 0.4), w / 2, h / 2, 0.26 - depth, w - 0.03, h - 0.04, 0.012);
  for (const x of [0.007, 0.132, w - 0.015])
    box(gold, x, h / 2, 0.261, 0.005, h - 0.024, 0.003);
  const map = texture(192, 896, (g) => {
    const foil = g.createLinearGradient(0, 0, 192, 0);
    foil.addColorStop(0, "#c68d4c");
    foil.addColorStop(0.5, "#fff0b0");
    foil.addColorStop(1, "#d8a053");
    g.strokeStyle = g.fillStyle = foil;
    g.lineWidth = 4;
    for (const y of [26, 36, 137, 751, 859, 869]) g.fillRect(17, y, 158, 4);
    g.save();
    g.translate(96, 87);
    g.rotate(Math.PI / 4);
    g.strokeRect(-25, -25, 50, 50);
    g.fillRect(-12, -12, 24, 24);
    g.restore();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 44px Georgia";
    g.fillText(
      first === last ? String(first) : first + "–" + last,
      96,
      807,
      152,
    );
    g.translate(96, 444);
    g.rotate(Math.PI / 2);
    g.font = "bold 70px Georgia";
    const label = name.length > 29 ? name.slice(0, 27) + "…" : name;
    g.fillText(label, 0, 0, 574);
  });
  panel(map, 0.07, h / 2, 0.264, 0.122, h - 0.015);
  return finish();
}
function Binding({
  slot,
  down,
  dim,
}: {
  slot: Slot;
  down: (e: ThreeEvent<PointerEvent>, s: Slot) => void;
  dim: boolean;
}) {
  const span = slot.box!;
  const mesh = useMemo(() => makeCase(span), [span]);
  useEffect(() => () => clean(mesh), [mesh]);
  return (
    <primitive
      object={mesh}
      visible={!dim}
      position={[span.left, rowY(slot.shelf, slot.row), 0]}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => down(e, slot)}
    />
  );
}
export function Slipcases({
  list,
  matched,
  down,
}: {
  list: Slot[];
  matched?: Set<string>;
  down: (e: ThreeEvent<PointerEvent>, s: Slot) => void;
}) {
  const runs = new Map<CaseSpan, Slot>();
  for (const slot of list)
    if (slot.box && (!runs.has(slot.box) || matched?.has(slot.book.id)))
      runs.set(slot.box, slot);
  return [...runs].map(([span, s]) => (
    <Binding
      key={span.id + ":" + span.first}
      dim={!!matched && !matched.has(s.book.id)}
      slot={s}
      down={down}
    />
  ));
}
