import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarPlus } from "lucide-react";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { breakable } from "@/lib/breakable";
import { easternToday, formatEventDay, upcomingCutoffIso, zonedDateTimeToUtcIso } from "@/lib/eventTimezone";
import { eventPicture, shortEventName } from "@/lib/flyers";
import { createClient } from "@/lib/supabase/server";
import EventRow, { type EventRowData } from "@/components/EventRow";
import Flyer from "@/components/Flyer";
import LinkMenu from "@/components/LinkMenu";
import PageHead from "@/components/PageHead";

const TITLE = "Calendar";
const DESCRIPTION = "Every event from The Music Creative @ FIU, month by month. Subscribe and they show up on your phone.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/calendar" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/calendar"),
};

const FEED = "webcal://themusiccreative.org/calendar.ics";
const SUBSCRIBE = [
  { label: "iPhone, iPad or Mac", href: FEED },
  {
    label: "Google Calendar",
    note: "Open this on a computer. It syncs to your phone.",
    href: `https://calendar.google.com/calendar/render?${new URLSearchParams({ cid: FEED })}`,
    newTab: true,
  },
  {
    label: "Outlook",
    href: `https://outlook.live.com/calendar/0/addfromweb?${new URLSearchParams({ url: "https://themusiccreative.org/calendar.ics", name: "The Music Creative" })}`,
    newTab: true,
  },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_AHEAD = 12;

// Months are "2027-01" strings all the way through, so nothing here depends
// on what timezone the server is in.
function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
function monthName(month: string, opts: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }): string {
  return new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });
}
const monthStart = (month: string) => zonedDateTimeToUtcIso(`${month}-01T00:00`);
const dayOf = (iso: string) => easternToday(new Date(iso));

type CalendarEvent = EventRowData & { photo_urls: string[] | null };

