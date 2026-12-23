"use client";

import { useRef } from "react";

// Rotary knob: drag up/right to raise, or use the arrow keys.
export default function Knob({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const start = useRef<{ x: number; y: number; v: number } | null>(null);
  const pct = (value - min) / (max - min);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v / step) * step)));

  return (
    <div className="flex items-center gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={format(value)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX, y: e.clientY, v: value };
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          set(s.v + ((e.clientX - s.x + (s.y - e.clientY)) / 170) * (max - min));
        }}
        onPointerUp={() => (start.current = null)}
        onPointerCancel={() => (start.current = null)}
        onKeyDown={(e) => {
          const big = (max - min) / 20;
          const d = { ArrowUp: big, ArrowRight: big, ArrowDown: -big, ArrowLeft: -big }[e.key];
          if (e.key === "Home") set(min);
          else if (e.key === "End") set(max);
          else if (d) set(value + d);
          else return;
          e.preventDefault();
        }}
        className="grab relative h-14 w-14 shrink-0 rounded-full"
        style={{
          touchAction: "none",
          // Lit arc around the knob, open at the bottom like a real dial.
          background: `conic-gradient(from 225deg, #97a1ff ${pct * 270}deg, #3b4078 ${pct * 270}deg 270deg, transparent 270deg)`,
        }}
      >
        <div
          className="absolute inset-[5px] rounded-full bg-[conic-gradient(#d9dbe3,#8c90a3,#f4f5f8,#85899c,#d9dbe3,#8c90a3,#f4f5f8,#85899c,#d9dbe3)]"
          style={{ transform: `rotate(${-135 + pct * 270}deg)` }}
        >
          <span className="absolute left-1/2 top-[3px] h-4 w-[4px] -translate-x-1/2 rounded-sm bg-[#11142b]" />
        </div>
      </div>
      <div className="leading-tight">
        <p className="font-semibold text-ivory">{label}</p>
        <p className="text-sm tabular-nums text-steel-light">{format(value)}</p>
      </div>
    </div>
  );
}
