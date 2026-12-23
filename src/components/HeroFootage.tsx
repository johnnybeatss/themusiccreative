"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import Footage from "./Footage";

const CLIPS = ["/footage/hero-1", "/footage/hero-2", "/footage/hero-3"];

// Three clips side by side, two on phones. Clips start from script so the
// hidden one never downloads, and reduced motion stays on the still frames.
export default function HeroFootage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  const each = (fn: (v: HTMLVideoElement) => void) =>
    ref.current?.querySelectorAll("video").forEach((v) => v.offsetParent && fn(v));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    each((v) => v.play().catch(() => {}));
    setPlaying(true);
  }, []);

  const toggle = () => {
    each((v) => (playing ? v.pause() : v.play().catch(() => {})));
    setPlaying(!playing);
  };

  return (
    <div ref={ref}>
      <Footage
        drift
        className="-mt-16 h-svh min-h-[600px]"
        media={
          // On phones the top clip runs a little long and fades into the one
          // under it, so there's no hard line across the screen.
          <div className="grid h-full grid-rows-2 md:grid-cols-3 md:grid-rows-1">
            {CLIPS.map((c, i) => (
              <video
                key={c}
                src={`${c}.mp4`}
                poster={`${c}.webp`}
                muted
                loop
                playsInline
                preload="none"
                aria-hidden
                className={`w-full object-cover md:h-full ${["hero-top relative z-10 h-[124%]", "hidden md:block", "h-full"][i]}`}
              />
            ))}
          </div>
        }
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(#070919b3,transparent_22%,transparent_48%,#070919)]"
        />
        {children}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause the background video" : "Play the background video"}
          className="absolute right-[clamp(1rem,3vw,3rem)] top-20 grid size-11 place-items-center rounded-full text-ivory/80 hover:text-ivory"
        >
          {playing ? <Pause size={20} fill="currentColor" strokeWidth={0} /> : <Play size={20} fill="currentColor" strokeWidth={0} />}
        </button>
      </Footage>
    </div>
  );
}