async function load(wanted: string | null, thisMonth: string) {
  const empty = { month: wanted ?? thisMonth, events: [] as CalendarEvent[], next: null as CalendarEvent | null, first: thisMonth };
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return empty;
  const supabase = await createClient();
  const [{ data: next }, { data: oldest }] = await Promise.all([
    supabase.from("events").select("*").gte("date", upcomingCutoffIso()).order("date").limit(1).maybeSingle(),
    supabase.from("events").select("date").order("date").limit(1).maybeSingle(),
  ]);
  // Without a month in the address, open on the one with the next event in it.
  const month = wanted ?? (next ? dayOf(next.date).slice(0, 7) : thisMonth);
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .gte("date", monthStart(month))
    .lt("date", monthStart(shiftMonth(month, 1)))
    .order("date");
  if (error) console.error("Failed to load calendar:", error.message);
  return { month, events: (data ?? []) as CalendarEvent[], next: next as CalendarEvent | null, first: oldest ? dayOf(oldest.date).slice(0, 7) : thisMonth };
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string | string[] }> }) {
  const today = easternToday();
  const thisMonth = today.slice(0, 7);
  const last = shiftMonth(thisMonth, MONTHS_AHEAD);
  const asked = (await searchParams).month;
  const wanted = typeof asked === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) && asked <= last ? asked : null;
  const { month, events, next, first } = await load(wanted, thisMonth);

  const [y, m] = month.split("-").map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => {
    const n = i - lead + 1;
    return n >= 1 && n <= length ? `${month}-${String(n).padStart(2, "0")}` : null;
  });
  const byDay = new Map<string, CalendarEvent[]>();
  for (const e of events) byDay.set(dayOf(e.date), [...(byDay.get(dayOf(e.date)) ?? []), e]);

  const nextIsElsewhere = next && !events.some((e) => e.id === next.id);
  const arrow = "grid size-12 place-items-center rounded-full bg-navy-800 hover:bg-gold";

  return (
    <>
      <PageHead photo="/footage/mixer.webp" focus="50% 60%" title="Calendar" gear="cd" gearHeight={210}>
        <p>Every event, month by month. Subscribe and new ones show up on your phone by themselves.</p>
        <div className="mt-6">
          <LinkMenu links={SUBSCRIBE} className="key">
            <CalendarPlus size={18} />
            Subscribe
          </LinkMenu>
        </div>
      </PageHead>

      <div className="wrap pb-24 pt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="title-lg" aria-live="polite">
            {monthName(month)}
          </h2>
          <nav aria-label="Month" className="flex gap-2">
            {month > first ? (
              <Link href={`/calendar?month=${shiftMonth(month, -1)}`} scroll={false} aria-label={monthName(shiftMonth(month, -1))} className={arrow}>
                <ArrowLeft size={20} />
              </Link>
            ) : (
              <span aria-hidden className={`${arrow} opacity-35 hover:bg-navy-800`}>
                <ArrowLeft size={20} />
              </span>
            )}
            {month < last ? (
              <Link href={`/calendar?month=${shiftMonth(month, 1)}`} scroll={false} aria-label={monthName(shiftMonth(month, 1))} className={arrow}>
                <ArrowRight size={20} />
              </Link>
            ) : (
              <span aria-hidden className={`${arrow} opacity-35 hover:bg-navy-800`}>
                <ArrowRight size={20} />
              </span>
            )}
          </nav>
        </div>

        {(events.length === 0 || nextIsElsewhere) && (
          <p className="lede mt-4 text-steel-light">
            {events.length === 0 && (month < thisMonth ? "Nothing happened this month. " : "Nothing here yet. ")}
            {nextIsElsewhere ? (
              <>
                Next up is{" "}
                <Link href={`/events/${next.id}`} className="link">
                  {shortEventName(next.name)}
                </Link>
                , {formatEventDay(next.date)}.
              </>
            ) : (
              !next && events.length === 0 && "New dates go out in the weekly email first. The sign-up is at the bottom of the page."
            )}
          </p>
        )}

        {/* Phones get a small month to see the shape of it, then the events as
            a list. Bigger screens get the wall calendar with flyers pinned on. */}
        <div role="table" aria-label={monthName(month)} className="mt-8">
          <div role="row" className="grid grid-cols-7 pb-3 text-steel-light md:gap-x-4">
            {DAYS.map((d) => (
              <span role="columnheader" key={d} className="text-center md:text-left">
                <abbr title={d} className="no-underline">
                  <span className="md:hidden">{d[0]}</span>
                  <span className="hidden md:inline">{d.slice(0, 3)}</span>
                </abbr>
              </span>
            ))}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <div role="row" key={w} className="grid grid-cols-7 border-t border-navy-800 md:min-h-28 md:gap-x-4">
              {cells.slice(w * 7, w * 7 + 7).map((day, i) => {
                const list = (day && byDay.get(day)) || [];
                const number = day && (
                  <span
                    aria-current={day === today ? "date" : undefined}
                    className={`grid size-10 place-items-center rounded-full text-lg tabular-nums md:h-9 md:text-xl ${day === today ? "md:w-9" : "md:w-auto md:justify-items-start"} ${
                      list.length ? "bg-gold font-semibold text-white md:bg-transparent md:text-ivory" : "text-steel-light"
                    } ${day === today ? "outline-2 -outline-offset-2 outline-accent" : ""}`}
                  >
                    {Number(day.slice(8))}
                  </span>
                );
                return (
                  <div role="cell" key={i} className="min-w-0 py-2 md:pb-5">
                    {list.length > 0 ? (
                      <a href={`#day-${day}`} className="mx-auto block w-fit md:hidden" aria-label={list.map((e) => shortEventName(e.name)).join(", ")}>
                        {number}
                      </a>
                    ) : (
                      <span className="mx-auto block w-fit md:hidden">{number}</span>
                    )}
                    <div className="hidden md:block">
                      {number}
                      {list.map((e) => {
                        const src = eventPicture(e);
                        return (
                          <Link key={e.id} href={`/events/${e.id}`} className="group mt-2 block">
                            {src && <Flyer src={src} eager className="mb-2.5 w-full transition-transform duration-300 ease-out group-hover:-translate-y-1" />}
                            <span className="font-display block text-[clamp(1rem,1.5vw,1.45rem)] leading-none break-words group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                              {breakable(shortEventName(e.name))}
                            </span>
                            <span className="mt-1.5 block text-steel-light">{formatEventDay(e.date).split(" at ")[1]}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {events.length > 0 && (
          <ul className="mt-12 space-y-12 md:hidden">
            {events.map((e, i) => (
              <li key={e.id} id={events.findIndex((o) => dayOf(o.date) === dayOf(e.date)) === i ? `day-${dayOf(e.date)}` : undefined}>
                <EventRow event={e} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
