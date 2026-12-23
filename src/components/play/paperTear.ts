// Draws a sheet of paper ripping along a line of punched holes.
//
// Everything here works in one flat space: X runs away from the seam into the
// stub, Y runs along the seam, and the rip starts at Y = 0. On phones, where
// the stub hangs under the ticket, the canvases are turned 90 degrees in CSS.

const PAPER = "#f2e7df"; // same as .paper
const CORE = "#fffdf9"; // the white inside of the sheet, where it's torn
export const STRIP = 20; // how much of the ticket's edge we draw ourselves
const WANDER = 16; // furthest a rip strays from the holes
const PITCH = 12; // gap between holes
const HOLE = 2.5;
const SLICE = 2.5;

// Canvas edges around the drawing, in the same space.
const STUB_PAD = { left: 40, top: 90, right: 130, bottom: 40 };
const SEAM_PAD = { left: 40, top: 20, right: 220, bottom: 140 };

type Bit = { x: number; y: number; vx: number; vy: number; r: number; spin: number; size: number; life: number };
export type Pose = { x: number; y: number; angle: number };

function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Smooth noise from -1 to 1.
function noise(rand: () => number) {
  const v = Array.from({ length: 512 }, () => rand() * 2 - 1);
  return (t: number) => {
    const i = Math.floor(t);
    const f = t - i;
    const e = f * f * (3 - 2 * f);
    return v[i & 511] * (1 - e) + v[(i + 1) & 511] * e;
  };
}

export class PaperTear {
  private rand = random(27);
  private wide = noise(this.rand);
  private mid = noise(this.rand);
  private fine = noise(this.rand);
  private skin = noise(this.rand);
  private scale = 1;
  private W = 0;
  private L = 0;
  private art: Record<"stubTorn" | "stubWhole" | "seamTorn" | "seamWhole", HTMLCanvasElement> | null = null;
  private bits: Bit[] = [];

  constructor(
    private stub: HTMLCanvasElement,
    private seam: HTMLCanvasElement
  ) {}

  resize(W: number, L: number) {
    this.W = W;
    this.L = L;
    this.scale = Math.min(window.devicePixelRatio || 1, 2);
    const fit = (c: HTMLCanvasElement, w: number, p: typeof STUB_PAD) => {
      const cw = w + p.left + p.right;
      const ch = L + p.top + p.bottom;
      c.width = Math.round(cw * this.scale);
      c.height = Math.round(ch * this.scale);
      Object.assign(c.style, { width: `${cw}px`, height: `${ch}px`, left: `${-p.left}px`, top: `${-p.top}px` });
    };
    fit(this.stub, W, STUB_PAD);
    fit(this.seam, 0, SEAM_PAD);
    // Same seed every time, so resizing the window doesn't change the rip.
    this.rand = random(91);
    this.art = {
      stubTorn: this.paint("stub", true),
      stubWhole: this.paint("stub", false),
      seamTorn: this.paint("seam", true),
      seamWhole: this.paint("seam", false),
    };
  }

  // Where the rip runs at Y, left or right of the holes.
  private edge(y: number) {
    return this.wide(y / 44) * 7.5 + this.mid(y / 10 + 40) * 3 + this.fine(y / 2.6 + 90) * 1.4;
  }

  // How much white core shows beside the rip.
  private core(y: number, side: "stub" | "seam") {
    const at = side === "stub" ? 0 : 200;
    return 1.6 + Math.abs(this.skin(y / 12 + at)) * 6.5 + Math.abs(this.fine(y / 2.2 + at)) * 1.6;
  }

