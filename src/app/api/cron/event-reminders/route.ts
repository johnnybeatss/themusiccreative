import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { fetchAllRows } from "@/lib/dbAggregates";
import { easternToday, zonedDateTimeToUtcIso } from "@/lib/eventTimezone";
import { reminderEmail, type EmailEvent } from "@/lib/clubEmails";
import { EMAIL_EVENT_COLUMNS, emailSender } from "@/lib/sendClubEmail";

export const maxDuration = 60;

const BATCH = 100; // Resend's limit for one batch call.

type Rsvp = { id: string; name: string; email: string };

// Once a day (vercel.json, 15:00 UTC = 10 or 11 AM Eastern): one reminder to
// everyone who RSVP'd for an event happening tomorrow. Today's events are
// included to catch anyone a failed run missed yesterday.
//
// Vercel can run a job twice, so each RSVP is claimed (reminder_sent_at) with
// an update that only one run can win, before anything is sent. If the send
// fails the claim is undone, so the next run tries again.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sender = emailSender();
  if (!sender) return NextResponse.json({ error: "Email isn't set up" }, { status: 500 });

  const now = new Date();
  const today = easternToday(now);
  const [y, m, d] = today.split("-").map(Number);
  const dayAfterTomorrow = new Date(Date.UTC(y, m - 1, d + 2)).toISOString().slice(0, 10);
  const todayStart = zonedDateTimeToUtcIso(`${today}T00:00`);

  const db = createServiceClient();
  const { data: events, error } = await db
    .from("events")
    .select(EMAIL_EVENT_COLUMNS)
    .gte("date", now.toISOString())
    .lt("date", zonedDateTimeToUtcIso(`${dayAfterTomorrow}T00:00`))
    .order("date");
  if (error) {
    console.error("event-reminders: events query failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let sent = 0;
  let failed = 0;
  for (const event of (events ?? []) as EmailEvent[]) {
    // Anyone who RSVP'd today just got their confirmation (remindsLater()).
    const { data: due, error: dueError } = await fetchAllRows<{ id: string }>(() =>
      db.from("event_rsvps").select("id").eq("event_id", event.id).is("reminder_sent_at", null).lt("created_at", todayStart).order("id")
    );
    if (dueError) {
      // Most likely 0056_reminders_qr_partners.sql hasn't been run yet.
      console.error("event-reminders: RSVP query failed:", dueError.message);
      return NextResponse.json({ error: dueError.message }, { status: 500 });
    }

    const reached = new Set<string>();
    for (let i = 0; i < due.length; i += BATCH) {
      const { data: claimed, error: claimError } = await db
        .from("event_rsvps")
        .update({ reminder_sent_at: new Date().toISOString() })
        .in("id", due.slice(i, i + BATCH).map((r) => r.id))
        .is("reminder_sent_at", null)
        .select("id, name, email");
      if (claimError) {
        console.error("event-reminders: claim failed:", claimError.message);
        failed += Math.min(BATCH, due.length - i);
        continue;
      }
      // Two RSVPs from one address still get one email.
      const people = ((claimed ?? []) as Rsvp[]).filter((r) => {
        const key = r.email.trim().toLowerCase();
        return reached.has(key) ? false : !!reached.add(key);
      });
      if (people.length === 0) continue;

      const { error: sendError } = await sender.resend.batch.send(
        people.map((r) => ({ from: sender.from, to: r.email.trim(), ...reminderEmail({ name: r.name, event, now }) })),
        // One bad address shouldn't cost the other 99 their reminder.
        { batchValidation: "permissive" }
      );
      if (sendError) {
        console.error("event-reminders: send failed:", sendError.message);
        failed += people.length;
        await db.from("event_rsvps").update({ reminder_sent_at: null }).in("id", (claimed ?? []).map((r) => r.id));
      } else {
        sent += people.length;
      }
    }
  }

  return NextResponse.json({ ok: failed === 0, events: events?.length ?? 0, sent, failed }, { status: failed ? 500 : 200 });
}
