"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Instagram, Menu, X } from "lucide-react";

const links = [
  { href: "/events", label: "Events" },
  { href: "/battles", label: "Battles" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/calendar", label: "Calendar" },
  { href: "/team", label: "Team" },
  { href: "/merch", label: "Merch" },
];

const moreLinks = [
  { href: "/collab", label: "Collab board" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/dj-booking", label: "DJ sign-up" },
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

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const item =
    "rounded-[5px] px-3 py-2 font-medium text-ivory transition-colors hover:bg-navy-800 data-[active=true]:bg-ivory data-[active=true]:text-abyss";

  return (
    <>
      <header className="sticky top-0 z-50 bg-abyss">
        <nav aria-label="Main" className="wrap flex h-16 items-center gap-2 sm:gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3" aria-label="The Music Creative, home">
            <Image src="/logo-rebrand.png" alt="" width={44} height={44} priority />
            <span className="font-display text-[0.82rem] leading-none sm:text-base tracking-tight text-ivory lg:hidden xl:inline">
              The Music Creative
            </span>
          </Link>

          <ul className="ml-auto hidden items-center gap-1 lg:flex">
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
                <ul className="paper absolute right-0 top-full z-50 mt-2 w-52 rounded-md p-1.5 shadow-xl">
                  {moreLinks.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={isActive(l.href) ? "page" : undefined}
                        className="block rounded-[5px] px-3 py-2.5 font-medium hover:bg-navy-800 aria-[current=page]:bg-gold aria-[current=page]:text-white"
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
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram" className={`block ${item} !px-2.5`}>
                <Instagram size={20} />
              </a>
            </li>
          </ul>
          <Link href="/join" className="key key-sm ml-auto mt-1 lg:ml-2">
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
        <div className="blue fixed inset-0 top-16 z-40 overflow-y-auto lg:hidden">
          <nav aria-label="Menu" className="wrap flex min-h-full flex-col justify-between gap-10 py-8">
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} aria-current={isActive(l.href) ? "page" : undefined} className="title-lg block py-2 aria-[current=page]:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div>
              <ul className="grid grid-cols-2 gap-x-6">
                {[...moreLinks, { href: "/eboard", label: "E-Board" }].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="block py-2.5 text-lg font-semibold">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="block py-2.5 text-lg font-semibold">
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
