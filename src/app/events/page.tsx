import { breakable } from "@/lib/breakable";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";
import { upcomingCutoffIso } from "@/lib/eventTimezone";
import Flyer from "@/components/Flyer";
import { eventPicture, eventPlace, shortEventName } from "@/lib/flyers";
import EventRow from "@/components/EventRow";

const TITLE = "Events";
const DESCRIPTION =
  "Upcoming workshops, showcases, and meetups from The Music Creative @ FIU — a student-led music production community in Miami.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/events",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/events"),
};

type Event = {
  id: string;
  name: string;
  date: string;
  location: string | null;
  type: string;
  status: string;
  image_url: string | null;
  photo_urls: string[] | null;
  recap: string | null;
};

type Tab = "upcoming" | "past";

async function getEvents(tab: Tab): Promise<Event[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const cutoff = upcomingCutoffIso();
  const query = supabase.from("events").select("*");
  const { data, error } =
    tab === "past"
      ? await query.lt("date", cutoff).order("date", { ascending: false })
      : await query.gte("date", cutoff).order("date", { ascending: true });
  if (error) {
    console.error("Failed to load events:", error.message);
    return [];
  }
  return data ?? [];
}

// Rich results eligibility for real events — Google can show these in
// dedicated event search surfaces, not just a plain blue link. Only the
// fields we actually have reliable data for; no invented addresses.
function buildEventSchema(events: Event[]) {
  if (events.length === 0) return null;
  return events.map((e) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.name,
    startDate: new Date(e.date).toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: `https://themusiccreative.org/events/${e.id}`,
    location: e.location
      ? { "@type": "Place", name: e.location }
      : undefined,
    image: e.image_url ?? undefined,
    organizer: {
      "@type": "Organization",
      name: "The Music Creative @ FIU",
      url: "https://themusiccreative.org",
    },
  }));
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const tab: Tab = (await searchParams).tab === "past" ? "past" : "upcoming";
  const events = await getEvents(tab);
  // Only advertise upcoming events to search engines.
  const eventSchema = tab === "upcoming" ? buildEventSchema(events) : null;

  return (
    <>
      {eventSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
        />
      )}
      <PageHead photo="/footage/panel.webp" focus="50% 55%" title={tab === "past" ? "Past events" : "Events"} gear="mic-vintage" gearHeight={250}>
        <p>Workshops, studio camps, showcases and meetups.</p>
      </PageHead>
      <div className="wrap pb-24 pt-6">
        <nav aria-label="Event filter" className="flex gap-2">
          {(["upcoming", "past"] as const).map((t) => (
            <Link
              key={t}
              href={t === "past" ? "/events?tab=past" : "/events"}
              aria-current={tab === t ? "page" : undefined}
              className="pad"
            >
              {t === "past" ? "Past" : "Upcoming"}
            </Link>
          ))}
        </nav>
        {events.length === 0 ? (
          <div className="mt-10">
            <p className="title-lg">
              {tab === "past" ? "No past events yet." : "Nothing on the calendar right now."}
            </p>
            {tab === "upcoming" && (
              <p className="lede mt-3 text-steel-light">
                New dates go up here first. Sign up for the weekly email at the bottom of the page, or{" "}
                <Link href="/events?tab=past" className="link">
                  look through past events
                </Link>
                .
              </p>
            )}
          </div>
        ) : tab === "past" ? (
          // The flyers are the archive. Events without one show as type.
          <ul className="mt-10 gap-x-[clamp(1rem,2.6vw,2.75rem)] sm:columns-2 lg:columns-3">
            {events.map((e, i) => {
              const src = eventPicture(e);
              const n = e.photo_urls?.length ?? 0;
              return (
                <li key={e.id} className="mb-12 break-inside-avoid">
                  <Link href={`/events/${e.id}`} className="group block">
                    {src && <Flyer src={src} eager={i < 3} className="mb-4 w-full transition-transform duration-300 ease-out group-hover:-translate-y-1.5" />}
                    <p className="text-accent">
                      {new Date(e.date).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" })}
                    </p>
                    <h2 className={`break-words group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 ${src ? "title-md" : "title-lg"}`}>
                      {breakable(shortEventName(e.name))}
                    </h2>
                    <p className="mt-2 text-lg text-steel-light">{eventPlace(e)}</p>
                    {(e.recap || n > 1) && (
                      <p className="mt-1 text-lg text-accent">
                        {[e.recap && "Recap", n > 1 && `${n} photos`].filter(Boolean).join(" and ")}
                      </p>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="mt-8 space-y-12">
            {events.map((e, i) => (
              <li key={e.id}>
                <EventRow event={e} eager={i < 3} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
