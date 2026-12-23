import { upcomingCutoffIso } from "@/lib/eventTimezone";
import Link from "next/link";
import GearPile from "@/components/play/GearPile";
import PhotoPile from "@/components/play/PhotoPile";
import BeatMachine from "@/components/play/BeatMachine";
import VideoWheel, { type FeedVideo } from "@/components/VideoWheel";
import EventTicket, { type NextEvent } from "@/components/EventTicket";
import TrackSubmitSection from "@/components/trackSubmit/TrackSubmitSection";
import { createClient } from "@/lib/supabase/server";
import { getOpenSubmissionsBattleId } from "@/lib/battles";
import { getLeaderboard } from "@/lib/checkins";
import LeaderboardList from "@/components/LeaderboardList";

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

export default async function HomePage() {
  const [videos, nextEvent, openBattleId, leaders] = await Promise.all([
    getFeedVideos(),
    getNextEvent(),
    getOpenSubmissionsBattleId(),
    getLeaderboard(5),
  ]);

  return (
    <>
      <section className="blue relative select-none overflow-hidden">
        <div className="wrap relative flex min-h-[calc(100svh-4rem)] flex-col pb-56 pt-10 md:min-h-[min(calc(100svh-4rem),54rem)] md:justify-between md:pb-12 md:pt-12">
          <h1 className="font-display text-[clamp(2.7rem,12.4vw,11rem)] leading-[0.86] tracking-[-0.045em]">
            <span className="block">The</span>
            <span className="block">Music</span>
            <span className="block">Creative</span>
          </h1>
          <div data-solid className="relative z-20 mt-8 max-w-md">
            <p className="text-lg font-medium leading-snug sm:text-xl">
              FIU&apos;s club for producers, artists, DJs, songwriters and everyone who works around music.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/join" className="key key-ivory">
                Join the club
              </Link>
              <Link href="/events" className="key key-navy">
                See events
              </Link>
            </div>
          </div>
        </div>
        <GearPile />
      </section>

      <section className="wrap py-14 sm:py-20" aria-label="Next event">
        {nextEvent ? (
          <EventTicket event={nextEvent} />
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="title-lg">Next event drops soon</h2>
              <p className="lede mt-4 text-steel-light">
                Nothing on the calendar yet. Sign up for the weekly email below and you&apos;ll hear first.
              </p>
            </div>
            <Link href="/events?tab=past" className="key">
              See what we&apos;ve done
            </Link>
          </div>
        )}
      </section>

      <section className="paper overflow-hidden">
        <div className="wrap grid gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h2 className="title-lg">Show up, make something, meet people</h2>
            <div className="lede mt-6 space-y-4">
              <p>
                We run workshops, studio camps, beat showcases and networking nights. You leave with new
                skills, new music and people to make the next one with.
              </p>
              <p>
                Just starting out is fine. The goal is a music community at FIU that pushes
                every student in it to the next level.
              </p>
            </div>
            <Link href="/team" className="key mt-8">
              Meet the E-Board
            </Link>
          </div>
          <PhotoPile className="mx-auto aspect-[10/11] w-full max-w-xl" />
        </div>
      </section>

      <section className="wrap py-16 sm:py-24">
        <h2 className="title-xl">Make a beat right now</h2>
        <p className="lede mb-9 mt-5 text-steel-light">
          Tap the steps, drag to paint, turn the knobs. If it&apos;s any good, finish it and enter the battle.
        </p>
        <BeatMachine />
      </section>

      <TrackSubmitSection openBattleId={openBattleId} />

      {/* Top 5 from the check-in leaderboard (real QR check-ins only —
          see supabase/migrations/0034_event_checkins.sql). */}
      <section className="wrap grid gap-10 py-16 sm:py-24 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2 className="title-lg">Who shows up most</h2>
          <p className="lede mt-4 text-steel-light">
            Scan the QR code at any event to check in. The count resets every August.
          </p>
          <Link href="/leaderboard" className="link mt-5 inline-block py-1">
            Full leaderboard
          </Link>
        </div>
        {leaders.length === 0 ? (
          <p className="text-lg">No check-ins yet this year. First person to scan in takes the top spot.</p>
        ) : (
          <LeaderboardList rows={leaders} />
        )}
      </section>

      {videos.length > 0 && (
        <section className="overflow-hidden pb-20">
          <div className="wrap mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="title-lg">From our Instagram</h2>
            <p className="text-steel-light">Drag to browse. Tap a clip to watch it in full.</p>
          </div>
          <VideoWheel videos={videos} />
        </section>
      )}
    </>
  );
}
