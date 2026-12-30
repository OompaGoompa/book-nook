import { useLayoutEffect, useRef, useState } from "react";
import * as T from "three";
import { builder, clean } from "../scene/shapes";
import {
  type Rack,
  mount,
  initialRack,
  designs,
  minutes,
  finishes,
} from "../scene/relics";
import { type Item } from "../model";
import { activeRoom, current, edit } from "../storage";
import { sum, history } from "../sessions";

type Piece = NonNullable<Rack[number]>;
function Inspect({ piece }: { piece: Piece }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<(p: Piece) => void>(() => {});
  const angle = useRef({ x: 0.24, y: -0.12, zoom: 1 });
  const [zoomed, zoom] = useState(false);
  const [failed, fail] = useState(false);
  const draw = useRef(() => {});
  useLayoutEffect(() => {
    const el = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
      });
    } catch {
      fail(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 15);
    camera.position.z = 5;
    const key = new T.DirectionalLight(0xfff6ec, 2.1),
      rim = new T.DirectionalLight(0x89caff, 2.4);
    key.position.set(-2, 4, 4);
    rim.position.set(2, 2, -3);
    scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffc0b8, 1.78));
    let object = new T.Group(),
      swing = 0,
      frame = 0,
      previous = -1;
    draw.current = () => {
      const { x, y, zoom } = angle.current;
      object.rotation.set(x + swing, y - swing * 0.48, 0, "YXZ");
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    update.current = (p) => {
      scene.remove(object);
      clean(object);
      const b = builder();
      mount(b, p);
      object = b.finish();
      object.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material.roughness = 0.34;
          o.material.metalness = 0.19;
        }
      });
      scene.add(object);
      if (
        p.design !== previous &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        cancelAnimationFrame(frame);
        const start = performance.now();
        const lift = () => {
          swing =
            1.12 *
            Math.pow(Math.max(0, 1 - (performance.now() - start) / 440), 3);
          draw.current();
          if (swing) frame = requestAnimationFrame(lift);
        };
        lift();
      } else draw.current();
      previous = p.design;
    };
    function fit() {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.right = Math.max(1.56, (0.47 * w) / h);
      camera.left = -camera.right;
      camera.top = (camera.right * h) / w;
      camera.bottom = -camera.top;
      draw.current();
    }
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    fit();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      clean(object);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);
  useLayoutEffect(() => {
    update.current(piece);
  }, [piece]);
  const point = useRef({ x: 0, y: 0 });
  function turn(x: number, y: number) {
    angle.current.x += x;
    angle.current.y += y;
    draw.current();
  }
  if (failed)
    return (
      <p>3D preview unavailable. You can still change the display below.</p>
    );
  return (
    <>
      <canvas
        ref={canvas}
        aria-label={"3D view of " + designs[piece.design]}
        onPointerDown={(e) => {
          point.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          turn(
            (e.clientY - point.current.y) * 0.019,
            (e.clientX - point.current.x) * 0.015,
          );
          point.current = { x: e.clientX, y: e.clientY };
        }}
      />
      <p>Drag to rotate · Drag a slot above to swap</p>
      <div className="case-tools">
        <button aria-label="Turn left" onClick={() => turn(0, -Math.PI / 6)}>
          ↶
        </button>
        <button aria-label="Flip over" onClick={() => turn(Math.PI, 0)}>
          ↕
        </button>
        <button aria-label="Turn right" onClick={() => turn(0, Math.PI / 6)}>
          ↷
        </button>
        <button
          aria-label="Magnify"
          aria-pressed={zoomed}
          onClick={() => {
            angle.current.zoom = zoomed ? 1 : 1.55;
            zoom(!zoomed);
            draw.current();
          }}
        >
          ＋
        </button>
        <button
          aria-label="Center model"
          onClick={() => {
            zoom(false);
            angle.current = { x: 0.24, y: -0.12, zoom: 1 };
            draw.current();
          }}
        >
          ◎
        </button>
      </div>
    </>
  );
}
export function Collection({ item }: { item: Item }) {
  const [slot, pick] = useState(0);
  const rack = item.rack ?? initialRack;
  const piece = rack[slot],
    earned = Math.floor(sum(history(current())).seconds / 60);
  function put(next: Rack) {
    const room = activeRoom(current());
    edit({
      ...room,
      items: room.items.map((o) =>
        o.id === item.id ? { ...o, rack: next } : o,
      ),
    });
  }
  function equip(value: Piece | null) {
    put(rack.map((p, k) => (k === slot ? value : p)));
  }
  const source = useRef(-1);
  const [over, hover] = useState(-1);
  function swap(from: number, target: number) {
    if (from === target || from < 0 || target < 0) return;
    put(
      rack.map((p, k) =>
        k === target ? rack[from] : k === from ? rack[target] : p,
      ),
    );
    pick(target);
  }
  return (
    <>
      <div className="play-tabs rack-slots">
        {["Top", "Middle", "Bottom"].map((label, k) => (
          <button
            data-slot={k}
            data-over={over === k}
            aria-pressed={slot === k}
            key={k}
            onClick={(e) => {
              if (!e.detail) pick(k);
            }}
            onPointerDown={(e) => {
              source.current = k;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (source.current !== k) return;
              const hit = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest("button");
              hover(Number(hit?.dataset.slot ?? -1));
            }}
            onPointerUp={(e) => {
              const target = Number(
                document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest("button")?.dataset.slot ?? -1,
              );
              if (target === k) pick(k);
              else swap(k, target);
              source.current = -1;
              hover(-1);
            }}
            onPointerCancel={() => {
              source.current = -1;
              hover(-1);
            }}
          >
            <b>{label}</b>
            {rack[k] ? designs[rack[k]!.design] : "Empty"}
          </button>
        ))}
      </div>
      <div className="display-case">
        {piece ? (
          <>
            <h3>{designs[piece.design]}</h3>
            <Inspect piece={piece} />
          </>
        ) : (
          <div className="case-empty">Choose a piece to display</div>
        )}
      </div>
      <div className="case-finishes">
        {finishes.map(([name, color], k) => (
          <button
            key={name}
            disabled={!piece}
            aria-pressed={piece?.finish === k}
            onClick={() => piece && equip({ ...piece, finish: k })}
          >
            <i style={{ background: color }} />
            {name}
          </button>
        ))}
      </div>
      <div className="case-picks">
        {designs.map((title, k) => (
          <button
            className="soft"
            key={title}
            aria-pressed={piece?.design === k}
            disabled={earned < minutes[k]}
            onClick={() => equip({ design: k, finish: piece?.finish ?? 0 })}
          >
            {title}
            {earned < minutes[k] && <span>{minutes[k]} min</span>}
          </button>
        ))}
      </div>
      {earned < 60 && (
        <p className="text-sm">
          Read or listen to unlock rare pieces · {earned} / 60 min
        </p>
      )}
      <div className="play-actions">
        <button
          className="soft"
          disabled={!piece}
          onClick={() => swap(slot, (slot + 2) % 3)}
        >
          ↑ Move
        </button>
        <button
          className="soft"
          disabled={!piece}
          onClick={() => swap(slot, (slot + 1) % 3)}
        >
          ↓ Move
        </button>
        <button className="soft" disabled={!piece} onClick={() => equip(null)}>
          Store
        </button>
      </div>
    </>
  );
}