  // One flat piece: a side of the rip, torn or still whole.
  private paint(side: "stub" | "seam", torn: boolean) {
    const { L, W, scale } = this;
    const c = document.createElement("canvas");
    const x0 = side === "stub" ? -WANDER : -STRIP;
    const width = side === "stub" ? W + WANDER : STRIP + WANDER;
    c.width = Math.ceil(width * scale);
    c.height = Math.ceil(L * scale);
    const g = c.getContext("2d")!;
    g.scale(scale, scale);
    g.translate(-x0, 0);
    const back = side === "stub" ? W : -STRIP;
    const into = side === "stub" ? 1 : -1;

    const shape = (inset: (y: number) => number) => {
      g.beginPath();
      g.moveTo(back, 0);
      for (let y = 0; y <= L + 1; y += 1) g.lineTo(this.edge(y) + into * inset(y), y);
      g.lineTo(back, L);
      g.closePath();
    };

    if (!torn) {
      // The seam's side laps over by a pixel so no gap shows between the two.
      g.fillStyle = PAPER;
      if (side === "stub") g.fillRect(0, 0, W, L);
      else g.fillRect(-STRIP, 0, STRIP + 1, L);
    } else {
      // Loose fibers first, so they come out from under the sheet.
      g.lineCap = "round";
      for (let y = 1; y < L; y += 1.7) {
        const r = this.rand();
        if (r > 0.62) continue;
        const reach = 1.5 + this.rand() * this.rand() * 9;
        const lean = (this.rand() - 0.5) * 7;
        g.strokeStyle = `rgba(255,250,244,${0.35 + this.rand() * 0.5})`;
        g.lineWidth = 0.4 + this.rand() * 0.5;
        g.beginPath();
        g.moveTo(this.edge(y) + into, y);
        g.quadraticCurveTo(this.edge(y) - into * reach * 0.6, y + lean * 0.2, this.edge(y) - into * reach, y + lean);
        g.stroke();
      }
      shape(() => 0);
      g.fillStyle = CORE;
      g.fill();
      // The printed top layer stops short of the core, with a hair of shadow.
      shape((y) => this.core(y, side));
      g.save();
      g.shadowColor = "rgba(70,48,36,.55)";
      g.shadowBlur = 2 * scale;
      g.fillStyle = PAPER;
      g.fill();
      g.restore();
      g.fillStyle = PAPER;
      g.fill();
    }

    g.globalCompositeOperation = "destination-out";
    for (let y = PITCH / 2; y < L; y += PITCH) {
      g.beginPath();
      g.arc(0, y, HOLE, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  // The most a stub can bend with this much torn before it would crease.
  maxBend(tip: number) {
    return Math.min(0.62, (0.6 * tip) / Math.max(this.W, 1));
  }

  // Walks up from the tip of the rip. Paper near the tip is still held flat
  // and the free end swings out.
  private walk(tip: number, bend: number, visit: (y: number, step: number, p: Pose, curve: number) => void) {
    let x = 0;
    let y = tip;
    for (let s = 0; s < tip; s += SLICE) {
      const step = Math.min(SLICE, tip - s);
      const t = (s + step / 2) / tip;
      const angle = bend * t * t * (3 - 2 * t);
      visit(tip - s, step, { x, y, angle }, ((bend * 6 * t * (1 - t)) / tip) * 60);
      x += Math.sin(angle) * step;
      y -= Math.cos(angle) * step;
    }
  }

  // Where a point on the flat stub has ended up.
  pose(px: number, py: number, tip: number, bend: number): Pose {
    let at: Pose = { x: 0, y: py, angle: 0 };
    if (py < tip) this.walk(tip, bend, (y, _step, p) => y >= py && (at = p));
    return { x: at.x + Math.cos(at.angle) * px, y: at.y + Math.sin(at.angle) * px, angle: at.angle };
  }

  draw(tip: number, bend: number) {
    if (!this.art) return;
    const { L, W, scale: k, art } = this;

    const g = this.stub.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.stub.width, this.stub.height);
    g.setTransform(k, 0, 0, k, STUB_PAD.left * k, STUB_PAD.top * k);
    const w = W + WANDER;
    if (tip < L) g.drawImage(art.stubWhole, 0, tip * k, w * k, (L - tip) * k, -WANDER, tip, w, L - tip);
    this.walk(tip, bend, (y, step, p, curve) => {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      // Slices lap a little so no line shows between them.
      const lap = Math.min(0.8, L - y);
      g.drawImage(art.stubTorn, 0, (y - step) * k, w * k, (step + lap) * k, -WANDER, -step, w, step + lap);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(52,34,40,${Math.min(0.2, curve * 0.6)})`;
      g.fillRect(-WANDER, -step, w, step + lap);
      g.restore();
    });

    const s = this.seam.getContext("2d")!;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(0, 0, this.seam.width, this.seam.height);
    s.setTransform(k, 0, 0, k, SEAM_PAD.left * k, SEAM_PAD.top * k);
    const sw = STRIP + WANDER;
    if (tip > 0) s.drawImage(art.seamTorn, 0, 0, sw * k, tip * k, -STRIP, 0, sw, tip);
    if (tip < L) s.drawImage(art.seamWhole, 0, tip * k, sw * k, (L - tip) * k, -STRIP, tip, sw, L - tip);

    // Fibers still holding on, right behind the rip.
    if (tip < L) {
      s.lineCap = "round";
      this.walk(tip, bend, (y, _step, p) => {
        const gap = Math.hypot(p.x, p.y - y);
        const n = this.fine(y * 1.7 + 7);
        if (gap < 0.8 || gap > 8 + n * 4 || n < -0.15) return;
        const e = this.edge(y);
        s.strokeStyle = `rgba(255,250,244,${0.75 - gap * 0.05})`;
        s.lineWidth = Math.max(0.35, 1 - gap * 0.08);
        s.beginPath();
        s.moveTo(e - 1, y);
        s.quadraticCurveTo(e + p.x / 2, y + 2 + n * 3, p.x + e + 1, p.y + n * 2);
        s.stroke();
      });
    }

    for (const b of this.bits) {
      s.save();
      s.translate(b.x, b.y);
      s.rotate(b.r);
      s.globalAlpha = Math.min(1, b.life * 3);
      s.fillStyle = b.spin > 0 ? CORE : PAPER;
      s.beginPath();
      s.moveTo(-b.size, -b.size * 0.4);
      s.lineTo(b.size * 0.5, -b.size * 0.7);
      s.lineTo(b.size, b.size * 0.3);
      s.lineTo(-b.size * 0.3, b.size * 0.6);
      s.fill();
      s.restore();
    }
  }

  // A few scraps come off where it rips.
  scatter(y: number) {
    const n = Math.random() < 0.55 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      this.bits.push({
        x: this.edge(y),
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.35) * 90,
        vy: (Math.random() - 0.6) * 90,
        r: Math.random() * 6,
        spin: (Math.random() - 0.5) * 14,
        size: 0.9 + Math.random() * 1.9,
        life: 0.5 + Math.random() * 0.5,
      });
    }
  }

  // Moves the scraps. `down` is which way is down in this space.
  fall(dt: number, down: { x: number; y: number }) {
    for (const b of this.bits) {
      b.vx += down.x * 520 * dt;
      b.vy += down.y * 520 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.spin * dt;
      b.life -= dt;
    }
    this.bits = this.bits.filter((b) => b.life > 0);
    return this.bits.length > 0;
  }
}
