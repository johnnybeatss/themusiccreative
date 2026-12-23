"use client";

import { useEffect, useRef, useState } from "react";
import { weekPosition } from "@/lib/battleWeek";

const DAYS = [
  ["Mon", "Opens at midnight. Upload something and it goes straight in."],
  ["Tue", "Listen to what everyone sent and vote for one. No account needed."],
  ["Wed", "Halfway. Send your link to the group chat."],
  ["Thu", "You can still enter. You just get fewer days of votes."],
  ["Fri", "Last call. Uploads and votes close at 11:59 PM."],
  ["Sat", "Voting's done and the results stay hidden."],
  ["Sun", "The winner gets crowned around noon."],
] as const;

function until(days: number) {
  const m = Math.max(0, Math.round(days * 1440));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const unit = (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`;
  if (d) return `${unit(d, "day")} ${unit(h, "hour")}`;
  return h ? `${unit(h, "hour")} ${unit(m % 60, "minute")}` : unit(m, "minute");
}

// The battle's week as a track. The CD sits at right now; roll it along to
// see what happens on each day.
export default function BattleWeek({ initial }: { initial: number }) {
  const [now, setNow] = useState(initial);
  const [at, setAt] = useState<number | null>(null);
  const [w, setW] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const v = at ?? now;
  const day = Math.min(6, Math.floor(v));

  useEffect(() => {
    const tick = () => setNow(weekPosition(new Date()));
    tick();
    const id = setInterval(tick, 30000);
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    if (ref.current) ro.observe(ref.current);
    return () => {
      clearInterval(id);
      ro.disconnect();
    };
  }, []);

  const cd = w && w < 640 ? 64 : 104;
  const x = (n: number) => (n / 7) * Math.max(0, w - cd);
  const status = now < 5 ? `Closes in ${until(5 - now)}` : `The next one opens in ${until(7 - now)}`;

  return (
    <div>
      <div className="flex min-h-[5.5rem] flex-wrap items-baseline justify-between gap-x-10 gap-y-2" aria-live="polite">
        <p className="lede !max-w-[34rem]">
          <span className="title-md mr-3">{DAYS[day][0]}</span>
          {DAYS[day][1]}
        </p>
        {at === null ? (
          <p className="tabular-nums text-steel-light" suppressHydrationWarning>
            {status}
          </p>
        ) : (
          <button type="button" className="link" onClick={() => setAt(null)}>
            Back to now
          </button>
        )}
      </div>
      <div ref={ref} className="relative" style={{ height: cd, "--cd": `${cd}px` } as React.CSSProperties}>
        <div aria-hidden className={w ? "" : "invisible"}>
          <div className="absolute top-1/2 h-px bg-steel" style={{ left: cd / 2, right: cd / 2 }} />
          <div className="absolute top-1/2 h-[3px] -translate-y-px rounded-full bg-gold-light" style={{ left: cd / 2, width: x(v) }} />
          {at !== null && <div className="absolute top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-ivory" style={{ left: cd / 2 + x(now) }} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/charms/cd.webp"
            alt=""
            width={cd}
            height={cd}
            className="absolute left-0 top-0 max-w-none"
            style={{ transform: `translateX(${x(v)}px) rotate(${x(v) / (cd / 2)}rad)` }}
          />
        </div>
        <input
          type="range"
          min={0}
          max={6.99}
          step={0.01}
          value={v}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label="Day of the battle week"
          aria-valuetext={`${DAYS[day][0]}: ${DAYS[day][1]}`}
          className="cd-range peer"
        />
        <div aria-hidden className="pointer-events-none absolute -inset-x-2 inset-y-0 rounded-full outline-accent peer-focus-visible:outline-3" />
      </div>
      <ol className="mt-3 grid grid-cols-7" style={{ marginInline: cd / 2 }}>
        {DAYS.map(([d], i) => (
          <li key={d} className={i === day ? "font-medium" : "text-steel-light"}>
            {d}
          </li>
        ))}
      </ol>
    </div>
  );
}
