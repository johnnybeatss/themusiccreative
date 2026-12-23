import Link from "next/link";
import { Instagram } from "lucide-react";
import NewsletterForm from "./NewsletterForm";
import StretchWord from "./play/StretchWord";

const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";

const groups = [
  [
    { href: "/events", label: "Events" },
    { href: "/calendar", label: "Calendar" },
    { href: "/battles", label: "Spotlight Battles" },
    { href: "/leaderboard", label: "Leaderboard" },
  ],
  [
    { href: "/opportunities", label: "Opportunities" },
    { href: "/collab", label: "Collab board" },
    { href: "/dj-booking", label: "DJ sign-up" },
    { href: "/merch", label: "Merch" },
  ],
  [
    { href: "/join", label: "Join the club" },
    { href: "/join-team", label: "Join the team" },
    { href: "/team", label: "Meet the E-Board" },
    { href: "/feedback", label: "Feedback" },
  ],
];

export default function Footer() {
  return (
    <footer className="overflow-hidden bg-abyss">
      <div className="wrap grid gap-12 py-14 lg:grid-cols-[5fr_7fr]">
        <div>
          <NewsletterForm />
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 py-1 font-semibold hover:text-accent"
          >
            <Instagram size={20} />
            @themusiccreativefiu
          </a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {groups.map((g, i) => (
            <ul key={i}>
              {g.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-1.5 font-medium text-ivory hover:text-accent">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
      </div>
      <div className="wrap">
        <StretchWord text="The Music Creative" className="cursor-ew-resize text-[clamp(1.6rem,8.1vw,6.9rem)] leading-none tracking-[-0.04em] text-gold-light" />
      </div>
      <div className="wrap flex flex-wrap justify-between gap-x-6 gap-y-2 py-7 text-sm text-steel-light">
        <p>&copy; {new Date().getFullYear()} The Music Creative @ FIU</p>
        <p className="flex gap-5">
          <Link href="/privacy" className="hover:text-ivory">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ivory">
            Terms
          </Link>
        </p>
      </div>
    </footer>
  );
}
