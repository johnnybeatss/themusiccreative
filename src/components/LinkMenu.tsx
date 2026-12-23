"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export type MenuLink = { label: string; href: string; note?: string; newTab?: boolean };

// A button that opens a short list of links ("Google Calendar", "Outlook"...).
export default function LinkMenu({ children, links, className = "key key-navy key-sm" }: { children: ReactNode; links: MenuLink[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      ref.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={className}>
        {children}
        <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="paper absolute left-0 top-full z-30 mt-2 w-64 -rotate-1 p-2 shadow-xl">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                {...(l.newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                onClick={() => setOpen(false)}
                className="group block px-3 py-2.5 font-medium"
              >
                <span className="underline decoration-transparent decoration-2 underline-offset-[0.35em] group-hover:decoration-gold">{l.label}</span>
                {l.note && <span className="block text-[0.9375rem] font-normal text-steel-light">{l.note}</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
