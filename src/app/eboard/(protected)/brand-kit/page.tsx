import CopyHex from "./CopyHex";

// One place for the TMC look, so designers (and Claude, when drafting a
// flyer request) work from the same logo, colors, fonts and graphics. Values
// mirror the theme in src/app/globals.css and the files in /public.
const COLORS = [
  { name: "TMC Blue", hex: "#2436DB", use: "Buttons, highlights, accent bars" },
  { name: "Light Blue", hex: "#616EE5", use: "Hover states" },
  { name: "Soft Blue", hex: "#8A94F2", use: "Links and small accents" },
  { name: "Ivory", hex: "#F2E7DF", use: "Headlines and text on dark" },
  { name: "Steel", hex: "#8F92AE", use: "Secondary text" },
  { name: "Navy", hex: "#1F2547", use: "Cards and panels" },
  { name: "Deep Navy", hex: "#14172F", use: "Page background" },
  { name: "Abyss", hex: "#0E1123", use: "Header and darkest areas" },
];

const LOGOS = [
  { file: "/logo-rebrand.png", label: "Logo (current)" },
  { file: "/logo.jpg", label: "Logo (original)" },
];

const GRAPHICS = ["cd", "headphones", "mic-handheld", "mic-vintage", "speaker", "star", "guitar-flying-v", "guitar-les-paul"];

export default function BrandKitPage() {
  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide text-ivory">BRAND KIT</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 text-sm text-steel-light">
        The TMC logo, colors, fonts and graphics. Use these for flyers, recap posts and merch, and attach a partner&apos;s logo
        to a Flyer request on Delegation.
      </p>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-light">Logo</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {LOGOS.map((l) => (
            <a
              key={l.file}
              href={l.file}
              download
              className="group flex items-center gap-4 rounded-[18px] border border-navy-800 bg-navy-900 p-4 transition-colors hover:border-gold"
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
        <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-light">Colors</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {COLORS.map((c) => (
            <li key={c.hex} className="flex items-center gap-3 rounded-[18px] border border-navy-800 bg-navy-900 p-3">
              <span aria-hidden className="h-12 w-12 shrink-0 rounded-xl border border-white/10" style={{ background: c.hex }} />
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
        <div className="rounded-[18px] border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-steel-light">Headlines</p>
          <p className="mt-2 font-display text-4xl tracking-wide text-ivory">ANTON</p>
          <p className="mt-1 text-xs text-steel-light">All caps, slightly spaced. Free on Google Fonts.</p>
        </div>
        <div className="rounded-[18px] border border-navy-800 bg-navy-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-steel-light">Body</p>
          <p className="mt-2 text-3xl font-semibold text-ivory">Inter</p>
          <p className="mt-1 text-xs text-steel-light">Everything else. Free on Google Fonts.</p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-light">Graphics</h2>
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
          {GRAPHICS.map((g) => (
            <li key={g}>
              <a
                href={`/charms/${g}.png`}
                download
                title={`Download ${g.replace(/-/g, " ")}`}
                className="flex aspect-square items-center justify-center rounded-xl border border-navy-800 bg-navy-900 p-2 transition-colors hover:border-gold"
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
