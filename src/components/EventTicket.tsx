"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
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

const TEAR = 90;

// The next event as a ticket. The stub is a normal link, and it also tears
// off if you pull it. Countdown renders client-side only: the server's clock
// would never match the visitor's at hydration.
export default function EventTicket({ event }: { event: NextEvent }) {
  const router = useRouter();
  const href = `/events/${event.id}`;
  const [now, setNow] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [0, TEAR, 300], [0, 5, 22]);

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
      <Link href={href} className="paper min-w-0 flex-1 p-6 sm:p-10">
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
      <motion.div
        drag
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={{ left: 0.02, right: 0.9, top: 0.15, bottom: 0.9 }}
        dragTransition={{ bounceStiffness: 420, bounceDamping: 16 }}
        onDragEnd={(_, i) => {
          if (Math.hypot(i.offset.x, i.offset.y) < TEAR) return;
          animate(x, 420, { duration: 0.35 });
          animate(y, 260, { duration: 0.35, onComplete: () => router.push(href) });
        }}
        style={{ x, y, rotate, transformOrigin: "0 0" }}
        className="grab pan-y paper relative border-t-[3px] border-dashed border-t-navy-700 md:w-56 md:border-l-[3px] md:border-t-0 md:border-l-navy-700"
      >
        <Link href={href} draggable={false} className="flex h-full items-center justify-center p-6 text-center">
          <span className="title-md text-accent">
            RSVP
            <span className="mt-1 block font-sans text-sm font-medium tracking-normal text-steel-light">Tap or tear</span>
          </span>
        </Link>
      </motion.div>
    </div>
  );
}
