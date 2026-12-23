"use client";

import { useEffect, useRef } from "react";
import { GEAR } from "./gear";

// A chrome disc you can spin and scratch. Coasts with inertia when let go.
// Silent on purpose: nothing on this site makes sound unless you press play.
export default function ScratchDisc({ className = "", idle = 14 }: { className?: string; idle?: number }) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rest = reduced ? 0 : idle; // degrees per second
    let angle = 0;
    let v = rest;
    let held = false;
    let prev = 0;
    let prevT = 0;
    let raf = 0;
    let last = 0;

    const pointerAngle = (e: PointerEvent) => {
      const r = el.parentElement!.getBoundingClientRect();
      return (
        (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) /
        Math.PI
      );
    };
    const draw = () => (el.style.transform = `rotate(${angle}deg)`);
    const frame = (t: number) => {
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;
      if (!held) {
        v += (rest - v) * Math.min(1, dt * 0.9);
        angle += v * dt;
        draw();
      }
      raf = !held && rest === 0 && Math.abs(v) < 1 ? 0 : requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const down = (e: PointerEvent) => {
      held = true;
      v = 0;
      prev = pointerAngle(e);
      prevT = e.timeStamp;
      el.setPointerCapture(e.pointerId);
      run();
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const a = pointerAngle(e);
      const d = ((a - prev + 540) % 360) - 180;
      const dt = Math.max(1, e.timeStamp - prevT) / 1000;
      angle += d;
      v = v * 0.6 + (d / dt) * 0.4;
      prev = a;
      prevT = e.timeStamp;
      draw();
    };
    const up = (e: PointerEvent) => {
      if (held && e.timeStamp - prevT > 90) v = 0;
      held = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) run();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [idle]);

  return (
    <div aria-hidden className={`aspect-square overflow-hidden rounded-full ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- rotated every frame */}
      <img ref={ref} src={GEAR.cd.src} alt="" draggable={false} className="grab h-full w-full rounded-full" style={{ touchAction: "none" }} />
    </div>
  );
}
