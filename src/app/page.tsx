import { breakable } from "@/lib/breakable";
import { upcomingCutoffIso } from "@/lib/eventTimezone";
import Image from "next/image";
import Link from "next/link";
import GearPile from "@/components/play/GearPile";
import HeroFootage from "@/components/HeroFootage";
import Strip from "@/components/Strip";
import Flyer from "@/components/Flyer";
import WhatWeDo from "@/components/WhatWeDo";
import { weekPositionNow } from "@/lib/battleWeek";
import Footage from "@/components/Footage";
import Bleed from "@/components/Bleed";
import Crew from "@/components/Crew";
import Questions from "@/components/Questions";
import VideoWheel, { type FeedVideo } from "@/components/VideoWheel";
import EventTicket, { type NextEvent } from "@/components/EventTicket";
import TrackSubmitSection from "@/components/trackSubmit/TrackSubmitSection";
import type { TeamMember } from "@/components/TeamGrid";
import { createClient } from "@/lib/supabase/server";
import { getOpenSubmissionsBattleId } from "@/lib/battles";
import { flyerFor, shortEventName } from "@/lib/flyers";

const BUCKET = "feed-videos";

async function getFeedVideos(): Promise<FeedVideo[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feed_videos")
    // "*" so this keeps working before 0050 adds cover_path.
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Failed to load feed videos:", error.message);
    return [];
  }
  return (data ?? []).map((v) => ({
    id: v.id,
    caption: v.caption,
    instagram_url: v.instagram_url,
    video_url: supabase.storage.from(BUCKET).getPublicUrl(v.storage_path)
      .data.publicUrl,
    cover_url: v.cover_path
      ? supabase.storage.from(BUCKET).getPublicUrl(v.cover_path).data.publicUrl
      : null,
  }));
}

// Soonest event that hasn't wrapped up yet — powers the homepage countdown
// banner. Same "upcoming" cutoff as /events, so an event that's happening
// right now stays up (shown as "Happening now").
async function getNextEvent(): Promise<NextEvent | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, date, location")
    .gte("date", upcomingCutoffIso())
    .order("date", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

type PastEvent = { id: string; name: string; date: string; image_url: string | null };

// Only events with a real flyer: this row is meant to be looked at.
async function getFlyers() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, date, image_url")
    .lt("date", upcomingCutoffIso())
    .order("date", { ascending: false })
    .limit(16);
  if (error) {
    console.error("Failed to load past events:", error.message);
    return [];
  }
  return ((data ?? []) as PastEvent[]).flatMap((e) => {
    const src = flyerFor(e.image_url);
    return src ? [{ ...e, src }] : [];
  });
}

async function getCrew(): Promise<TeamMember[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("e_board_members")
    .select("id, name, role, bio, photo_url")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("Failed to load e-board members:", error.message);
    return [];
  }
  return data ?? [];
}

// Heights vary so the row reads as flyers on a wall, not a product grid.
const FLYER_H = ["h-[24rem] sm:h-[32rem]", "h-[19rem] sm:h-[25rem]", "h-[22rem] sm:h-[29rem]", "h-[20rem] sm:h-[26rem]"];

const WAYS = [
  { href: "/opportunities", name: "Opportunities", text: "Internships, contests and gigs we come across.", img: "/footage/panel2.webp", focus: "50% 60%", h: "aspect-[4/5]" },
  { href: "/collab", name: "Collab board", text: "Find a producer, a singer or a DJ to work with.", img: "/footage/guitar.webp", focus: "50% 50%", h: "aspect-square" },
  { href: "/dj-booking", name: "DJ sign-up", text: "Get on the list we book from.", img: "/footage/hands.webp", focus: "50% 50%", h: "aspect-[6/7]" },
];

