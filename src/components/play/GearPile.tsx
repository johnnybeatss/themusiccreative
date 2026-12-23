"use client";

import { useEffect, useRef } from "react";
import { GEAR, type GearName } from "./gear";

type Piece = { name: GearName; h: number; at: number };

// h = height as a share of the pile's scale, at = drop position across the
// width. Drawn back to front.
const PIECES: Piece[] = [
  { name: "speaker", h: 1.15, at: 0.9 },
  { name: "guitar", h: 1.55, at: 0.72 },
  { name: "cd", h: 0.9, at: 0.8 },
  { name: "headphones", h: 1.05, at: 0.6 },
  { name: "mic-vintage", h: 0.95, at: 0.68 },
  { name: "mic-handheld", h: 1.05, at: 0.86 },
  { name: "cd", h: 0.6, at: 0.55 },
];

// Real rigid-body physics (matter-js, loaded only when this mounts). The
// gear drops into the hero once, piles up, and can be grabbed and thrown.
// Any element in the same section marked data-solid is something the gear
// can land on, so it never buries the buttons.
export default function GearPile() {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let teardown = () => {};

    import("matter-js").then(({ default: M }) => {
      if (cancelled) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const engine = M.Engine.create({ enableSleeping: true });
      engine.gravity.y = 1.1;

      let W = root.clientWidth;
      let H = root.clientHeight;
      const small = W < 768;
      const unit = small ? Math.min(W * 0.27, 120) : Math.min(W * 0.135, 200);

      const bodies = PIECES.map((p, i) => {
        const g = GEAR[p.name];
        const h = unit * p.h;
        const w = (h * g.w) / g.h;
        const at = small ? 0.12 + (i / (PIECES.length - 1)) * 0.76 : p.at;
        const opts = { restitution: 0.35, friction: 0.5, frictionAir: 0.012, density: 0.0012 };
        const y = reduced || small ? H - unit * (0.8 + i * 0.35) : -h * 0.6 - i * unit * 0.45;
        const body =
          p.name === "cd"
            ? M.Bodies.circle(W * at, y, h / 2, opts)
            : p.name === "headphones"
              ? M.Bodies.circle(W * at, y, h * 0.46, opts)
              : M.Bodies.rectangle(W * at, y, w * 0.9, h * 0.96, {
                  ...opts,
                  chamfer: { radius: Math.min(w, h) * 0.2 },
                });
        M.Body.setAngle(body, ((i * 37) % 50) / 50 - 0.5);
        const img = imgRefs.current[i]!;
        img.style.width = `${w}px`;
        img.style.height = `${h}px`;
        return { body, img, w, h };
      });

      let statics: Matter.Body[] = [];
      const buildStatics = () => {
        M.Composite.remove(engine.world, statics);
        const t = 400;
        const fixed = { isStatic: true, friction: 0.7 };
        statics = [
          M.Bodies.rectangle(W / 2, H + t / 2, W * 3, t, fixed),
          M.Bodies.rectangle(-t / 2, H / 2, t, H * 6, fixed),
          M.Bodies.rectangle(W + t / 2, H / 2, t, H * 6, fixed),
        ];
        if (W >= 768) {
          const r0 = root.getBoundingClientRect();
          root.parentElement?.querySelectorAll("[data-solid]").forEach((el) => {
            const r = el.getBoundingClientRect();
            statics.push(
              M.Bodies.rectangle(
                r.left - r0.left + r.width / 2,
                r.top - r0.top + r.height / 2,
                r.width + 24,
                r.height + 24,
                fixed
              )
            );
          });
        }
        M.Composite.add(engine.world, statics);
      };
      buildStatics();
      M.Composite.add(engine.world, bodies.map((b) => b.body));

      const draw = () => {
        for (const { body, img, w, h } of bodies) {
          img.style.transform = `translate3d(${body.position.x - w / 2}px, ${body.position.y - h / 2}px, 0) rotate(${body.angle}rad)`;
          img.style.opacity = "1";
        }
      };

      if (reduced) {
        for (let i = 0; i < 400; i++) M.Engine.update(engine, 1000 / 60);
      }
      draw();

      // Grabbing
      let grab: { c: Matter.Constraint; id: number } | null = null;
      const local = (e: PointerEvent) => {
        const r = root.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const onDown = (e: PointerEvent) => {
        const i = imgRefs.current.indexOf(e.target as HTMLImageElement);
        if (i < 0 || grab) return;
        const { body, img } = bodies[i];
        const p = local(e);
        img.setPointerCapture(e.pointerId);
        img.style.zIndex = "5";
        M.Sleeping.set(body, false);
        const c = M.Constraint.create({
          pointA: p,
          bodyB: body,
          pointB: { x: p.x - body.position.x, y: p.y - body.position.y },
          length: 0,
          stiffness: 0.12,
          damping: 0.05,
        });
        M.Composite.add(engine.world, c);
        grab = { c, id: e.pointerId };
        bodies.forEach((b) => M.Sleeping.set(b.body, false));
        wake();
      };
      const onMove = (e: PointerEvent) => {
        if (grab?.id === e.pointerId) grab.c.pointA = local(e);
      };
      const onUp = (e: PointerEvent) => {
        if (grab?.id !== e.pointerId) return;
        M.Composite.remove(engine.world, grab.c);
        (e.target as HTMLElement).style.zIndex = "";
        grab = null;
      };
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);

      // Only runs while the hero is on screen and something is moving.
      let raf = 0;
      let last = 0;
      let visible = true;
      let acc = 0;
      const STEP = 1000 / 60;
      const frame = (t: number) => {
        acc = Math.min(acc + (last ? t - last : STEP), 250);
        last = t;
        while (acc >= STEP) {
          M.Engine.update(engine, STEP);
          acc -= STEP;
        }
        // A hard throw can tunnel through a wall; bring strays back.
        for (const { body, h } of bodies) {
          const { x, y } = body.position;
          if (x < -h || x > W + h || y > H + h) {
            M.Body.setPosition(body, { x: W * 0.7, y: -h });
            M.Body.setVelocity(body, { x: 0, y: 0 });
          }
        }
        draw();
        if (visible && (grab || bodies.some((b) => !b.body.isSleeping))) {
          raf = requestAnimationFrame(frame);
        } else {
          raf = 0;
        }
      };
      const wake = () => {
        if (raf || !visible) return;
        last = 0;
        raf = requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      });
      io.observe(root);

      const ro = new ResizeObserver(() => {
        const nw = root.clientWidth;
        const nh = root.clientHeight;
        if (nw === W && nh === H) return;
        bodies.forEach(({ body }) => {
          M.Body.setPosition(body, {
            x: (body.position.x / W) * nw,
            y: body.position.y + (nh - H),
          });
          M.Sleeping.set(body, false);
        });
        W = nw;
        H = nh;
        buildStatics();
        wake();
      });
      ro.observe(root);
      wake();

      teardown = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        M.Engine.clear(engine);
      };
    });

    return () => {
      cancelled = true;
      teardown();
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {PIECES.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- positioned every frame by the physics loop
        <img
          key={i}
          ref={(el) => {
            imgRefs.current[i] = el;
          }}
          src={GEAR[p.name].src}
          alt=""
          draggable={false}
          className="grab pan-y pointer-events-auto absolute left-0 top-0 max-w-none opacity-0 will-change-transform"
        />
      ))}
    </div>
  );
}
