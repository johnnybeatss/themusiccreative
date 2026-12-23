"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PaperTear } from "./paperTear";

const NICK = 30; // already torn when you find it, so it asks to be pulled
const PULL = 150; // how far you pull to rip the whole thing
const TOOTH = 12; // it gives one hole at a time

// The part of the ticket you rip off. Pull it and it tears as far as you
// pulled, and stays that torn if you let go. Tapping rips it in one go. Either
// way it opens the event. Keyboards and reduced motion just follow the link.
export default function TicketStub({ href, onReady }: { href: string; onReady: (ready: boolean) => void }) {
  const router = useRouter();
  const slot = useRef<HTMLDivElement>(null);
  const piece = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const stubCanvas = useRef<HTMLCanvasElement>(null);
  const seamCanvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<{ grab: (x: number, y: number) => void; move: (x: number, y: number) => void; drop: () => void; rip: () => void; hover: (on: boolean) => void } | null>(null);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const box = slot.current!;
    const sheet = piece.current!;
    const label = words.current!;
    const paper = new PaperTear(stubCanvas.current!, seamCanvas.current!);
    const wide = window.matchMedia("(min-width: 48rem)");

    let W = 0;
    let L = 0;
    let goal = NICK; // how far it should be torn
    let tip = NICK; // how far it looks torn
    let bend = 0;
    let bendSpeed = 0;
    let held = false;
    let ripping = -1; // seconds into a tap's rip
    let hovering = false;
    let pullX = 0;
    let pullY = 0;
    let free = false;
    let gone = false;
    let turn = 0;
    let at = { x: 0, y: 0 };
    let from = { x: 0, y: 0 };
    let speed = { x: 0, y: 0, turn: 0 };
    let frame = 0;
    let last = 0;
    let leaving: ReturnType<typeof setTimeout> | undefined;

    const render = () => {
      paper.draw(tip, bend);
      const p = paper.pose(W / 2, L / 2, tip, bend);
      const dx = p.x - W / 2;
      const dy = p.y - L / 2;
      label.style.transform = `translate(${wide.matches ? dx : -dy}px, ${wide.matches ? dy : dx}px) rotate(${p.angle}rad)`;
      sheet.style.transform = free ? `translate(${at.x}px, ${at.y}px) rotate(${turn}rad)` : "";
    };

    const leave = (wait = 360) => {
      if (gone) return;
      gone = true;
      leaving = setTimeout(() => router.push(href), wait);
    };

    const tick = (time: number) => {
      const passed = (time - last) / 1000 || 0.016;
      const dt = Math.min(0.032, passed);
      last = time;
      const pull = Math.hypot(pullX, pullY);

      if (!free) {
        let want = goal;
        if (held) want = NICK + ((pull - 8) / PULL) * (L - NICK);
        if (ripping >= 0) {
          ripping += passed; // real time, so a slow phone rips just as fast
          want = NICK + Math.pow(Math.min(1, ripping / 0.42), 1.5) * (L - NICK) + 1;
        }
        while (goal < L && want > goal + TOOTH * 0.6) {
          goal = Math.min(L, goal + TOOTH);
          paper.scatter(goal);
        }
        if (want >= L) goal = L;
        tip += (goal - tip) * Math.min(1, passed * 34);
        if (goal - tip < 0.4) tip = goal;
      }

      const most = paper.maxBend(tip);
      let rest = 0.05 + (tip / Math.max(L, 1)) * 0.1 + (hovering ? 0.05 : 0);
      if (held) rest = Math.max(rest, 0.08 + pull / 230);
      if (ripping >= 0) rest = most;
      if (free) rest = 0;
      bendSpeed += ((Math.min(rest, most) - bend) * 420 - bendSpeed * 27) * dt;
      const before = bend;
      bend = Math.max(0, Math.min(most, bend + bendSpeed * dt));

      if (!free && tip >= L) {
        free = true;
        from = { x: pullX, y: pullY };
        speed = held ? { x: 0, y: 0, turn: 0.4 } : { x: 210, y: -150, turn: 1.5 };
        sheet.style.transformOrigin = wide.matches ? "0 100%" : "0 0";
      } else if (free) {
        // As the paper flattens out, the lean it had carries over.
        turn += (before - bend) * 0.8;
        if (held) {
          const x = pullX - from.x;
          const y = pullY - from.y;
          speed = { x: speed.x * 0.7 + ((x - at.x) / dt) * 0.3, y: speed.y * 0.7 + ((y - at.y) / dt) * 0.3, turn: 0.8 };
          at = { x, y };
        } else {
          speed.y += 2400 * dt;
          at = { x: at.x + speed.x * dt, y: at.y + speed.y * dt };
          turn += speed.turn * dt;
        }
      }

      const falling = paper.fall(dt, wide.matches ? { x: 0, y: 1 } : { x: 1, y: 0 });
      render();
      const still = !held && !free && ripping < 0 && !falling && tip === goal && Math.abs(bendSpeed) < 0.002 && Math.abs(Math.min(rest, most) - bend) < 0.001;
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    controls.current = {
      grab: () => {
        if (gone || ripping >= 0) return;
        held = true;
        wake();
      },
      move: (x, y) => {
        pullX = x;
        pullY = y;
      },
      drop: () => {
        if (!held) return;
        held = false;
        pullX = pullY = 0;
        if (free) {
          speed.x = Math.max(-900, Math.min(900, speed.x));
          speed.y = Math.max(-900, Math.min(900, speed.y));
          leave();
        }
        wake();
      },
      rip: () => {
        if (gone || held || ripping >= 0) return;
        ripping = 0;
        leave(780); // the link always opens, however the drawing is going
        wake();
      },
      hover: (on) => {
        hovering = on;
        wake();
      },
    };

    const measure = () => {
      // Not offsetWidth: rounding it leaves a step beside the ticket.
      const { width: w, height: h } = box.getBoundingClientRect();
      const nextW = wide.matches ? w : h;
      const nextL = wide.matches ? h : w;
      if (!nextW || !nextL || (nextW === W && nextL === L)) return;
      // Keep the same share torn when the ticket changes size.
      const share = L ? nextL / L : 1;
      goal = Math.min(nextL, goal * share);
      tip = goal;
      W = nextW;
      L = nextL;
      paper.resize(W, L);
      bend = Math.min(paper.maxBend(tip), bend || 0.05);
      render();
      wake();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    measure();
    setReady(true);
    onReady(true);

    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(leaving);
      controls.current = null;
    };
  }, [href, onReady, router]);

  const down = (e: PointerEvent) => {
    dragged.current = false;
    if (e.button === 0) press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const x = e.clientX - p.x;
    const y = e.clientY - p.y;
    if (!dragged.current) {
      if (Math.hypot(x, y) < 7) return;
      dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      controls.current?.grab(x, y);
    }
    controls.current?.move(x, y);
  };
  const up = () => {
    press.current = null;
    if (dragged.current) controls.current?.drop();
  };
  const click = (e: MouseEvent) => {
    if (dragged.current) {
      dragged.current = false;
      e.preventDefault();
      return;
    }
    const plain = e.detail > 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (!plain || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    controls.current?.rip();
  };

  // Turned a quarter on phones, where the stub hangs below (see paperTear).
  const holder = "pointer-events-none absolute left-full top-0 origin-top-left rotate-90 md:left-0 md:rotate-0";
  return (
    <div ref={slot} className="relative md:w-56">
      <div
        ref={piece}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerEnter={(e) => e.pointerType === "mouse" && controls.current?.hover(true)}
        onPointerLeave={() => controls.current?.hover(false)}
        style={ready ? { background: "none" } : undefined}
        className={`grab pan-y paper relative z-10 h-full ${ready ? "pt-[3px] md:pl-[3px] md:pt-0" : "border-t-[3px] border-dashed border-t-navy-700 md:border-l-[3px] md:border-t-0 md:border-l-navy-700"}`}
      >
        <span aria-hidden className={holder}>
          <canvas ref={stubCanvas} className="absolute max-w-none" />
        </span>
        <Link href={href} draggable={false} onClick={click} className="relative flex h-full items-center justify-center p-6 text-center">
          <span ref={words} className="title-md block text-accent">
            RSVP
            <span className="mt-1 block font-sans text-sm font-medium tracking-normal text-steel-light">Tap or tear</span>
          </span>
        </Link>
      </div>
      <span aria-hidden className={`${holder} z-20`}>
        <canvas ref={seamCanvas} className="absolute max-w-none" />
      </span>
    </div>
  );
}
