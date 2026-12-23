"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { HUB_GROUPS } from "@/lib/hubLinks";

const ALL = HUB_GROUPS.flatMap((g) => g.links);

// The longest match wins, so Tabling doesn't also light up Delegation.
function currentHref(pathname: string) {
  return ALL.filter((l) => pathname === l.href || pathname.startsWith(`${l.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function HubLink({ href, label, count = 0 }: { href: string; label: string; count?: number }) {
  const pathname = usePathname();
  const on = href === "/eboard" ? pathname === "/eboard" : currentHref(pathname) === href;
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className="hub-link">
      <span className="flex-1">{label}</span>
      {count > 0 && (
        <span className="hub-count">
          {count}
          <span className="sr-only"> new</span>
        </span>
      )}
    </Link>
  );
}

// One button on phones, always open on wider screens.
export default function HubMenu({ children, total }: { children: ReactNode; total: number }) {
  const pathname = usePathname();
  // Remembers the page it was opened on, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const here = ALL.find((l) => l.href === currentHref(pathname))?.label ?? (pathname === "/eboard/profile" ? "Your profile" : "Dashboard");
  return (
    <nav aria-label="E-Board hub" className="no-bar md:sticky md:top-20 md:max-h-[calc(100svh-5rem)] md:w-56 md:shrink-0 md:overflow-y-auto md:overscroll-contain md:pb-6 lg:w-60">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="hub-menu"
        onClick={() => setOpenOn(open ? null : pathname)}
        className="flex min-h-14 w-full items-center gap-3 border-b border-navy-700 text-left md:hidden"
      >
        <span className="flex-1 text-lg font-medium">{here}</span>
        {!open && total > 0 && (
          <span className="hub-count">
            {total}
            <span className="sr-only"> new</span>
          </span>
        )}
        <span className="text-accent">{open ? "Close" : "Menu"}</span>
      </button>
      <div id="hub-menu" className={`${open ? "block" : "hidden"} pt-4 md:block md:pt-0`}>
        {children}
      </div>
    </nav>
  );
}
