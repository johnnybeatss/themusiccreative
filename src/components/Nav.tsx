"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Instagram, Menu, X } from "lucide-react";

const links = [
  { href: "/events", label: "Events" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/calendar", label: "Calendar" },
  { href: "/team", label: "Team" },
  { href: "/merch", label: "Merch" },
];

const moreLinks = [
  { href: "/collab", label: "Collab board" },
  { href: "/dj-booking", label: "DJ sign-up" },
  { href: "/partners", label: "Work with us" },
  { href: "/feedback", label: "Feedback" },
];

const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLLIElement>(null);
  const pathname = usePathname();
  const moreActive = moreLinks.some((l) => pathname.startsWith(l.href));

  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // The menu covers the page, so the page behind it shouldn't scroll.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Close the "More" dropdown on outside click or Escape.
  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  // Clear over the footage, solid once the page moves under it.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const read = () => setScrolled(window.scrollY > (pathname === "/" ? window.innerHeight * 0.6 : 40));
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [pathname]);
  const solid = scrolled || menuOpen;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const item =
    "py-2 text-ivory underline decoration-transparent decoration-2 underline-offset-[0.4em] transition-colors hover:decoration-accent data-[active=true]:decoration-ivory";

  return (
    <>
      <header className={`sticky top-0 z-50 transition-colors duration-300 ${solid ? "bg-abyss" : ""}`}>
        <nav aria-label="Main" className="wrap flex h-16 items-center gap-2 sm:gap-4">
          {/* The home hero already has the logo at full size, so there it only
              shows up once you've scrolled past it. */}
          <Link
            href="/"
            aria-label="The Music Creative, home"
            className={`-ml-2 shrink-0 transition-opacity duration-300 ${pathname === "/" && !solid ? "opacity-0 focus-visible:opacity-100" : ""}`}
          >
            <Image src="/logo-white.webp" alt="" width={1267} height={530} sizes="140px" priority className="h-13 w-auto" />
          </Link>

          <ul className="ml-auto hidden items-center gap-6 lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  data-active={isActive(l.href)}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`block ${item}`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                data-active={moreActive}
                className={`inline-flex items-center gap-1 ${item}`}
              >
                More
                <ChevronDown size={16} className={`transition-transform ${moreOpen ? "rotate-180" : ""}`} />
              </button>
              {moreOpen && (
                <ul className="paper absolute right-0 top-full z-50 mt-1 w-52 -rotate-1 p-2 shadow-xl">
                  {moreLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={isActive(l.href) ? "page" : undefined}
                        className="block px-3 py-2.5 font-medium underline decoration-transparent decoration-2 underline-offset-[0.35em] hover:decoration-gold aria-[current=page]:decoration-gold"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li>
              <Link href="/eboard" data-active={pathname.startsWith("/eboard")} className={`block ${item}`}>
                E-Board
              </Link>
            </li>
            <li>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram" className="block p-2 hover:text-accent">
                <Instagram size={20} />
              </a>
            </li>
          </ul>
          <Link href="/join" className="key key-sm ml-auto lg:ml-2">
            Join
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="-mr-2 p-2 text-ivory lg:hidden"
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </nav>
      </header>

      {/* Sibling of <header>, not nested: a fixed overlay inside a sticky
          parent has rendering quirks on iOS Safari. */}
      {menuOpen && (
        <div className="fixed inset-0 top-16 bg-abyss z-40 overflow-y-auto lg:hidden">
          <nav aria-label="Menu" className="wrap flex min-h-full flex-col justify-between gap-10 py-8">
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} aria-current={isActive(l.href) ? "page" : undefined} className="title-xl block py-1 aria-[current=page]:text-gold-light">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div>
              <ul className="grid grid-cols-2 gap-x-6">
                {[...moreLinks, { href: "/eboard", label: "E-Board" }].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block py-2.5 text-lg font-medium">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="block py-2.5 text-lg font-medium">
                    Instagram
                  </a>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
