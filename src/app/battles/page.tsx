import type { Metadata } from "next";
import Link from "next/link";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { getPublicBattles, STATUS_LABEL } from "@/lib/battles";
import BattleWeek from "@/components/BattleWeek";
import Bleed from "@/components/Bleed";
import { weekPositionNow } from "@/lib/battleWeek";
import PageHead from "@/components/PageHead";

const TITLE = "Spotlight Battles";
const DESCRIPTION =
  "A weekly head-to-head for beats, songs and mixes at The Music Creative @ FIU. Listen, vote, or send in your own.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/battles" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/battles"),
};

export default async function BattlesPage() {
  const battles = await getPublicBattles();
  const live = battles.filter((b) => b.status !== "closed");
  const past = battles.filter((b) => b.status === "closed");

  return (
    <>
      <PageHead photo="/footage/laptop.webp" focus="50% 45%" title="Spotlight Battles" gear="speaker" gearHeight={250}>
        <p>
          A new battle every Monday. Listen to what people sent in, vote for one, and the winner is crowned on
          Sunday.
        </p>
      </PageHead>

      {battles.length === 0 && (
        <p className="wrap pb-20 text-lg">No battles yet. The first one opens on a Monday at 12 AM.</p>
      )}

      {live.map((b) => (
        <section key={b.id}>
          <Bleed photo="/footage/stage.webp" alt="A guitarist on stage in purple light" flip tall="lg:min-h-[min(44rem,80svh)]">
            <h2 className="title-lg">{b.title.replace(/\s+—\s+/, ", ")}</h2>
            <p className="lede mt-5">{STATUS_LABEL[b.status]}</p>
            {b.description && <p className="lede mt-2 line-clamp-4 text-steel-light">{b.description}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href={`/battles/${b.id}`} className="key">
                Listen and vote
              </Link>
              <Link href="/#submit-track" className="link text-lg">
                Submit your music
              </Link>
            </div>
          </Bleed>
        </section>
      ))}

      <section className="wrap pt-8">
        <h2 className="sr-only">How the week goes</h2>
        <BattleWeek initial={weekPositionNow()} />
      </section>

      {past.length > 0 && (
        <section className="wrap py-16 sm:py-20">
          <h2 className="title-lg">Past battles</h2>
          <ul className="mt-8 flex flex-wrap items-baseline gap-x-10 gap-y-4">
            {past.map((b) => (
              <li key={b.id}>
                <Link href={`/battles/${b.id}`} className="title-md block text-gold-light transition-colors hover:text-ivory">
                  {b.title.replace(/^Spotlight Battle\s+—\s+/, "")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
