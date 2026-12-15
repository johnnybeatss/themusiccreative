"use client";

import { useState } from "react";

export default function CopyHex({ hex }: { hex: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(hex);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked: the hex is visible to copy by hand */
        }
      }}
      className="rounded-full border border-navy-700 px-2.5 py-1 font-mono text-xs text-steel-light hover:text-ivory"
      aria-label={`Copy ${hex}`}
    >
      {copied ? "Copied" : hex}
    </button>
  );
}
