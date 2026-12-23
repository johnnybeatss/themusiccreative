import type { Metadata } from "next";
import Link from "next/link";
import Bleed from "@/components/Bleed";
import Flyer from "@/components/Flyer";
import PageHead from "@/components/PageHead";
import Strip from "@/components/Strip";
import { breakable } from "@/lib/breakable";
import { upcomingCutoffIso } from "@/lib/eventTimezone";
import { eventPicture, shortEventName } from "@/lib/flyers";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { createClient } from "@/lib/supabase/server";
import PartnerForm from "./PartnerForm";

const TITLE = "Work with us";
const DESCRIPTION = "Host a studio camp, set up at an event, play a show or teach a workshop with The Music Creative, the music club at FIU.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/partners" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/partners"),
};

// Only things we've really done, from the Events page and our Instagram. Keep
// it that way when adding to this.
const WAYS = [
  { who: "Studios", what: "Open your rooms to us for a day. We bring producers, writers, artists and engineers, and they make songs in them.", done: "We've done it with SGO Studios and BMB Studios." },
  { who: "Brands", what: "Set up at one of our events, or put one on with us.", done: "We've done it with Fabletics and Studio 24." },
  { who: "Venues and campus groups", what: "Put on a night with us. A battle of the bands, a showcase, DJ sets.", done: "We've done it with FIU's Residence Hall Association, for Boolevard Bash." },
  { who: "Artists and speakers", what: "Come teach something, or just talk about how you work and take questions.", done: "Rhymixes and Chello have both taught songwriting workshops." },
];

type PastEvent = { id: string; name: string; date: string; image_url: string | null; photo_urls: string[] | null };

async function getPast() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, name, date, image_url, photo_urls")
    .lt("date", upcomingCutoffIso())
    .order("date", { ascending: false })
    .limit(16);
  if (error) console.error("Failed to load past events:", error.message);
  return ((data ?? []) as PastEvent[]).flatMap((e) => {
    const src = eventPicture(e);
    return src ? [{ ...e, src }] : [];
  });
}

export default async function PartnersPage() {
  const past = await getPast();
  return (
    <>
      <PageHead photo="/footage/group.webp" focus="50% 45%" title={TITLE} gear="speaker" gearHeight={270}>
        <p>We&apos;re the music club at FIU. If you have a studio, a brand, a stage or something to teach, let&apos;s put something together.</p>
        <a href="#write" className="key mt-6">
          Write to us
        </a>
      </PageHead>

      <section className="wrap pt-12 sm:pt-20">
        <dl className="grid gap-x-[6vw] gap-y-14 md:grid-cols-2">
          {WAYS.map((w) => (
            <div key={w.who}>
              <dt className="title-lg">{w.who}</dt>
              <dd className="mt-4 max-w-[34rem] text-xl leading-snug">{w.what}</dd>
              <dd className="mt-2 max-w-[34rem] text-lg text-steel-light">{w.done}</dd>
            </div>
          ))}
        </dl>
      </section>

      {past.length > 0 && (
        <section className="pt-24 sm:pt-32" aria-label="Past events">
          <Strip
            label="past events"
            head={
              <div>
                <h2 className="title-lg">What we&apos;ve put on</h2>
                <p className="mt-3 text-lg">
                  <Link href="/events?tab=past" className="link">
                    See every past event
                  </Link>
                </p>
              </div>
            }
          >
            {past.map((e, i) => (
              <li key={e.id} className="shrink-0">
                <Link href={`/events/${e.id}`} draggable={false} className="group block">
                  <Flyer src={e.src} className={`w-auto max-w-none transition-transform duration-300 ease-out group-hover:-translate-y-2 ${["h-[22rem] sm:h-[28rem]", "h-[18rem] sm:h-[23rem]", "h-[20rem] sm:h-[26rem]"][i % 3]}`} />
                  <p className="title-md mt-4 w-0 min-w-full">{breakable(shortEventName(e.name))}</p>
                </Link>
              </li>
            ))}
          </Strip>
        </section>
      )}

      <section id="write" className="scroll-mt-16 pt-20 sm:pt-28">
        <Bleed photo="/footage/panel2.webp" alt="Two people on a panel at one of our events" flip>
          <h2 className="title-lg">Tell us what you&apos;ve got</h2>
          <div className="mt-8 max-w-2xl">
            <PartnerForm />
          </div>
        </Bleed>
      </section>
    </>
  );
}
