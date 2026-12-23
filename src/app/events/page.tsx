import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { pageOpenGraph } from "@/lib/pageMetadata";
import PageHead from "@/components/PageHead";
import { upcomingCutoffIso } from "@/lib/eventTimezone";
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
      <PageHead title={tab === "past" ? "Past events" : "Events"} gear="mic-vintage" gearHeight={250}>
        <p>Workshops, studio camps, showcases and meetups.</p>
      </PageHead>
      <div className="wrap pb-20">
        <nav aria-label="Event filter" className="flex gap-2">
          {(["upcoming", "past"] as const).map((t) => (
            <Link
              key={t}
              href={t === "past" ? "/events?tab=past" : "/events"}
              aria-current={tab === t ? "page" : undefined}
              className="pad !bg-navy-800 aria-[current=page]:!bg-gold"
            >
              {t === "past" ? "Past" : "Upcoming"}
            </Link>
          ))}
        </nav>
        {events.length === 0 ? (
          <div className="mt-10">
            <p className="title-md">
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
        ) : (
          <ul className="mt-8 space-y-3">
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
