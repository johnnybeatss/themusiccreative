import "server-only";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { upcomingCutoffIso } from "@/lib/eventTimezone";
import { rsvpEmail, welcomeEmail, type ClubEmail, type EmailEvent } from "@/lib/clubEmails";

// Sends the automatic member emails. Called through after(), once the form
// has already saved and the person has their answer, so a slow or broken
// email never breaks a sign-up: everything here logs and gives up quietly.
//
// These forms are public and take any address, so there are two limits:
// one email per address (per event), and nothing past HOURLY_CAP an hour.
// What a person typed never goes in the email (see firstName()).
const HOURLY_CAP = 150;

export const EMAIL_EVENT_COLUMNS = "id, name, date, location, description, image_url";

export function emailSender(): { resend: Resend; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    console.error("club email skipped: RESEND_API_KEY or RESEND_FROM_EMAIL is not set");
    return null;
  }
  return { resend: new Resend(apiKey), from };
}

async function send(to: string, email: ClubEmail) {
  const sender = emailSender();
  if (!sender) return;
  const { error } = await sender.resend.emails.send({ from: sender.from, to, ...email });
  if (error) console.error("club email failed:", error.message);
}

// ilike without wildcards = "same address, any capitals".
const sameAddress = (email: string) => email.replace(/[\\%_]/g, "\\$&");
const anHourAgo = () => new Date(Date.now() - 60 * 60 * 1000).toISOString();

export async function sendWelcome({ name, email }: { name: string; email: string }) {
  try {
    const db = createServiceClient();
    const [same, recent, next] = await Promise.all([
      db.from("join_submissions").select("id", { count: "exact", head: true }).ilike("fiu_email", sameAddress(email)),
      db.from("join_submissions").select("id", { count: "exact", head: true }).gte("created_at", anHourAgo()),
      db.from("events").select(EMAIL_EVENT_COLUMNS).gte("date", upcomingCutoffIso()).order("date").limit(1).maybeSingle(),
    ]);
    if (same.error || recent.error) return console.error("welcome email skipped:", (same.error ?? recent.error)!.message);
    // Their own row is already in there, so 1 means this is the first time.
    if ((same.count ?? 0) > 1 || (recent.count ?? 0) > HOURLY_CAP) return;
    await send(email, welcomeEmail({ name, next: (next.data as EmailEvent | null) ?? null }));
  } catch (err) {
    console.error("welcome email failed:", err);
  }
}

export async function sendRsvpConfirmation({ name, email, event }: { name: string; email: string; event: EmailEvent }) {
  try {
    const db = createServiceClient();
    const [same, recent] = await Promise.all([
      db.from("event_rsvps").select("id", { count: "exact", head: true }).eq("event_id", event.id).ilike("email", sameAddress(email)),
      db.from("event_rsvps").select("id", { count: "exact", head: true }).gte("created_at", anHourAgo()),
    ]);
    if (same.error || recent.error) return console.error("RSVP email skipped:", (same.error ?? recent.error)!.message);
    if ((same.count ?? 0) > 1 || (recent.count ?? 0) > HOURLY_CAP) return;
    await send(email, rsvpEmail({ name, event }));
  } catch (err) {
    console.error("RSVP email failed:", err);
  }
}
