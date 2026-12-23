"use client";

import { useRef, type ReactNode } from "react";
import { animate, motion, useMotionValue } from "framer-motion";

// A backstage pass on a lanyard. Drag it and it swings from the strap.
export default function Laminate({ children }: { children: ReactNode }) {
  const angle = useMotionValue(0);
  const start = useRef<{ x: number; a: number } | null>(null);
  const release = () => {
    if (!start.current) return;
    start.current = null;
    animate(angle, 0, { type: "spring", stiffness: 55, damping: 2.6, mass: 1 });
  };
  return (
    <motion.div
      style={{ rotate: angle, transformOrigin: "50% 0%" }}
      className="grab pan-y w-full"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        angle.stop();
        start.current = { x: e.clientX, a: angle.get() };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (s) angle.set(Math.max(-32, Math.min(32, s.a - (e.clientX - s.x) / 6)));
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div aria-hidden className="mx-auto h-14 w-5 bg-gold" />
      <div aria-hidden className="mx-auto -mt-1 h-4 w-8 rounded-[3px] bg-[linear-gradient(#f4f5f8,#8c90a3_55%,#d9dbe3)]" />
      {children}
    </motion.div>
  );
}