export default async function HomePage() {
  const [videos, nextEvent, openBattleId, flyers, crew] = await Promise.all([
    getFeedVideos(),
    getNextEvent(),
    getOpenSubmissionsBattleId(),
    getFlyers(),
    getCrew(),
  ]);

  return (
    <>
      <HeroFootage>
        <div className="wrap pointer-events-none absolute inset-x-0 bottom-0 grid items-end gap-5 pb-10 md:grid-cols-[auto_minmax(16rem,25rem)] md:justify-between md:gap-10 md:pb-12">
          <h1>
            <Image
              src="/logo-white.webp"
              alt="The Music Creative"
              width={1267}
              height={530}
              sizes="(min-width: 768px) 46vw, 78vw"
              priority
              className="-ml-[2%] w-[78vw] md:w-[min(35rem,46vw)]"
            />
          </h1>
          <div className="pointer-events-auto text-lg leading-snug md:text-xl">
            <p>The music club at FIU. Producers, artists, DJs, songwriters and anyone who works around music.</p>
            <Link href="/join" className="key mt-5">
              Join the club
            </Link>
          </div>
        </div>
      </HeroFootage>

      <section className="pt-20 sm:pt-28" aria-label="Events">
        {nextEvent && (
          <div className="wrap mb-20 sm:mb-28">
            <EventTicket event={nextEvent} />
          </div>
        )}
        {flyers.length > 0 ? (
          <Strip
            label="past events"
            head={
              <div>
                <h2 className="title-lg">{nextEvent ? "What you missed" : "Nothing this week. Here\u2019s what you missed"}</h2>
                <p className="lede mt-3 text-steel-light">
                  {!nextEvent && "New dates go out in the weekly email first. "}
                  <Link href="/events?tab=past" className="link">
                    See every past event
                  </Link>
                </p>
              </div>
            }
          >
            {flyers.map((e, i) => (
              <li key={e.id} className="shrink-0">
                <Link href={`/events/${e.id}`} draggable={false} className="group block">
                  <Flyer src={e.src} eager={i < 3} className={`w-auto max-w-none transition-transform duration-300 ease-out group-hover:-translate-y-2 ${FLYER_H[i % 4]}`} />
                  <p className="mt-4 text-accent">
                    {new Date(e.date).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" })}
                  </p>
                  {/* w-0 + min-w-full: the flyer sets the width, the name wraps to it. */}
                  <p className="title-md w-0 min-w-full">{breakable(shortEventName(e.name))}</p>
                </Link>
              </li>
            ))}
          </Strip>
        ) : (
          !nextEvent && (
            <div className="wrap">
              <h2 className="title-lg">Next event drops soon</h2>
              <p className="lede mt-4 text-steel-light">Sign up for the weekly email below and you&apos;ll hear first.</p>
            </div>
          )
        )}
      </section>

      <section className="pt-16 sm:pt-20">
        <WhatWeDo />
      </section>

      <TrackSubmitSection openBattleId={openBattleId} weekPosition={weekPositionNow()} />

      {videos.length > 0 && (
        <section className="overflow-hidden pt-24 sm:pt-36">
          <div className="wrap mb-10 flex flex-wrap items-end justify-between gap-4">
            <h2 className="title-lg">Straight off our Instagram</h2>
            <p className="text-steel-light">Drag it. Tap a clip to watch it with sound.</p>
          </div>
          <VideoWheel videos={videos} />
        </section>
      )}

      {crew.length > 0 && (
        <section className="overflow-hidden pt-24 sm:pt-36">
          <Crew members={crew} />
        </section>
      )}

      <section className="wrap pt-24 sm:pt-32">
        <h2 className="title-lg">Other ways in</h2>
        <ul className="mt-10 grid items-end gap-x-[clamp(1rem,2.2vw,2.25rem)] gap-y-12 sm:grid-cols-[5fr_4fr_6fr]">
          {WAYS.map((w) => (
            <li key={w.href}>
              <Link href={w.href} className="group block">
                <Footage
                  radius={190}
                  className={w.h}
                  media={
                    <Image
                      src={w.img}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 40vw, 100vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      style={{ objectPosition: w.focus }}
                    />
                  }
                />
                <p className="title-md mt-4">{w.name}</p>
                <p className="mt-1.5 text-lg leading-snug text-steel-light sm:min-h-[3.2em]">{w.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="pt-12 lg:pt-8">
        <Bleed photo="/footage/group.webp" alt="Club members outside Studio 24 after a workout" focus="50% 45%">
          <h2 className="title-lg">Before you ask</h2>
          <div className="mt-6 max-w-2xl">
            <Questions />
          </div>
        </Bleed>
      </section>

      {/* The gear drops when you get here, and you can throw it around. */}
      <section className="relative min-h-[37rem] select-none overflow-hidden md:min-h-[40rem]">
        <div className="wrap pt-16">
          <div data-solid className="relative z-20 max-w-3xl md:w-fit">
            <h2 className="title-xl">Bring whatever you play</h2>
            <Link href="/join" className="key mt-7">
              Join the club
            </Link>
          </div>
        </div>
        <GearPile />
      </section>
    </>
  );
}
