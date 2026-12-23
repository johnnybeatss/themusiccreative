"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { BeatEngine, PRESETS, TRACKS, type Pattern } from "./beatEngine";
import Knob from "./Knob";

const clone = (p: Pattern) => p.map((r) => [...r]);

// A working 16-step sequencer (8 steps on phones, where 16 would be too
// small to tap). Silent until someone presses play or hits a pad.
export default function BeatMachine() {
  const [pattern, setPattern] = useState<Pattern>(() => clone(PRESETS[0].pattern));
  const [preset, setPreset] = useState<number | null>(0);
  const [bpm, setBpm] = useState(PRESETS[0].bpm);
  const [swing, setSwing] = useState(0);
  const [filter, setFilter] = useState(100);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [short, setShort] = useState(false);

  const engine = useRef<BeatEngine | null>(null);
  // The scheduler reads live values from here so edits land mid-loop.
  const live = useRef({ pattern, bpm, swing, len: 16 });
  live.current = { pattern, bpm, swing, len: short ? 8 : 16 };
  const painting = useRef<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setShort(mq.matches);
    on();
    mq.addEventListener("change", on);
    const stopPaint = () => (painting.current = null);
    window.addEventListener("pointerup", stopPaint);
    return () => {
      mq.removeEventListener("change", on);
      window.removeEventListener("pointerup", stopPaint);
      engine.current?.ctx.close();
      engine.current = null;
    };
  }, []);

  const getEngine = useCallback(() => {
    engine.current ??= new BeatEngine();
    if (engine.current.ctx.state === "suspended") engine.current.ctx.resume();
    return engine.current;
  }, []);

  // Look-ahead scheduling: a loose timer queues notes on the audio clock.
  useEffect(() => {
    if (!playing) {
      setStep(-1);
      return;
    }
    const eng = getEngine();
    let i = 0;
    let next = eng.ctx.currentTime + 0.06;
    const queue: { i: number; t: number }[] = [];
    const tick = () => {
      while (next < eng.ctx.currentTime + 0.12) {
        const { pattern: p, bpm: b, swing: s, len } = live.current;
        const n = i % len;
        const six = 60 / b / 4;
        const t = next + (n % 2 ? (six * s) / 200 : 0);
        p.forEach((r, k) => r[n] && eng.hit(k, t, n));
        queue.push({ i: n, t });
        next += six;
        i = n + 1;
      }
    };
    const timer = setInterval(tick, 25);
    let raf = 0;
    const draw = () => {
      let cur: number | null = null;
      while (queue.length && queue[0].t <= eng.ctx.currentTime) cur = queue.shift()!.i;
      if (cur !== null) setStep(cur);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const hidden = () => document.hidden && setPlaying(false);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [playing, getEngine]);

  const write = (r: number, c: number, on: boolean) => {
    setPreset(null);
    setPattern((p) => {
      if (p[r][c] === on) return p;
      const n = clone(p);
      n[r][c] = on;
      return n;
    });
  };
  const load = (i: number) => {
    setPreset(i);
    setPattern(clone(PRESETS[i].pattern));
    setBpm(PRESETS[i].bpm);
  };
  const len = short ? 8 : 16;

  return (
    <div className="select-none rounded-lg bg-navy-900 p-4 sm:p-7">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="key min-w-28" aria-pressed={playing} onClick={() => setPlaying((v) => !v)}>
          {playing ? <Square size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          {playing ? "Stop" : "Play"}
        </button>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Starting beats">
          {PRESETS.map((p, i) => (
            <button key={p.name} type="button" className="key key-navy key-sm" aria-pressed={preset === i} onClick={() => load(i)}>
              {p.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="link ml-auto px-1 py-2 text-sm"
          onClick={() => {
            setPreset(null);
            setPattern(TRACKS.map(() => Array(16).fill(false)));
          }}
        >
          Clear
        </button>
      </div>

      <div className="mt-6 space-y-2">
        {TRACKS.map((name, r) => (
          <div key={name} className="flex items-stretch gap-2 sm:gap-3">
            <button
              type="button"
              className="key key-ivory key-sm w-14 shrink-0 !px-0 sm:w-20"
              aria-label={`Hit ${name}`}
              onPointerDown={() => {
                const e = getEngine();
                e.hit(r, e.ctx.currentTime, 0);
              }}
              onKeyDown={(ev) => {
                if (ev.key !== "Enter" && ev.key !== " ") return;
                const e = getEngine();
                e.hit(r, e.ctx.currentTime, 0);
              }}
            >
              {name}
            </button>
            <div className="grid flex-1 gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${len}, minmax(0, 1fr))` }}>
              {pattern[r].slice(0, len).map((on, c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`${name}, step ${c + 1}`}
                  aria-pressed={on}
                  // Press to toggle, keep dragging to paint across steps.
                  onPointerDown={(e) => {
                    e.currentTarget.releasePointerCapture?.(e.pointerId);
                    painting.current = !on;
                    write(r, c, !on);
                    if (!on && !playing) {
                      const eng = getEngine();
                      eng.hit(r, eng.ctx.currentTime, c);
                    }
                  }}
                  onPointerEnter={() => painting.current !== null && write(r, c, painting.current)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    write(r, c, !on);
                  }}
                  className={`h-11 rounded-[4px] transition-[filter,transform] duration-75 ${
                    on ? "bg-gold-light" : c % 8 < 4 ? "bg-navy-700" : "bg-navy-800"
                  } ${step === c ? (on ? "scale-y-110 bg-ivory" : "brightness-150") : "hover:brightness-125"}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap gap-x-10 gap-y-5">
        <Knob label="Tempo" value={bpm} min={70} max={170} format={(v) => `${v} bpm`} onChange={setBpm} />
        <Knob
          label="Filter"
          value={filter}
          min={0}
          max={100}
          format={(v) => (v === 100 ? "Open" : `${v}%`)}
          onChange={(v) => {
            setFilter(v);
            getEngine().setFilter(v / 100);
          }}
        />
        <Knob label="Swing" value={swing} min={0} max={100} format={(v) => (v === 0 ? "Straight" : `${v}%`)} onChange={setSwing} />
      </div>
    </div>
  );
}
