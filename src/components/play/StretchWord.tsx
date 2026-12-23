"use client";

import { useEffect, useRef } from "react";

// Letters widen under the pointer using the font's real width axis, so the
// club name behaves like a row of faders.
export default function StretchWord({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const letters = [...root.querySelectorAll<HTMLElement>("[data-l]")];
    const now = letters.map(() => 0);
    let target = letters.map(() => 0);
    let raf = 0;
    const frame = () => {
      let moving = false;
      letters.forEach((el, i) => {
        now[i] += (target[i] - now[i]) * 0.16;
        if (Math.abs(target[i] - now[i]) > 0.004) moving = true;
        el.style.fontStretch = `${70 + now[i] * 55}%`;
        el.style.fontWeight = String(Math.round(700 + now[i] * 200));
      });
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const reach = root.clientWidth * 0.2;
      target = letters.map((el) => {
        const r = el.getBoundingClientRect();
        const d = Math.abs(e.clientX - (r.left + r.width / 2));
        return Math.max(0, 1 - d / reach) ** 1.5;
      });
      run();
    };
    const leave = () => {
      target = letters.map(() => 0);
      run();
    };
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerdown", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerdown", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className={`pan-y flex select-none justify-between ${className}`}
      style={{ fontStretch: "70%", fontWeight: 700 }}
    >
      {[...text].map((c, i) => (
        <span key={i} data-l>
          {c === " " ? "\u00a0" : c}
        </span>
      ))}
    </div>
  );
}
