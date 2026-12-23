import type { Metadata } from "next";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import Flyer from "@/components/Flyer";
import PhotoWall from "@/components/PhotoWall";
import { eventPlace, flyerFor, shortEventName } from "@/lib/flyers";
import { poshEventUrl } from "@/lib/posh";
import { eventCardUrl } from "@/lib/shareCards";
import { notFound } from "next/navigation";
import { ArrowUpRight, Instagram, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import RsvpForm from "./RsvpForm";
import ShareEventButton from "./ShareEventButton";
import AddToCalendarButton from "./AddToCalendarButton";
import { formatEventDateTime, isEventPast } from "@/lib/eventTimezone";

type Event = {
  id: string;
  name: string;
  date: string;
  location: string | null;
  type: string;
  status: string;
  description: string | null;
  guest_instagram_url: string | null;
  image_url: string | null;
  photo_urls: string[];
  posh_embed_html: string | null;
  recap: string | null;
};

async function getEvent(id: string): Promise<Event | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

// event_rsvps has no public SELECT policy (see
// supabase/migrations/0015_event_details_and_rsvps.sql — insert is public,
// read is owner/admin only) so attendee names/emails/notes stay private.
// This goes through the service-role client instead, purely to return a
// COUNT — never selects or exposes individual rows to the browser.
async function getRsvpCount(id: string): Promise<number> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return 0;
  }
  try {
    const supabase = createServiceClient();
    const { count, error } = await supabase
      .from("event_rsvps")
      .select("*", { count: "exact", head: true })
      .eq("event_id", id);
    if (error) {
      console.error("Failed to load RSVP count:", error.message);
      return 0;
    }
    return count ?? 0;
  } catch (err) {
    console.error("Failed to load RSVP count:", err);
    return 0;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) return {};

  const description =
    event.description ?? `Join The Music Creative @ FIU for ${event.name}.`;
  const url = `https://themusiccreative.org/events/${event.id}`;

  // Next only inherits the root layout's openGraph/twitter blocks
  // wholesale when a route doesn't define its own — which is exactly why
  // sharing an event link (iMessage, Slack, etc.) was showing the generic
  // site-wide card instead of this event's name/photo. Setting them
  // explicitly here overrides that per event.
  return {
    title: event.name,
    description,
    alternates: { canonical: `/events/${event.id}` },
    openGraph: {
      title: event.name,
      description,
      url,
      siteName: "The Music Creative @ FIU",
      type: "website",
      images: [eventCardUrl(event)],
    },
    twitter: {
      card: "summary_large_image",
      title: event.name,
      description,
      images: [eventCardUrl(event)],
    },
  };
}

