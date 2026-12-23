import type { Metadata } from "next";
import Link from "next/link";
import { pageOpenGraph } from "@/lib/pageMetadata";
import { getPublicBattles, STATUS_LABEL } from "@/lib/battles";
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
      <PageHead title="Spotlight Battles" gear="speaker" gearHeight={250}>
        <p>
          A new battle every Monday. Listen to what people sent in, vote for one, and the winner is crowned on
          Sunday.
        </p>
      </PageHead>

      {battles.length === 0 && (
        <p className="wrap pb-20 text-lg">No battles yet. The first one opens on a Monday at 12 AM.</p>
      )}

      {live.map((b) => (
        <section key={b.id} className="blue">
          <div className="wrap flex flex-wrap items-center justify-between gap-8 py-14 sm:py-20">
            <div className="max-w-2xl">
              <h2 className="title-lg">{b.title.replace(/\s+—\s+/, ", ")}</h2>
              <p className="mt-3 text-lg font-semibold">{STATUS_LABEL[b.status]}</p>
              {b.description && <p className="mt-2 line-clamp-3 text-lg">{b.description}</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={`/battles/${b.id}`} className="key key-ivory">
                Listen and vote
              </Link>
              <Link href="/#submit-track" className="key key-navy">
                Submit your music
              </Link>
            </div>
          </div>
        </section>
      ))}

      {past.length > 0 && (
        <section className="wrap py-16 sm:py-20">
          <h2 className="title-lg">Past battles</h2>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((b) => (
              <li key={b.id}>
                <Link href={`/battles/${b.id}`} className="block h-full rounded-md bg-navy-900 px-5 py-4 text-lg font-semibold transition-colors hover:bg-gold">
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
