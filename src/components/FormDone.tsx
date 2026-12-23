"use client";

import { useEffect, useRef, type ReactNode } from "react";

// What replaces a form once it's sent. Takes focus so screen readers and
// phones land on the confirmation instead of the empty space.
export default function FormDone({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div ref={ref} tabIndex={-1} role="status" className="blue sheet outline-none">
      <p className="title-lg">{title}</p>
      <div className="mt-3 text-lg">{children}</div>
    </div>
  );
}
