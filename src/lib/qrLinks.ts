import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/serviceClient";

// Trackable QR codes (supabase/migrations/0056_reminders_qr_partners.sql).
// A code opens /go/<code>, which counts the scan, remembers which code it
// was in a cookie, and sends the person on. If they then join, RSVP or write
// in as a partner, that counts for the same code.

const SITE_URL = "https://themusiccreative.org";

export const QR_COOKIE = "tmc_qr";
export const QR_COOKIE_DAYS = 14;
export const QR_CODE_RE = /^[a-z0-9]{4,16}$/;
export type QrResult = "join" | "rsvp" | "partner";

// Always the real domain, even from a local preview: these get printed.
export const qrUrl = (code: string) => `${SITE_URL}/go/${code}`;

// Six characters nobody mixes up (no 0/o/1/l/i). Short links make a chunkier
// QR code, which scans from farther away.
export function newQrCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...randomBytes(6)].map((b) => alphabet[b % alphabet.length]).join("");
}

// Pages a code can open, besides single events.
export const QR_PAGES = [
  { path: "/join", label: "Join the club" },
  { path: "/", label: "Homepage" },
  { path: "/events", label: "Events" },
  { path: "/calendar", label: "Calendar" },
  { path: "/dj-booking", label: "DJ sign-up" },
  { path: "/join-team", label: "Join the team" },
  { path: "/collab", label: "Collab board" },
  { path: "/partners", label: "Partners" },
  { path: "/opportunities", label: "Opportunities" },
  { path: "/merch", label: "Merch" },
] as const;

// Same shape the database allows. Only pages on this site, so a code can
// never be turned into a redirect to somewhere else.
export function isQrDestination(path: string): boolean {
  return QR_PAGES.some((p) => p.path === path) || /^\/events\/[0-9a-f-]{36}$/.test(path);
}

// Counts a filled-out form for the code that brought the person here, if one
// did. Never gets in the way of the form.
export async function recordQrResult(kind: QrResult): Promise<void> {
  try {
    const code = (await cookies()).get(QR_COOKIE)?.value;
    if (!code || !QR_CODE_RE.test(code)) return;
    const db = createServiceClient();
    const { data: link } = await db.from("qr_links").select("id").eq("code", code).maybeSingle();
    if (!link) return;
    const { error } = await db.from("qr_hits").insert({ link_id: link.id, kind });
    if (error) console.error("QR result not counted:", error.message);
  } catch (err) {
    console.error("QR result not counted:", err);
  }
}
