"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// The public footer (newsletter, site links) has no job inside the hub.
export default function HideInHub({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/eboard") && pathname !== "/eboard/login") return null;
  return children;
}
