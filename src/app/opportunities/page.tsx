import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getMiamiMusicEvents } from "@/lib/miamiMusicEvents";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { easternToday, formatMiamiEventDate } from "@/lib/eventTimezone";
import Bleed from "@/components/Bleed";
import PageHead from "@/components/PageHead";
import Link from "next/link";

const TITLE = "Opportunities";
const DESCRIPTION =
  "Gigs, internships, and industry openings shared with members of The Music Creative @ FIU.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/opportunities",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/opportunities"),
};

type Opportunity = {
  id: string;
  title: string;
  type: string;
  contact_link: string | null;
  status: string;
  image_url: string | null;
  created_at: string;
  deadline: string | null;
};

// A deadline is a plain date with no time, so it's read and written in UTC.
// Anything else can land on the day before.
const deadlineDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

const STALE_AFTER_DAYS = 60;

// Postings older than this stop showing on the public page (still visible
// and manageable in the E-Board hub) — keeps internship listings from
// sitting around as dead links for months. See
// src/app/eboard/(protected)/opportunities/actions.ts for how they're added.
//
// A listing with a real `deadline` (see supabase/migrations/0032_opportunity_deadline.sql)
// hides the day after that date passes, regardless of the 60-day rule —
// a contest with a Sept 16 deadline shouldn't still be showing on the
// 28th just because it's under 60 days old. Listings without a deadline
// fall back to the 60-day-from-posting rule as before.
async function getOpportunities(): Promise<Opportunity[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const cutoff = new Date(
    Date.now() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const today = easternToday();
  // Pinned listings (e.g. "EVENT DJ INQUIRIES") skip the staleness filter
  // entirely — see supabase/migrations/0014_join_and_dj_inquiries.sql.
  const { data, error } = await supabase
    .from("opportunities")
    .select("*")
    .or(`is_pinned.eq.true,created_at.gte.${cutoff}`)
    .or(`deadline.is.null,deadline.gte.${today}`)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load opportunities:", error.message);
    return [];
  }
  return data ?? [];
}

// "Coming up" — Miami-area music industry events, pulled live via
// src/lib/miamiMusicEvents.ts (Ticketmaster Discovery API). Requires
// TICKETMASTER_API_KEY to be set in Vercel; until then this quietly renders
// nothing rather than breaking the page. Cached for 6 hours via Next's
// fetch revalidation, so it stays current without hitting the API on every
// request. Also reused (with a 7-day window instead of 30) by the weekly
// email cron route.
//
// Rolling "next 30 days from today" rather than "this calendar month" --
// the calendar-month version shrank to almost nothing by month-end (e.g.
// only ~8 days of window left on the 23rd), even though Ticketmaster has
// plenty listed further out. A rolling window stays a consistent size all
// month long instead of visibly thinning out as the month progresses.
const MIAMI_EVENTS_WINDOW_DAYS = 30;

export default async function OpportunitiesPage() {
  const now = new Date();
  const windowEnd = new Date(
    now.getTime() + MIAMI_EVENTS_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const [opportunities, miamiEvents] = await Promise.all([
    getOpportunities(),
    getMiamiMusicEvents({ startDate: now, endDate: windowEnd, limit: 6 }),
  ]);

  return (
    <>
      <PageHead photo="/footage/panel2.webp" focus="50% 60%" title="Opportunities" gear="headphones" gearHeight={240}>
        <p>Internships, contests, gigs and rooms worth being in. We post what we find.</p>
      </PageHead>

      <div className="wrap pb-16 pt-6">
        {opportunities.length === 0 ? (
          <div>
            <p className="title-lg">No open listings today.</p>
            <p className="lede mt-3 text-steel-light">
              Listings come down once their deadline passes. Check back, or tell us about one we should post.
            </p>
          </div>
        ) : (
          <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((o, i) => (
              <li key={o.id} className="flex flex-col">
                {o.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading={i < 3 ? "eager" : "lazy"} decoding="async" src={o.image_url} alt="" className="aspect-[16/9] w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col items-start pt-4">
                  <h2 className="title-md">{o.title}</h2>
                  {o.type !== "Other" && <p className="mt-1.5 text-steel-light">{o.type}</p>}
                  {o.deadline && (
                    <p className="mt-1 text-lg font-medium text-accent">
                      {o.type === "Showcase" ? "Enter" : "Apply"} by {deadlineDay(o.deadline)}
                    </p>
                  )}
                  {o.contact_link && (
                    <div className="mt-auto pt-5">
                      <a href={o.contact_link} target="_blank" rel="noreferrer" className="key key-sm">
                        Learn more
                      </a>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Bleed photo="/footage/hands.webp" alt="Hands on a DJ mixer" focus="40% 50%">
        <h2 className="title-lg">DJ one of our events</h2>
        <p className="lede mt-5 text-steel-light">
          We book from a running list of DJs. Get on it and we&apos;ll call when the night fits.
        </p>
        <Link href="/dj-booking" className="key mt-7">
          Sign up to DJ
        </Link>
      </Bleed>
      <Bleed photo="/footage/guitar.webp" alt="Someone playing guitar at Studio 24" focus="50% 8%" flip>
        <h2 className="title-lg">Find someone to make music with</h2>
        <p className="lede mt-5 text-steel-light">
          Producers, artists, songwriters and DJs post what they&apos;re looking for.
        </p>
        <Link href="/collab" className="key mt-7">
          Open the collab board
        </Link>
      </Bleed>

      {miamiEvents.length > 0 && (
        <section className="wrap py-16 sm:py-24">
          <h2 className="title-lg">Coming up in Miami</h2>
          <p className="lede mt-4 text-steel-light">Shows around the city in the next 30 days.</p>
          <ul className="mt-9 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {miamiEvents.map((e) => (
              <li key={e.id}>
                <a href={e.url} target="_blank" rel="noreferrer" className="group block">
                  {e.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img loading="lazy" decoding="async" src={e.imageUrl} alt="" className="aspect-[16/9] w-full object-cover" />
                  )}
                  <h3 className="title-md mt-4 group-hover:underline">{e.name}</h3>
                  <p className="mt-1 text-steel-light">
                    {formatMiamiEventDate(e.date)}
                    {e.venue ? `, ${e.venue}` : ""}
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
