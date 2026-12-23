"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Club footage graded blue, with a light that shows the real color. The light
// follows the pointer; `drift` moves it on its own until someone takes over.
export default function Footage({
  media,
  children,
  className = "",
  mediaClassName = "",
  radius = 300,
  drift = false,
}: {
  media: ReactNode;
  children?: ReactNode;
  className?: string;
  mediaClassName?: string;
  radius?: number;
  drift?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = el.clientWidth * 0.7;
    let y = el.clientHeight * 0.4;
    let tx = x;
    let ty = y;
    let raf = 0;
    let visible = false;
    let taken = false;
    const set = () => {
      el.style.setProperty("--x", `${x.toFixed(1)}px`);
      el.style.setProperty("--y", `${y.toFixed(1)}px`);
    };
    const frame = (t: number) => {
      const drifting = drift && !taken && !still;
      if (drifting) {
        tx = el.clientWidth * (0.62 + 0.2 * Math.sin(t / 2600));
        ty = el.clientHeight * (0.42 + 0.08 * Math.cos(t / 1900));
      }
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      set();
      const moving = Math.abs(tx - x) + Math.abs(ty - y) > 0.5;
      raf = visible && (drifting || moving) ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      taken = true;
      run();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    set();
    io.observe(el);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
    };
  }, [drift]);

  return (
    <div ref={ref} className={`relative ${className}`} style={{ "--r": `${radius}px` } as React.CSSProperties}>
      <div className={`absolute inset-0 bottom-px isolate overflow-hidden bg-navy-900 ${mediaClassName}`}>
        {media}
        <div aria-hidden className="footage-grade" />
        <div aria-hidden className="footage-shade" />
      </div>
      {children}
    </div>
  );
}
