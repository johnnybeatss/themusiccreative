import { eventCardUrl, shareCardUrl } from "@/lib/shareCards";
import { shortEventName } from "@/lib/flyers";
import { easternToday, formatEventDay } from "@/lib/eventTimezone";
import { googleCalendarUrl, type IcsEvent } from "@/lib/ics";

// The words and layout of every automatic email to members: the welcome after
// /join, the RSVP confirmation, and the reminder before an event. Sending is
// in src/lib/sendClubEmail.ts. Tables and inline styles because that's all
// email apps agree on.

const SITE_URL = "https://themusiccreative.org";
const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";

export type EmailEvent = IcsEvent & { image_url: string | null };
export type ClubEmail = { subject: string; html: string; text: string };

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// First name only, letters only. Anyone can type anything into a public form
// along with somebody else's address, so nothing they typed goes out in an
// email with our name on it except a plain first name.
export function firstName(full: string): string | null {
  const first = full.trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'’-]{2,20}$/u.test(first) ? first : null;
}

const FONT = "'Familjen Grotesk','Helvetica Neue',Helvetica,Arial,sans-serif";
const P = `margin:0 0 18px;font-family:${FONT};font-size:17px;line-height:1.5;color:#eef0ff;`;
const LINK = "color:#9aa5ff;text-decoration:underline;";

type Block =
  | { p: string } // plain text
  | { link: string; url: string; before?: string; after?: string }
  | { event: EmailEvent }
  | { button: string; url: string };

// A street address gets a map link. "GC 150" doesn't: a map has no idea.
function mapsUrl(location: string): string | null {
  if (!/\b\d{5}\b|^\d+\s+\S+.*\b(st|ave|blvd|rd|dr|ct|ln|way|ter|pl|hwy|street|avenue)\b/i.test(location)) return null;
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: location })}`;
}

function blockHtml(b: Block): string {
  if ("p" in b) return `<p style="${P}">${esc(b.p)}</p>`;
  if ("link" in b) return `<p style="${P}">${esc(b.before ?? "")}<a href="${esc(b.url)}" style="${LINK}">${esc(b.link)}</a>${esc(b.after ?? "")}</p>`;
  if ("button" in b)
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 26px;"><tr><td bgcolor="#2436db" style="border-radius:999px;"><a href="${esc(b.url)}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:17px;font-weight:bold;color:#ffffff;text-decoration:none;">${esc(b.button)}</a></td></tr></table>`;
  const e = b.event;
  const map = e.location && mapsUrl(e.location);
  return `<p style="margin:0 0 4px;font-family:${FONT};font-size:22px;line-height:1.25;font-weight:bold;color:#ffffff;">${esc(shortEventName(e.name))}</p>
<p style="${P}">${esc(formatEventDay(e.date))}${e.location ? `<br>${map ? `<a href="${esc(map)}" style="${LINK}">${esc(e.location)}</a>` : esc(e.location)}` : ""}</p>`;
}

function blockText(b: Block): string {
  if ("p" in b) return b.p;
  if ("link" in b) return `${b.before ?? ""}${b.link} (${b.url})${b.after ?? ""}`;
  if ("button" in b) return `${b.button}: ${b.url}`;
  return [shortEventName(b.event.name), formatEventDay(b.event.date), b.event.location].filter(Boolean).join("\n");
}

function build(opts: { subject: string; preview: string; image: { url: string; alt: string; link: string }; blocks: Block[]; why: string }): ClubEmail {
  const { image } = opts;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(opts.subject)}</title></head>
