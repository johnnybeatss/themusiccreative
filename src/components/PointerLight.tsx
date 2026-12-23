"use client";

import { useEffect } from "react";

// One listener for every .key on the site: tells the button where the pointer
// is so its light can follow (see .key in globals.css).
export default function PointerLight() {
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const key = (e.target as Element | null)?.closest?.<HTMLElement>(".key");
      if (!key) return;
      const r = key.getBoundingClientRect();
      key.style.setProperty("--kx", `${e.clientX - r.left}px`);
      key.style.setProperty("--ky", `${e.clientY - r.top}px`);
    };
    const out = (e: PointerEvent) => {
      const key = (e.target as Element | null)?.closest?.<HTMLElement>(".key");
      if (!key || key.contains(e.relatedTarget as Node | null)) return;
      key.style.removeProperty("--kx");
      key.style.removeProperty("--ky");
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", out, { passive: true });
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", out);
    };
  }, []);
  return null;
}
