import Link from "next/link";
import { Instagram } from "lucide-react";
import NewsletterForm from "./NewsletterForm";
import Image from "next/image";

const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";

const groups = [
  [
    { href: "/events", label: "Events" },
    { href: "/calendar", label: "Calendar" },
    { href: "/#submit-track", label: "Send us music" },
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
    <footer className="relative z-10 overflow-hidden bg-gold">
      <div className="wrap grid gap-x-16 gap-y-12 pb-14 pt-16 lg:grid-cols-[5fr_6fr]">
        <div>
          <Image src="/logo-white.webp" alt="" width={1267} height={530} sizes="320px" className="-ml-2 mb-8 w-72" />
          <NewsletterForm />
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 py-1 font-medium hover:underline"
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
                  <Link href={l.href} className="block py-1.5 font-medium text-lg text-ivory hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-x-6 gap-y-2 py-7 text-ivory/80">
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
