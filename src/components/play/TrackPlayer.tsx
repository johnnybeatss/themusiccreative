"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { GEAR } from "./gear";

const mmss = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

let current: HTMLAudioElement | null = null;

// Battle track player. Starts only when pressed, loads nothing until then,
// and pauses whichever other track was playing.
export default function TrackPlayer({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    return () => {
      el?.pause();
      if (current === el) current = null;
    };
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    if (current && current !== el) current.pause();
    current = el;
    setFailed(false);
    el.play().catch((e: DOMException) => e.name !== "AbortError" && setFailed(true));
  }

  return (
    <div>
      <div className="flex items-center gap-3 sm:gap-4">
        <button type="button" onClick={toggle} aria-label={`${playing ? "Pause" : "Play"} ${title}`} className="relative h-16 w-16 shrink-0 rounded-full">
          {/* The disc turns with the track, so scrubbing scratches it. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- rotated with playback */}
          <img src={GEAR.cd.src} alt="" className="h-full w-full rounded-full" style={{ transform: `rotate(${time * 200}deg)`, transition: playing ? "transform 260ms linear" : "none" }} />
          <span className="absolute inset-0 m-auto flex h-9 w-9 items-center justify-center rounded-full bg-gold text-white">
            {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
          </span>
        </button>
        <input
          type="range"
          className="range min-w-0 flex-1 text-gold-light"
          min={0}
          max={length || 1}
          step={0.1}
          value={time}
          disabled={!length}
          aria-label={`Position in ${title}`}
          aria-valuetext={`${mmss(time)} of ${mmss(length)}`}
          style={{ "--fill": `${length ? (time / length) * 100 : 0}%` } as React.CSSProperties}
          onChange={(e) => {
            const v = Number(e.target.value);
            setTime(v);
            if (ref.current) ref.current.currentTime = v;
          }}
        />
        <span className="w-24 shrink-0 text-right text-sm tabular-nums text-steel-light">
          {length ? `${mmss(time)} / ${mmss(length)}` : ""}
        </span>
      </div>
      {failed && <p className="mt-2 text-sm text-red-400">This track didn&apos;t load. Refresh the page and try again.</p>}
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
        onLoadedMetadata={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onDurationChange={(e) => setLength(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
    </div>
  );
}
