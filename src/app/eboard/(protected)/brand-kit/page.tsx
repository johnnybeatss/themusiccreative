import CopyHex from "./CopyHex";

// One place for the TMC look, so designers (and Claude, when drafting a
// flyer request) work from the same logo, colors, fonts and graphics. Values
// mirror the theme in src/app/globals.css and the files in /public.
const COLORS = [
  { name: "TMC Blue", hex: "#2436DB", use: "Buttons, footer, highlights" },
  { name: "Light Blue", hex: "#4557FF", use: "Big headlines that aren't selected" },
  { name: "Soft Blue", hex: "#9AA5FF", use: "Links and small accents" },
  { name: "White", hex: "#EEF0FF", use: "Headlines and text on dark" },
  { name: "Ivory", hex: "#F2E7DF", use: "Paper: tickets and notes" },
  { name: "Steel", hex: "#A9B0DA", use: "Secondary text" },
  { name: "Navy", hex: "#10143A", use: "Panels in the hub" },
  { name: "Night", hex: "#070919", use: "Page background" },
];

const LOGOS = [
  { file: "/logo-white.webp", label: "Logo lettering, white (transparent)" },
  { file: "/logo-rebrand.png", label: "Logo (current)" },
  { file: "/logo.jpg", label: "Logo (original)" },
];

const GRAPHICS = ["cd", "headphones", "mic-handheld", "mic-vintage", "speaker", "star", "guitar-flying-v", "guitar-les-paul"];

export default function BrandKitPage() {
  return (
    <div>
      <h1 className="font-display text-3xl text-ivory">Brand kit</h1>
      <p className="mt-4 text-sm text-steel-light">
        The TMC logo, colors, fonts and graphics. Use these for flyers, recap posts and merch, and attach a partner&apos;s logo
        to a Flyer request on Delegation.
      </p>

      <section className="mt-8">
        <h2 className="text-xs font-semibold text-steel-light">Logo</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {LOGOS.map((l) => (
            <a
              key={l.file}
              href={l.file}
              download
              className="group flex items-center gap-4 rounded-md border border-navy-800 bg-navy-900 p-4 transition-colors hover:border-gold"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.file} alt="" className="h-16 w-16 rounded-full bg-abyss object-contain" />
              <span>
                <span className="block font-semibold text-ivory">{l.label}</span>
                <span className="text-xs text-steel-light group-hover:text-accent">Download</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold text-steel-light">Colors</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {COLORS.map((c) => (
            <li key={c.hex} className="flex items-center gap-3 rounded-md border border-navy-800 bg-navy-900 p-3">
              <span aria-hidden className="h-12 w-12 shrink-0 rounded-md border border-white/10" style={{ background: c.hex }} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ivory">{c.name}</span>
                <span className="text-xs text-steel-light">{c.use}</span>
              </span>
              <CopyHex hex={c.hex} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold text-steel-light">Headlines</p>
          <p className="mt-2 font-display text-4xl text-ivory">Special Gothic Condensed One</p>
          <p className="mt-1 text-xs text-steel-light">Sentence case, set tight. Free on Google Fonts.</p>
        </div>
        <div className="rounded-md border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold text-steel-light">Body</p>
          <p className="mt-2 text-3xl font-semibold text-ivory">Special Gothic</p>
          <p className="mt-1 text-xs text-steel-light">Everything else. Free on Google Fonts.</p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold text-steel-light">Graphics</h2>
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {GRAPHICS.map((g) => (
            <li key={g}>
              <a
                href={`/charms/${g}.png`}
                download
                title={`Download ${g.replace(/-/g, " ")}`}
                className="flex aspect-square items-center justify-center rounded-md border border-navy-800 bg-navy-900 p-2 transition-colors hover:border-gold"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/charms/${g}.webp`} alt={g.replace(/-/g, " ")} className="max-h-full max-w-full object-contain" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
