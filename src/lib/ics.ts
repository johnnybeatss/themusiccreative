// Calendar files (.ics): the "Add to calendar" button, the link in RSVP
// emails, and the /calendar.ics feed that phones subscribe to.

const SITE_URL = "https://themusiccreative.org";

// Events only store a start time, so everything assumes two hours. If an
// event ever needs a real end time, add events.end_date and use it here.
export const EVENT_HOURS = 2;

export type IcsEvent = {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  date: string;
};

export function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function eventEnd(startIso: string): Date {
  return new Date(new Date(startIso).getTime() + EVENT_HOURS * 60 * 60 * 1000);
}

// RFC 5545 text escaping: backslash, semicolon, comma, and real line breaks
// become the two characters "\n".
function esc(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

// Lines can't pass 75 bytes. Google rejects a feed that ignores this. Splits
// on whole characters so an emoji never gets cut in half.
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > 74) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function buildIcs(events: IcsEvent[], calendarName?: string): string {
  const stamp = toIcsUtc(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Music Creative @ FIU//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...(calendarName
      ? [`X-WR-CALNAME:${esc(calendarName)}`, "X-WR-TIMEZONE:America/New_York", "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"]
      : []),
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@themusiccreative.org`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsUtc(new Date(e.date))}`,
      `DTEND:${toIcsUtc(eventEnd(e.date))}`,
      `SUMMARY:${esc(e.name.trim())}`,
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      `URL:${SITE_URL}/events/${e.id}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarUrl(e: IcsEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.name.trim(),
    dates: `${toIcsUtc(new Date(e.date))}/${toIcsUtc(eventEnd(e.date))}`,
    details: e.description ?? "",
    location: e.location ?? "",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
