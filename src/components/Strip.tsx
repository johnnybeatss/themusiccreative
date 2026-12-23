"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

// A row you can throw sideways: native scroll on touch, drag with a mouse,
// arrows for everyone else. Arrows only show when there is more to see.
export default function Strip({ label, children, head }: { label: string; children: ReactNode; head?: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () =>
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft > el.scrollWidth - el.clientWidth - 8,
      });
    let drag: { x: number; left: number; v: number; last: number } | null = null;
    let moved = false;
    let raf = 0;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(raf);
      drag = { x: e.clientX, left: el.scrollLeft, v: 0, last: e.clientX };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x) > 6) moved = true;
      drag.v = e.clientX - drag.last;
      drag.last = e.clientX;
      el.scrollLeft = drag.left - (e.clientX - drag.x);
    };
    const up = () => {
      if (!drag) return;
      let v = drag.v;
      drag = null;
      const glide = () => {
        el.scrollLeft -= v;
        v *= 0.94;
        if (Math.abs(v) > 0.5) raf = requestAnimationFrame(glide);
      };
      glide();
    };
    const click = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      moved = false;
    };
    const ro = new ResizeObserver(read);
    ro.observe(el);
    // Images decide the row's width, so check again as each one arrives.
    el.addEventListener("load", read, true);
    el.addEventListener("scroll", read, { passive: true });
    el.addEventListener("pointerdown", down);
    el.addEventListener("click", click, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    read();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("load", read, true);
      el.removeEventListener("scroll", read);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("click", click, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  const go = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: "smooth" });
  const arrow = "grid size-12 place-items-center rounded-full bg-navy-800 transition-opacity hover:bg-gold disabled:opacity-35 disabled:hover:bg-navy-800";

  return (
    <div>
      <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        {head}
        {!(edge.start && edge.end) && (
          <div className="hidden gap-2 sm:flex">
            <button type="button" aria-label={`Back through ${label}`} disabled={edge.start} onClick={() => go(-1)} className={arrow}>
              <ArrowLeft size={20} />
            </button>
            <button type="button" aria-label={`More ${label}`} disabled={edge.end} onClick={() => go(1)} className={arrow}>
              <ArrowRight size={20} />
            </button>
          </div>
        )}
      </div>
      <ul
        ref={ref}
        aria-label={label}
        className="grab no-bar mt-10 flex items-end gap-[clamp(1rem,2.2vw,2.25rem)] overflow-x-auto px-[clamp(1.25rem,3.2vw,3.25rem)] pb-4"
      >
        {children}
      </ul>
    </div>
  );
}
