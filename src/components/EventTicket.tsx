"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TicketStub from "@/components/play/TicketStub";
import { STRIP } from "@/components/play/paperTear";
import { breakable } from "@/lib/breakable";

export type NextEvent = { id: string; name: string; date: string; location: string | null };

function parts(ms: number) {
  if (ms <= 0) return null;
  const m = Math.floor(ms / 60000);
  return [
    [Math.floor(m / 1440), "days"],
    [Math.floor((m % 1440) / 60), "hours"],
    [m % 60, "minutes"],
  ] as const;
}

// The next event as a ticket. The stub is a normal link that rips off, by
// pulling it or tapping it (play/TicketStub). Countdown renders client-side only: the server's clock
// would never match the visitor's at hydration.
export default function EventTicket({ event }: { event: NextEvent }) {
  const href = `/events/${event.id}`;
  const [now, setNow] = useState<number | null>(null);
  // Once the stub can draw the paper along the rip, the ticket stops short of it.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const left = now === null ? null : parts(new Date(event.date).getTime() - now);
  const when = new Date(event.date).toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="flex flex-col md:flex-row">
      <Link
        href={href}
        style={{ "--rip": `${STRIP - 2}px` } as React.CSSProperties}
        className={`paper min-w-0 flex-1 p-6 sm:p-10 ${ready ? "[clip-path:inset(0_0_var(--rip)_0)] md:[clip-path:inset(0_var(--rip)_0_0)]" : ""}`}
      >
        <h2 className="title-lg break-words">{breakable(event.name.trim())}</h2>
        <p className="mt-4 text-lg font-medium">{when}</p>
        {event.location && <p className="text-lg text-steel-light">{event.location}</p>}
        <div className="mt-7 flex min-h-16 gap-7">
          {left
            ? left.map(([n, unit]) => (
                <p key={unit} className="leading-none">
                  <span className="font-display text-5xl tabular-nums text-accent sm:text-7xl">{n}</span>
                  <span className="mt-1.5 block text-sm text-steel-light">{unit}</span>
                </p>
              ))
            : now !== null && <p className="title-md text-accent">Happening right now</p>}
        </div>
      </Link>
      <TicketStub href={href} onReady={setReady} />
    </div>
  );
}
