"use client";

import { useId, useState, type ReactNode } from "react";

// Keeps an "add something" form out of the way until it's wanted, so pages
// open on their list. The form stays mounted: closing it never loses a draft.
export default function AddPanel({ label, children, quiet }: { label: string; children: ReactNode; quiet?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-7">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`key key-sm ${open || quiet ? "key-navy" : ""}`}
      >
        {open ? "Close" : label}
      </button>
      <div id={id} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
