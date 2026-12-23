// Drum and synth sounds built from oscillators and noise, so there are no
// samples to download or clear. Created on the first press, never before.

export const TRACKS = ["Kick", "Clap", "Hat", "Bass", "Keys"] as const;
export type Pattern = boolean[][];

const row = (s: string) => [...s].map((c) => c === "x");
const kit = (...rows: string[]): Pattern => rows.map(row);

export const PRESETS: { name: string; bpm: number; pattern: Pattern }[] = [
  {
    name: "Miami bass",
    bpm: 128,
    pattern: kit("x..x..x...x.....", "....x.......x...", "x.xxx.x.x.xxx.x.", "x..x..x...x..x..", "........x.....x."),
  },
  {
    name: "House",
    bpm: 124,
    pattern: kit("x...x...x...x...", "....x.......x...", "..x...x...x...x.", "..x..x....x..x..", "x..x..x...x..x.."),
  },
  {
    name: "Dembow",
    bpm: 96,
    pattern: kit("x...x...x...x...", "...x..x....x..x.", "x.x.x.x.x.x.x.x.", "x.....x.x.....x.", "x.......x......."),
  },
  {
    name: "Drill",
    bpm: 142,
    pattern: kit("x.....x...x.....", "......x.......x.", "x..x..x.x..x..xx", "x.....x...x..x..", "x.......x...x..."),
  },
];

const BASS = [0, 0, 3, 0, 0, 5, 3, 0, 0, 0, 7, 5, 3, 3, 5, 7];
const CHORDS = [
  [0, 3, 7, 10],
  [-4, 0, 3, 7],
  [-2, 3, 5, 8],
  [-5, 2, 7, 10],
];
const hz = (semi: number, base: number) => base * 2 ** (semi / 12);

export class BeatEngine {
  ctx: AudioContext;
  private filter: BiquadFilterNode;
  private noise: AudioBuffer;

  constructor() {
    this.ctx = new AudioContext();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.Q.value = 5;
    this.filter.frequency.value = 18000;
    const master = this.ctx.createGain();
    master.gain.value = 0.55;
    const comp = this.ctx.createDynamicsCompressor();
    this.filter.connect(master).connect(comp).connect(this.ctx.destination);
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // 0..1 knob to a musical cutoff sweep.
  setFilter(v: number) {
    this.filter.frequency.setTargetAtTime(180 * 100 ** v, this.ctx.currentTime, 0.02);
  }

  private env(t: number, peak: number, len: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(this.filter);
    return g;
  }
  private hiss(t: number, len: number, peak: number, type: BiquadFilterType, freq: number, q = 0.8) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(this.env(t, peak, len));
    src.start(t);
    src.stop(t + len);
  }

  hit(track: number, t: number, step: number) {
    const { ctx } = this;
    if (track === 0) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      o.connect(this.env(t, 1, 0.38));
      o.start(t);
      o.stop(t + 0.4);
    } else if (track === 1) {
      this.hiss(t, 0.03, 0.5, "bandpass", 1500, 1.4);
      this.hiss(t + 0.014, 0.17, 0.75, "bandpass", 1300, 1.2);
    } else if (track === 2) {
      this.hiss(t, step % 4 === 2 ? 0.13 : 0.045, 0.32, "highpass", 8200);
    } else if (track === 3) {
      const o = ctx.createOscillator();
      o.type = "sine";
      const f = hz(BASS[step % 16], 55);
      o.frequency.setValueAtTime(f * 1.5, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
      const o2 = ctx.createOscillator();
      o2.type = "triangle";
      o2.frequency.value = f * 2;
      const g = this.env(t, 0.75, 0.42);
      const q = ctx.createGain();
      q.gain.value = 0.25;
      o.connect(g);
      o2.connect(q).connect(g);
      o.start(t);
      o2.start(t);
      o.stop(t + 0.45);
      o2.stop(t + 0.45);
    } else {
      const g = this.env(t, 0.15, 0.5);
      for (const n of CHORDS[Math.floor(step / 4) % 4]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(n, 220);
        o.detune.value = (n % 3) * 5;
        o.connect(g);
        o.start(t);
        o.stop(t + 0.55);
      }
    }
  }
}
