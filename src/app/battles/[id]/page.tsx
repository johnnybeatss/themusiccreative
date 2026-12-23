import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import {
  getPublicBattle,
  getApprovedEntriesWithVotes,
  getMyVote,
  STATUS_LABEL,
  VOTER_COOKIE,
  battleDeadlines,
  resultsPending,
} from "@/lib/battles";
import BattleSubmit from "./BattleSubmit";
import VoteButton from "./VoteButton";
import PageHead from "@/components/PageHead";
import TrackPlayer from "@/components/play/TrackPlayer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const battle = await getPublicBattle(id);
  if (!battle) return { title: "Spotlight Battle" };
  return {
    title: battle.title,
    description: battle.description ?? "Listen and vote in this week's Spotlight Battle at The Music Creative @ FIU.",
    alternates: { canonical: `/battles/${id}` },
  };
}

export default async function BattlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const battle = await getPublicBattle(id);
  if (!battle) notFound();

  const showEntries = battle.status === "voting" || battle.status === "closed";
  const voterToken = (await cookies()).get(VOTER_COOKIE)?.value;
  const [entries, myVote] = showEntries
    ? await Promise.all([
        getApprovedEntriesWithVotes(battle.id),
        getMyVote(battle.id, voterToken),
      ])
    : [[], null];

  // Counts stay hidden while voting is open so nobody piles onto whoever's
  // already ahead. Revealed (and sorted) once the battle closes.
  // Saturday until the Sunday reveal: closed, but results stay hidden.
  const pending = resultsPending(battle);
  const closed = battle.status === "closed" && !pending;
  const ordered = closed ? [...entries].sort((a, b) => b.votes - a.votes) : entries;

  return (
    <>
      <PageHead
        photo="/footage/stage.webp"
        focus="50% 45%"
        title={battle.title.replace(/\s+—\s+/, ", ")}
        long
        back={
          <Link href="/battles" className="link inline-block py-2">
            All battles
          </Link>
        }
      >
        <p>{STATUS_LABEL[battle.status]}</p>
        {battle.week_start && battle.status !== "closed" && (
          <p className="text-steel-light">
            Submissions and voting close {battleDeadlines(battle.week_start).closes}. The winner is revealed on
            Sunday.
          </p>
        )}
      </PageHead>
      <div className="wrap pb-24">
      {battle.description && (
        <p className="mt-4 max-w-[65ch] whitespace-pre-line text-lg text-steel-light">{battle.description}</p>
      )}

      {battle.status === "submissions" && !battle.week_start && (
        <div className="mt-10">
          <p className="mb-6 text-lg">
            Submissions are open. Voting starts once E-Board closes them, so check back here to vote.
          </p>
          <BattleSubmit battleId={battle.id} />
        </div>
      )}

      {showEntries && (
        <>
          {pending && (
            <p className="mt-6 text-lg font-semibold text-accent">
              Voting is closed. The winner is revealed Sunday, and a new battle opens Monday at 12 AM.
            </p>
          )}
          {battle.status === "voting" && ordered.length > 0 && (
            <p className="mt-6 text-lg">
              {myVote
                ? "Your vote is in. Results come out after voting closes."
                : "Listen to every track, then vote for your favorite. One vote per person."}
            </p>
          )}
          {ordered.length === 0 ? (
            <p className="mt-10 text-lg">
              {battle.status === "voting" ? "No tracks yet. Yours could be the first." : "Nobody entered this one."}
            </p>
          ) : (
            <ul className="mt-6">
              {ordered.map((e) => {
                const isWinner = closed && battle.winner_entry_id === e.id;
                const isMine = myVote === e.id;
                const title = e.beat_title || "Untitled";
                const outside = [
                  [e.producer_instagram_url, "Instagram"],
                  [e.spotify_url, "Spotify"],
                  [e.apple_music_url, "Apple Music"],
                ].filter((l): l is [string, string] => !!l[0]);
                return (
                  <li key={e.id} className="py-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="title-md break-words">{title}</h2>
                        <p className="mt-1.5 text-lg text-steel-light">
                          {e.producer_name}
                          {e.kind ? ` (${e.kind})` : ""}
                        </p>
                        {(isWinner || isMine) && (
                          <p className="mt-1.5 text-lg font-medium text-accent">
                            {isWinner ? "Winner" : ""}
                            {isWinner && isMine ? ", and you called it" : isMine ? "Your vote" : ""}
                          </p>
                        )}
                      </div>
                      {pending ? null : closed ? (
                        <p className="leading-none">
                          <span className="font-display text-4xl tabular-nums">{e.votes}</span>{" "}
                          <span className="text-steel-light">vote{e.votes === 1 ? "" : "s"}</span>
                        </p>
                      ) : (
                        <VoteButton battleId={battle.id} entryId={e.id} disabled={!!myVote} />
                      )}
                    </div>
                    {e.audio_url && (
                      <div className="mt-5">
                        <TrackPlayer src={e.audio_url} title={title} />
                      </div>
                    )}
                    {outside.length > 0 && (
                      <p className="mt-3 flex flex-wrap gap-x-5">
                        {outside.map(([href, label]) => (
                          <a key={label} href={href} target="_blank" rel="noreferrer" className="link py-1 text-sm">
                            {label}
                          </a>
                        ))}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {battle.week_start && battle.status !== "closed" && (
        <div className="mt-14">
          <BattleSubmit battleId={battle.id} />
        </div>
      )}
      </div>
    </>
  );
}