<body style="margin:0;padding:0;background:#070919;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(opts.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#070919"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td><a href="${esc(image.link)}"><img src="${esc(image.url)}" width="600" alt="${esc(image.alt)}" style="display:block;width:100%;height:auto;border:0;font-family:${FONT};font-size:28px;font-weight:bold;color:#ffffff;"></a></td></tr>
<tr><td style="padding:30px 26px 8px;">
${opts.blocks.map(blockHtml).join("\n")}
</td></tr>
<tr><td style="padding:0 26px 40px;"><p style="margin:0;font-family:${FONT};font-size:14px;line-height:1.5;color:#a9b0da;">${esc(opts.why)}<br>The Music Creative @ FIU, <a href="${INSTAGRAM_URL}" style="${LINK}">@themusiccreativefiu</a></p></td></tr>
</table></td></tr></table></body></html>`;
  const text = [...opts.blocks.map(blockText), `--\n${opts.why}\nThe Music Creative @ FIU, @themusiccreativefiu on Instagram`].join("\n\n");
  return { subject: opts.subject, html, text };
}

const hey = (name: string): Block => {
  const first = firstName(name);
  return { p: first ? `Hey ${first},` : "Hey," };
};

const eventImage = (e: EmailEvent) => ({ url: eventCardUrl(e), alt: shortEventName(e.name), link: `${SITE_URL}/events/${e.id}` });

export function welcomeEmail(opts: { name: string; next: EmailEvent | null }): ClubEmail {
  const { next } = opts;
  return build({
    subject: "Welcome to The Music Creative",
    preview: next ? `First one to come to: ${shortEventName(next.name)}, ${formatEventDay(next.date)}.` : "Here's how to keep up with us.",
    image: { url: shareCardUrl("/"), alt: "The Music Creative", link: SITE_URL },
    blocks: [
      hey(opts.name),
      { p: "We got your sign-up. You don't have to wait to hear from us, just come to the next one." },
      ...(next
        ? ([{ p: "Here's what's coming up:" }, { event: next }, { button: "See the event", url: `${SITE_URL}/events/${next.id}` }] satisfies Block[])
        : ([{ p: "There's nothing on the calendar today. New dates go up on the Events page first." }, { button: "Check events", url: `${SITE_URL}/events` }] satisfies Block[])),
      { before: "Follow ", link: "@themusiccreativefiu", url: INSTAGRAM_URL, after: ". That's where last-minute stuff goes." },
      { before: "Want our events on your phone? ", link: "Subscribe to the calendar", url: `${SITE_URL}/calendar`, after: " and new ones show up on their own." },
      { p: "See you soon." },
    ],
    why: "You got this because someone joined the club with this email. If it wasn't you, ignore it.",
  });
}

export function rsvpEmail(opts: { name: string; event: EmailEvent; now?: Date }): ClubEmail {
  const { event } = opts;
  return build({
    subject: `You're going: ${shortEventName(event.name)}`,
    preview: `${formatEventDay(event.date)}${event.location ? `, ${event.location}` : ""}`,
    image: eventImage(event),
    blocks: [
      hey(opts.name),
      { p: "You're on the list. Here's everything you need:" },
      { event },
      { button: "Add to Google Calendar", url: googleCalendarUrl(event) },
      { before: "On an iPhone or Outlook? ", link: "Use this calendar file", url: `${SITE_URL}/events/${event.id}/calendar.ics`, after: "." },
      ...(remindsLater(event.date, opts.now) ? [{ p: "We'll send one reminder the day before." }] : []),
      { before: "Can't make it anymore? ", link: "DM us", url: INSTAGRAM_URL, after: " so someone else can have the spot." },
    ],
    why: "You got this because someone RSVP'd with this email. If it wasn't you, ignore it.",
  });
}

export function reminderEmail(opts: { name: string; event: EmailEvent; now?: Date }): ClubEmail {
  const { event } = opts;
  const today = dayOf(event.date) === easternToday(opts.now);
  const time = formatEventDay(event.date).split(" at ")[1];
  return build({
    subject: `${today ? "Today" : "Tomorrow"}: ${shortEventName(event.name)}`,
    preview: `${time}${event.location ? `, ${event.location}` : ""}. See you there.`,
    image: eventImage(event),
    blocks: [
      hey(opts.name),
      { p: `Quick reminder, this one's ${today ? "today" : "tomorrow"} at ${time}:` },
      { event },
      { button: "See the event", url: `${SITE_URL}/events/${event.id}` },
      { before: "If you can't make it, ", link: "DM us", url: INSTAGRAM_URL, after: "." },
    ],
    why: "You got this because you RSVP'd. It's the only reminder we'll send for this event.",
  });
}

const dayOf = (iso: string) => easternToday(new Date(iso));

// The reminder job (src/app/api/cron/event-reminders) runs once a day and
// covers tomorrow's events. Someone who RSVPs the day before already has a
// fresh confirmation, so they don't get one, and the confirmation doesn't
// promise it.
export function remindsLater(eventDate: string, now: Date = new Date()): boolean {
  return dayOf(eventDate) > easternToday(new Date(now.getTime() + 24 * 60 * 60 * 1000));
}