// Same count-only service-client pattern as getRsvpCount — event_checkins
// has no public SELECT policy (0034_event_checkins.sql).
async function getCheckinCount(id: string): Promise<number> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return 0;
  }
  try {
    const { count, error } = await createServiceClient()
      .from("event_checkins")
      .select("*", { count: "exact", head: true })
      .eq("event_id", id);
    if (error) {
      console.error("Failed to load check-in count:", error.message);
      return 0;
    }
    return count ?? 0;
  } catch (err) {
    console.error("Failed to load check-in count:", err);
    return 0;
  }
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) notFound();

  const isPast = isEventPast(event.date);
  const [rsvpCount, checkinCount] = await Promise.all([
    getRsvpCount(id),
    isPast ? getCheckinCount(id) : Promise.resolve(0),
  ]);

  const eventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: new Date(event.date).toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: `https://themusiccreative.org/events/${event.id}`,
    description: event.description ?? undefined,
    location: event.location
      ? { "@type": "Place", name: event.location }
      : undefined,
    image: event.image_url ?? undefined,
    organizer: {
      "@type": "Organization",
      name: "The Music Creative @ FIU",
      url: "https://themusiccreative.org",
    },
  };

  const flyer = flyerFor(event.image_url);
  // Once there are photos from the night, the best one opens the page.
  const photos = event.photo_urls ?? [];
  const lead = isPast ? photos[0] : undefined;
  const count = isPast ? checkinCount : rsvpCount;
  const showRsvp = !event.posh_embed_html && !isPast;
  // Posh events get our own button, until they're over. Anything else in that
  // field (a video, say) shows as is.
  const posh = poshEventUrl(event.posh_embed_html);
  const embed = posh ? null : event.posh_embed_html;
  const poshButton = (className: string) =>
    posh && !isPast ? (
      <a href={posh} target="_blank" rel="noreferrer" className={`key ${className}`}>
        RSVP on Posh
        <ArrowUpRight size={18} aria-hidden />
      </a>
    ) : null;

  return (
    <article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
      />
      <PageHead
        photo={lead ?? (event.type === "Showcase" ? "/footage/band.webp" : "/footage/panel.webp")}
        focus={lead ? "50% 35%" : "50% 50%"}
        title={event.name.trim()}
        long
        back={
          <Link href={isPast ? "/events?tab=past" : "/events"} className="link inline-block py-2">
            All {isPast ? "past " : ""}events
          </Link>
        }
      >
        <p>{formatEventDateTime(event.date)}</p>
        <p className="text-steel-light">{eventPlace(event)}</p>
        {poshButton("mt-6")}
      </PageHead>

      <div className={`wrap grid gap-10 pb-24 lg:gap-16 ${flyer ? "lg:grid-cols-[5fr_7fr]" : ""}`}>
        {flyer && (
          // Whole flyer, never cropped: the details are printed on it.
          <Flyer src={flyer} alt={`Flyer for ${event.name.trim()}`} eager className="w-full max-w-md lg:max-w-none" />
        )}
        <div className="min-w-0">
          {count > 0 && (
            <p className="mt-4 inline-flex items-center gap-2 text-lg font-medium text-accent">
              <Users size={20} />
              {count} {count === 1 ? "person" : "people"} {isPast ? "pulled up" : "going"}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {/* The flyer puts the one up top off screen on phones. */}
            {flyer && poshButton("w-full sm:w-auto lg:hidden")}
            {!isPast && <AddToCalendarButton event={event} />}
            <ShareEventButton eventName={event.name} />
            {event.guest_instagram_url && (
              <a href={event.guest_instagram_url} target="_blank" rel="noreferrer" className="key key-navy key-sm">
                <Instagram size={16} />
                Guest on Instagram
              </a>
            )}
          </div>

          {isPast && event.recap && (
            <section className="mt-10">
              <h2 className="title-lg">How it went</h2>
              <p className="mt-5 max-w-[60ch] whitespace-pre-wrap text-xl leading-relaxed">{event.recap}</p>
            </section>
          )}
          {isPast && event.recap && event.description && <h2 className="title-md mt-12">What it was</h2>}
          {event.description && (
            <p className={`${isPast && event.recap ? "mt-3" : "mt-10"} max-w-[65ch] whitespace-pre-wrap text-lg leading-relaxed text-steel-light`}>
              {event.description}
            </p>
          )}

          {embed ? (
            // Admin-authored markup only (owner/admin write access is enforced
            // by RLS on `events` — see supabase/migrations/0031_posh_embed.sql),
            // pasted verbatim from Posh's own Settings > Embed panel. Not public
            // input, so this is safe to render as-is.
            <div className="mt-10" dangerouslySetInnerHTML={{ __html: embed }} />
          ) : (
            // No RSVPs once an event is over (submitRsvp also refuses them).
            showRsvp && (
              <div className="mt-10 max-w-xl">
                <RsvpForm eventId={event.id} />
              </div>
            )
          )}
        </div>
      </div>

      {photos.length > 0 && <PhotoWall photos={photos} name={shortEventName(event.name)} />}
    </article>
  );
}
